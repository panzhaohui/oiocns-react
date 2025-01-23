import { kernel, model, schema } from '@/ts/base';
import { IApplication, IFileInfo, IGroup, ITarget, IWork, XCollection } from '@/ts/core';
import { AssignType, NodeType, ReceptionType } from '@/ts/base/enum';
import {
  XAssignTask,
  XAssignTaskTree,
  XReportTree,
  XWorkInstance,
} from '@/ts/base/schema';
import { AssignTaskTree, IAssignTaskTree } from '@/ts/core/work/assignTree';
import orgCtrl from '@/ts/controller';
import { IAssignTaskModel } from '@/ts/core/thing/standard/assignTaskModel';
import { message } from 'antd';
import { FileInfo } from '@/ts/core/thing/fileinfo';
import { ReceptionStatus } from '@/ts/core/work/assign/reception/status';
import { Work } from '@/ts/core/work/index';
import { TaskContent } from '@/ts/base/model';
import { PageAll } from '@/ts/core/public';
import { Person } from '@/ts/core/target/person';
import pLimit from 'p-limit';

export interface IAssignTask extends IFileInfo<schema.XAssignTask> {
  // todo 任务发送空间 任务所在空间 任务接收空间
  /** 键 */
  key: string;
  /** 操作空间 */
  target: ITarget;
  /** 任务空间 */
  group: IGroup;
  /** 任务元数据 */
  taskData: schema.XAssignTask;
  /** 数据时期 */
  period: string;
  /** 任务状态 */
  taskStatus: ReceptionStatus;
  /** 分发内容 */
  distContent: model.TaskContent | undefined;
  /** 任务内容 */
  assignContent: model.TaskContent | undefined;
  /** 分发类型 */
  assignType: AssignType;
  /** 任务模板 */
  assignTaskModel?: IAssignTaskModel;
  /** 任务树 */
  assignTaskTree: IAssignTaskTree | undefined;
  assignTaskPublicTree: IAssignTaskTree | undefined;
  /** 办事对象 */
  work: IWork | undefined;

  /** 分发任务 */
  distAssignTask(distContend?: TaskContent): Promise<boolean>;

  /** 接收任务 */
  receiveAssignTask(): Promise<schema.XAssignTask>;

  /** 上报任务 */
  submitAssignTask(instanceId: string): Promise<boolean>;

  /** 加载分发树 */
  loadAssignTree(reload?: boolean): Promise<IAssignTaskTree | undefined>;

  /** 加载公共空间分发树 */
  loadPublicAssignTree(reload?: boolean): Promise<IAssignTaskTree | undefined>;

  /** 加载办事信息 */
  loadWork(reload?: boolean): Promise<IWork | undefined>;

  /** 加载办事实例 */
  loadInstanceDetail(instanceId: string): Promise<XWorkInstance | undefined>;

  /** 变更 */
  change(): Promise<boolean>;

  /** 保存草稿 ID */
  draft(id: string): Promise<schema.XAssignTask | undefined> | undefined;
}

export class AssignTask extends FileInfo<schema.XAssignTask> implements IAssignTask {
  constructor(metadata: schema.XAssignTask, target: ITarget) {
    super(metadata, target.directory);
    this.taskData = metadata;
    this.distContent = metadata.distContent;
    this.assignType = metadata.assignType;
    this.assignContent = metadata.assignContent;
    this.assignTaskTreeColl = this.target.resource.assignTaskTreeColl;
    this.reportTreeColl = this.target.resource.reportTreeColl;
    this.group = target.targets.find((t) => t.id == this.metadata.sessionId) as IGroup;
  }

  assignContent: model.TaskContent | undefined;
  assignTaskModel: IAssignTaskModel | undefined;
  assignTaskTree: IAssignTaskTree | undefined;
  assignTaskPublicTree: IAssignTaskTree | undefined;
  assignType: AssignType;
  distContent: model.TaskContent | undefined;
  taskData: XAssignTask;
  group: IGroup;
  work: IWork | undefined;
  reportTreeColl: XCollection<XReportTree> | undefined;
  assignTaskTreeColl: XCollection<XAssignTaskTree> | undefined;

  private _workLoaded = false;
  private _treeLoaded: boolean = false;
  private _treeLoadedPublic: boolean = false;

  get code() {
    return this.metadata.period;
  }

  get name() {
    return this.period + this.metadata.name;
  }

  get cacheFlag() {
    return 'assign-task';
  }

  get period() {
    return this.metadata.period;
  }

  get taskStatus() {
    return this.metadata.taskStatus;
  }

  get groupTags() {
    const tags: string[] = [
      NodeType[this.metadata.nodeType],
      this.metadata.name,
      this.metadata.periodType,
    ];
    if (this.metadata.isAutoFill) {
      tags.push('自动补全');
    }
    return tags;
  }

  async distAssignTask(distContend?: TaskContent): Promise<boolean> {
    if (
      this.metadata.nodeType !== NodeType.Summary ||
      (this.assignType == AssignType.ALL && !this.metadata.modelId)
    ) {
      message.error('当前节点类型无需分发');
      return false;
    }
    if (AssignType.STEP === this.assignType && !distContend) {
      message.error('分发内容不能为空');
      return false;
    }
    if (distContend) {
      this.distContent = distContend;
    }
    const limit = pLimit(20);
    // 查询任务树
    if (!this.assignTaskTree) {
      await this.loadAssignTree();
    }
    // 生成任务树到公共空间
    await this.target.resource.assignTaskTreePublicColl.replace(
      <XAssignTaskTree>this.assignTaskTree?.taskTreeData,
    );
    // 判断分发类型
    switch (this.assignType) {
      case AssignType.ALL:
        {
          // 查询任务树所有节点
          let assignTreeNodes = (await this.assignTaskTree?.loadNodes()) as XAssignTask[];
          const belongIds = assignTreeNodes.map((node) => node.belongId);
          const uniqueBelongIds = Array.from(new Set(belongIds));
          // 批量查询所属单位信息
          const result = await kernel.queryTargetById({
            ids: uniqueBelongIds,
            page: PageAll,
          });
          const personMap: Map<string, Person> = new Map();
          if (result.success && Array.isArray(result.data?.result)) {
            result.data.result.forEach((item) => {
              const person = new Person(item);
              personMap.set(item.id, person);
            });
          }
          const promises = assignTreeNodes.map((node) =>
            limit(async () => {
              let autoUserId: string = '';
              try {
                const person = personMap.get(node.belongId);
                if (person) {
                  const superAuth = await person.loadSuperAuth();
                  if (superAuth) {
                    if (this.metadata.distContent?.autoDistributionAuthCode) {
                      let find = superAuth?.children.find(
                        (auth) =>
                          auth.code ===
                          this.metadata.distContent?.autoDistributionAuthCode,
                      );
                      if (find) {
                        const res = await kernel.queryAuthorityTargets({
                          id: find.id,
                          subId: node.belongId,
                        });
                        if (res.success && res.data.result) {
                          autoUserId = res.data.result[0].id;
                        }
                      }
                    } else {
                      const newVar = await superAuth.loadMembers();
                      autoUserId = newVar[0].id;
                    }
                  }
                }
                // 初始化节点信息
                node.assignType = AssignType.ALL;
                node.periodType = this.metadata.periodType;
                node.period = this.period;
                node.assignContent = this.distContent;
                node.taskStatus = 'empty';
                node.sessionId = this.target.id;
                node.receiveUserId = autoUserId;
                await this.target.resource.assignTaskPublicColl.replace(node);
              } catch (error) {
                console.error('Error during async operation for node', node.id, error);
              }
            }),
          );
          // 等待所有操作完成
          await Promise.all(promises);
        }
        break;
      case AssignType.STEP:
        {
          // 加载直属节点
          const summaryNodes = (await this.assignTaskTree?.loadChildren(
            this.id,
          )) as XAssignTask[];
          // 构建下级任务
          summaryNodes.map((node) => {
            // 初始化节点信息
            node.assignType = AssignType.STEP;
            node.periodType = this.metadata.periodType;
            node.period = this.period;
            node.assignContent = this.distContent;
            node.taskStatus = 'empty';
            node.sessionId = this.target.id;
            if (node.nodeType === NodeType.Summary) {
              node.distContent = distContend;
            }
          });
          await this.target.resource.assignTaskPublicColl.replaceMany(summaryNodes);
          // todo 办事、报表、应用拷贝
        }
        break;
      default:
        message.error('请确定分发类型');
        return false;
    }
    return Promise.resolve(true);
  }

  async receiveAssignTask(): Promise<XAssignTask> {
    // 任务空间查询任务节点列表
    this.group.resource.assignTaskColl.loadSpace({
      options: {
        match: {},
      },
    });
    // 任务节点拷贝到单位空间
    // 当前任务在发任务集群的公共空间
    const res = await kernel.queryTargetById({
      ids: [this.metadata.belongId],
      page: PageAll,
    });
    if (res.success && Array.isArray(res.data.result)) {
      const person = new Person(res.data.result[0]);
    }
    // 判断是什么类型任务
    // 逐级分发任务复制任务树、任务子树节点、办事、报表、应用信息到单位空间

    //复制公共空间的分发树到当前单位空间
    // todo 如何拿到发任务空间的target，传参
    const find = orgCtrl.user.companys.find(
      (v) => v.id == this.assignTaskTree?.curNode?.belongId,
    );
    return Promise.resolve(undefined);
  }

  async submitAssignTask(instanceId: string): Promise<boolean> {
    // 单位空间到集群公共空间
    // 汇总数据通过流程提交
    // 下级数据通过公共空间提交
    this.metadata.instanceId = instanceId;
    this.metadata.taskStatus = 'submitted';
    await this.target.resource.assignTaskPublicColl.replace(this.metadata);
    //复制当前空间分发树节点到集群临时空间
    return true;
  }

  async loadAssignTree(reload?: boolean): Promise<IAssignTaskTree | undefined> {
    if (reload || !this._treeLoaded) {
      const assignTree = await this.assignTaskTreeColl?.loadSpace({
        options: {
          match: {
            assignId: this.taskData.id,
            curRootNodeId: this.id,
          },
        },
      });
      if (assignTree && assignTree.length > 0) {
        this.assignTaskTree = new AssignTaskTree(assignTree[0], this.target?.directory);
        this._treeLoaded = true;
      }
    }
    return this.assignTaskTree;
  }

  async loadPublicAssignTree(reload?: boolean): Promise<IAssignTaskTree | undefined> {
    if (reload || !this._treeLoadedPublic) {
      const assignTree = await this.target.resource.assignTaskTreePublicColl?.loadSpace({
        options: {
          match: {
            assignId: this.taskData.id,
            curRootNodeId: this.id,
          },
        },
      });
      if (assignTree && assignTree.length > 0) {
        this.assignTaskPublicTree = new AssignTaskTree(
          assignTree[0],
          this.target?.directory,
        );
        this._treeLoadedPublic = true;
      }
    }
    return this.assignTaskPublicTree;
  }

  async loadWork(reload?: boolean): Promise<IWork | undefined> {
    if (reload || !this._workLoaded) {
      this._workLoaded = true;
      if (!this.group) {
        message.error('找不到任务空间，无法加载办事');
        return;
      }
      const res = await this.group.resource.workDefineColl.loadResult({
        options: {
          match: {
            primaryId: this.metadata.assignContent?.workId,
            shareId: this.metadata.sessionId,
            applicationId: {
              _gt_: '0',
            },
            isDeleted: false,
          },
        },
      });
      if (res.success && res.data.length == 1) {
        const work = new Work(res.data[0], {
          directory: this.group.directory,
        } as IApplication);
        if (work) {
          this.work = work as IWork;
          return this.work;
        }
      }
    }
    return this.work;
  }

  change(): Promise<boolean> {
    return Promise.resolve(false);
  }

  async draft(id: string): Promise<XAssignTask | undefined> {
    this.metadata.draftId = id;
    return await this.target.resource.assignTaskPublicColl.replace(this.metadata);
  }

  async loadInstanceDetail(instanceId: string): Promise<XWorkInstance | undefined> {
    const belongId = this.metadata.belongId;
    let detail = await kernel.findInstance(this.metadata.sessionId, belongId, instanceId);
    if (!detail) {
      detail = await kernel.findInstance(belongId, belongId, instanceId);
    }
    if (detail) {
      detail.tasks = await kernel.LoadInstanceTask(detail.shareId, belongId, instanceId);
    }
    return detail;
  }

  delete(): Promise<boolean> {
    return Promise.resolve(false);
  }
}
