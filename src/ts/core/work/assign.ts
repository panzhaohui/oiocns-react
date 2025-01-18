import { kernel, model, schema } from '@/ts/base';
import { IApplication, IFileInfo, IGroup, ITarget, IWork, XCollection } from '@/ts/core';
import { AssignType, NodeType } from '@/ts/base/enum';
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

export interface IAssignTask extends IFileInfo<schema.XAssignTask> {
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
  /** 办事对象 */
  work: IWork | undefined;

  /** 分发任务 */
  distAssignTask(): Promise<boolean>;

  /** 接收任务 */
  receiveAssignTask(): Promise<schema.XAssignTask>;

  /** 上报任务 */
  submitAssignTask(instanceId: string): Promise<boolean>;

  /** 加载分发树 */
  loadAssignTree(reload?: boolean): Promise<IAssignTaskTree | undefined>;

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
  assignType: AssignType;
  distContent: model.TaskContent | undefined;
  taskData: XAssignTask;
  group: IGroup;
  work: IWork | undefined;
  reportTreeColl: XCollection<XReportTree> | undefined;
  assignTaskTreeColl: XCollection<XAssignTaskTree> | undefined;

  private _workLoaded = false;
  private _treeLoaded: boolean = false;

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

  async distAssignTask(): Promise<boolean> {
    if (
      this.metadata.nodeType !== NodeType.Summary ||
      (this.assignType == AssignType.ALL && !this.metadata.modelId)
    ) {
      message.error('当前节点类型无需分发');
      return false;
    }
    // 查询任务树
    if (!this.assignTaskTree) {
      await this.loadAssignTree();
    }
    // 查询任务树节点
    let assignTreeNodes: XAssignTask[] | undefined;
    // 判断分发类型
    switch (this.assignType) {
      case AssignType.ALL:
        {
          // 加载所有节点
          assignTreeNodes = (await this.assignTaskTree?.loadNodes()) as XAssignTask[];
          // 构建下级任务
          assignTreeNodes.map((node) => {
            // 初始化节点信息
            node.assignType = AssignType.ALL;
            node.periodType = this.metadata.periodType;
            node.period = this.period;
            node.assignContent = this.distContent;
            node.taskStatus = 'empty';
            node.sessionId = this.target.id;
            // todo 任务节点分发到哪个空间
          });
        }
        break;
      case AssignType.STEP:
        {
          // 加载直属节点
          assignTreeNodes = (await this.assignTaskTree?.loadChildren(
            this.id,
          )) as XAssignTask[];
          // 构建下级任务
          assignTreeNodes.map((node) => {
            // 初始化节点信息
            node.assignType = AssignType.STEP;
            node.periodType = this.metadata.periodType;
            node.period = this.period;
            node.assignContent = this.distContent;
            node.taskStatus = 'empty';
            node.sessionId = this.target.id;
            // todo 任务节点分发到哪个空间
          });
          // todo 任务树拷贝，任务节点拷贝，办事信息拷贝
        }
        break;
      default:
        message.error('请确定分发类型');
        return false;
    }
    // assignTreeNodes?.map(async (node) => {
    //   // 复制树到对应target的公共空间
    //   let subTreeNodes = await this.assignTaskTree?.loadAssignTreeByRootId(node.id);
    //   const subTree = {
    //     curRootNodeId: node.id,
    //     modelId: this.assignTaskModel?.id,
    //     assignId: this.taskData.id,
    //   } as XAssignTaskTree;
    //   if (!subTreeNodes || subTreeNodes.length <= 0) {
    //     subTreeNodes = [node];
    //   }
    //   const tmpTreeColl =
    //     this.target?.resource.genTargetColl<XAssignTaskTree>('-assign-task-tree');
    //   const tmpNodeColl = this.target?.resource.genTargetColl<XAssignTaskTreeNode>(
    //     '-assign-task-tree-node',
    //   );
    //   tmpTreeColl?.replace(subTree);
    //   tmpNodeColl?.replaceMany(subTreeNodes);
    // });
    return Promise.resolve(true);
  }

  receiveAssignTask(): Promise<XAssignTask> {
    //复制公共空间的分发树到当前单位空间
    // todo 如何拿到发任务空间的target，传参
    const find = orgCtrl.user.companys.find(
      (v) => v.id == this.assignTaskTree?.curNode?.belongId,
    );
    return Promise.resolve(undefined);
  }

  submitAssignTask(instanceId: string): Promise<boolean> {
    this.metadata.instanceId = instanceId;
    //复制当前空间分发树节点到集群临时空间
    return Promise.resolve(false);
  }

  async loadAssignTree(reload?: boolean): Promise<IAssignTaskTree | undefined> {
    if (reload || !this._treeLoaded) {
      const assignTree = await this.assignTaskTreeColl?.loadSpace({
        options: {
          match: {
            assignId: this.taskData.id,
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

  draft(id: string): Promise<XAssignTask | undefined> | undefined {
    this.metadata.draftId = id;
    // todo 更新草稿id到节点
    return undefined;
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
