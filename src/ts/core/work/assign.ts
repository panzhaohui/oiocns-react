import { model, schema } from '@/ts/base';
import { ITarget, XCollection } from '@/ts/core';
import { AssignType } from '@/ts/base/enum';
import { IDistributionTask } from '@/ts/core/thing/standard/distributiontask';
import {
  XAssignTask,
  XAssignTaskTree,
  XAssignTaskTreeNode,
  XReportTree,
} from '@/ts/base/schema';
import { AssignTaskTree, IAssignTaskTree } from '@/ts/core/work/assignTree';
import orgCtrl from '@/ts/controller';

export interface IAssignTask {
  // 接收任务空间
  receiveTarget: ITarget | undefined;
  // 分发任务空间
  target: ITarget | undefined;
  // 任务元数据
  taskData: schema.XAssignTask;
  // 数据时期
  period: string;
  // 分发内容
  content: model.TaskContent;
  // 任务内容
  assignContent: model.TaskContent | undefined;
  // 分发类型
  assignType: AssignType;
  // 任务模板
  assignTaskModel?: IDistributionTask;
  // 任务树
  assignTaskTree: IAssignTaskTree | undefined;
  // 下发任务
  distAssignTask(): Promise<boolean>;
  // 接收任务
  receiveAssignTask(): Promise<schema.XAssignTask>;
  // 上报任务
  submitAssignTask(): Promise<boolean>;
  // 加载分发树
  loadAssignTree(reload?: boolean): Promise<IAssignTaskTree | undefined>;
}

export class AssignTask implements IAssignTask {
  protected constructor(metadata: schema.XAssignTask, taskModel?: IDistributionTask) {
    this.taskData = metadata;
    this.content = metadata.content;
    this.period = metadata.period;
    this.assignType = metadata.assignType;
    if (taskModel) {
      this.assignTaskModel = taskModel;
      this.assignContent = taskModel.metadata.content;
      this.target = taskModel.directory.target;
    }
    this.assignTaskTreeColl =
      this.target?.resource.genTargetColl<XAssignTaskTree>('assign-task-tree');
    this.reportTreeColl = this.target?.resource.reportTreeColl;
  }

  assignContent: model.TaskContent | undefined;
  assignTaskModel: IDistributionTask | undefined;
  assignTaskTree: IAssignTaskTree | undefined;
  assignType: AssignType;
  target: ITarget | undefined;
  content: model.TaskContent;
  period: string;
  taskData: XAssignTask;
  reportTreeColl: XCollection<XReportTree> | undefined;
  assignTaskTreeColl: XCollection<XAssignTaskTree> | undefined;
  receiveTarget: ITarget | undefined;

  private _treeLoaded: boolean = false;

  async distAssignTask(): Promise<boolean> {
    // 查询任务树
    if (!this.assignTaskTree) {
      await this.loadAssignTree();
    }
    // 查询任务树节点
    let assignTreeNodes: XAssignTaskTreeNode[] | undefined;
    // 判断分发类型
    switch (this.assignType) {
      case AssignType.ALL: {
        assignTreeNodes = await this.assignTaskTree?.loadNodes();
        break;
      }
      case AssignType.STEP: {
        assignTreeNodes = await this.assignTaskTree?.loadChildren(
          this.assignTaskTree?.taskTreeData.curRootNodeId,
        );
        break;
      }
    }
    assignTreeNodes?.map(async (node) => {
      // 查询对应空间的接收权限角色
      // 复制树到对应target的公共空间
      let subTreeNodes = await this.assignTaskTree?.loadAssignTreeByRootId(node.id);
      const subTree = {
        curRootNodeId: node.id,
        modelId: this.assignTaskModel?.id,
        assignId: this.taskData.id,
      } as XAssignTaskTree;
      if (!subTreeNodes || subTreeNodes.length <= 0) {
        subTreeNodes = [node];
      }
      const tmpTreeColl =
        this.target?.resource.genTargetColl<XAssignTaskTree>('-assign-task-tree');
      const tmpNodeColl = this.target?.resource.genTargetColl<XAssignTaskTreeNode>(
        '-assign-task-tree-node',
      );
      tmpTreeColl?.replace(subTree);
      tmpNodeColl?.replaceMany(subTreeNodes);
    });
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

  submitAssignTask(): Promise<boolean> {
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
    return Promise.resolve(this.assignTaskTree);
  }
}
