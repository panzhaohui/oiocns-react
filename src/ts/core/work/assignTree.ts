import { IDirectory, IReportTree, XCollection } from '@/ts/core';
import { ReportTreeBase } from '@/ts/core/thing/standard/reporttree';
import { XAssignTaskTree, XAssignTaskTreeNode } from '@/ts/base/schema';
import { ReportTaskTreeSummary } from '@/ts/core/work/assign/reception/status';

export interface IAssignTaskTree extends IReportTree {
  taskTreeData: XAssignTaskTree;
  curNode: XAssignTaskTreeNode | undefined;
  loadAssignTreeByRootId(rootNodeId: string): Promise<XAssignTaskTreeNode[]>;
  loadAssignTreeSummary(rootNodeId: string): Promise<ReportTaskTreeSummary>;
  loadCurNode(reload?: boolean): Promise<XAssignTaskTreeNode | undefined>;
}

export class AssignTaskTree
  extends ReportTreeBase<XAssignTaskTree, XAssignTaskTreeNode>
  implements IAssignTaskTree
{
  constructor(_metadata: XAssignTaskTree, _directory: IDirectory) {
    const treeColl =
      _directory.resource.genTargetColl<XAssignTaskTree>('assign-task-tree');
    super(_metadata, _directory, treeColl);
    this._nodeColl = _directory.resource.genTargetColl<XAssignTaskTreeNode>(
      'assign-task-tree-node',
    );
    this.taskTreeData = _metadata;
  }

  curNode: XAssignTaskTreeNode | undefined;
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

  loadAssignTreeByRootId(rootNodeId: string): Promise<XAssignTaskTreeNode> {
    return Promise.resolve(undefined);
  }

  loadAssignTreeSummary(rootNodeId: string): Promise<ReportTaskTreeSummary> {
    return Promise.resolve(undefined);
  }

  taskTreeData: XAssignTaskTree;
}
