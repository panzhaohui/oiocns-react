import { IDirectory, IReportTree, XCollection } from '@/ts/core';
import { ReportTreeBase } from '@/ts/core/thing/standard/reporttree';
import { XAssignTaskTree, XAssignTaskTreeNode } from '@/ts/base/schema';
import {
  ReceptionStatus,
  ReportTaskTreeSummary,
} from '@/ts/core/work/assign/reception/status';

export interface IAssignTaskTree extends IReportTree {
  taskTreeData: XAssignTaskTree;
  curNode: XAssignTaskTreeNode | undefined;
  status: ReceptionStatus;
  /** 加载任务树状态数量 */
  loadAssignTreeSummary(rootNodeId: string): Promise<ReportTaskTreeSummary>;
  loadCurNode(reload?: boolean): Promise<XAssignTaskTreeNode | undefined>;
  loadNodes(reload?: boolean): Promise<XAssignTaskTreeNode[]>;
}

export class AssignTaskTree
  extends ReportTreeBase<XAssignTaskTree, XAssignTaskTreeNode>
  implements IAssignTaskTree
{
  constructor(_metadata: XAssignTaskTree, _directory: IDirectory) {
    const treeColl = _directory.resource.assignTaskTreeColl;
    super(_metadata, _directory, treeColl);
    this._nodeColl = _directory.resource.assignTaskTreeNodeColl;
    this.taskTreeData = _metadata;
    this.status = 'empty';
  }

  taskTreeData: XAssignTaskTree;
  curNode: XAssignTaskTreeNode | undefined;
  status: ReceptionStatus;
  private _curNodeLoaded: boolean = false;
  private readonly _nodeColl: XCollection<XAssignTaskTreeNode>;

  get nodeColl() {
    return this._nodeColl;
  }

  async loadCurNode(reload?: boolean): Promise<XAssignTaskTreeNode | undefined> {
    if (reload || !this._curNodeLoaded) {
      const curNodes = await this.nodeColl.loadSpace({
        options: {
          match: {
            id: this.taskTreeData.curRootNodeId,
            treeId: this.taskTreeData.id,
          },
        },
      });
      if (curNodes && curNodes.length > 0) {
        this.curNode = curNodes[0];
        this._curNodeLoaded = true;
      }
    }
    return Promise.resolve(this.curNode);
  }

  async loadNodes(reload: boolean): Promise<XAssignTaskTreeNode[]> {
    return super.loadNodes(reload);
  }

  async loadChildren(parentId: string): Promise<XAssignTaskTreeNode[]> {
    return super.loadChildren(parentId);
  }

  loadAssignTreeSummary(rootNodeId: string): Promise<ReportTaskTreeSummary> {
    return Promise.resolve(undefined);
  }
}
