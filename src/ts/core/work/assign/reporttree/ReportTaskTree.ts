import { XCollection } from '../../..';
import { IDirectory } from '../../../thing/directory';
import { ReportStatus, TaskSnapshotInfo } from '@/ts/base/model';
import { XReportTaskTree, XReportTaskTreeNode, XReportTreeNode } from '@/ts/base/schema';
import { IReportTree, ReportTreeBase } from '../../../thing/standard/reporttree';
import { model } from '@/ts/base';
import { IReceptionProvider, IReceptionStatus } from '../reception/IReceptionProvider';
import { ReportTaskTreeSummary, getEmptySummary, getStatus } from '../reception/status';
import { nextTick } from '@/ts/base/common/timer';
import { getAllNodes } from '@/ts/base/common/tree';
import { IReportDistribution, ReportDistribution } from '../distribution/report';

export interface IReportTaskTree extends IReportTree {
  /** 加载任务分发树 */
  loadDistributionTree(
    rootNode: ReportStatus['treeNode'],
    dist: IReceptionProvider,
    onlyDirectChildren?: boolean,
  ): Promise<[model.ReportTaskTreeNodeView[], ReportTaskTreeSummary]>;
  /** 加载完整的任务分发树 */
  loadFullDistributionTree(
    rootNode: ReportStatus['treeNode'],
    dist: IReportDistribution
  ): Promise<[model.ReportTaskTreeNodeView[], ReportTaskTreeSummary]>;
  /** 加载群空间任务分发树，查询更简单 */
  loadDistributionSimpleTree(
    rootNode: XReportTreeNode,
    dist: IReceptionStatus
  ): Promise<[model.ReportTaskTreeNodeView[], ReportTaskTreeSummary]>;
}

export class ReportTaskTree
  extends ReportTreeBase<XReportTaskTree, XReportTaskTreeNode>
  implements IReportTaskTree
{
  static getCollName(typeName: '报表树节点' | '报表树') {
    if (typeName == '报表树节点') {
      return 'work-report-task-tree-node';
    } else {
      return 'work-report-task-tree';
    }
  }

  constructor(_metadata: XReportTaskTree, _directory: IDirectory) {
    const treeColl = _directory.resource.genTargetColl<XReportTaskTree>(
      ReportTaskTree.getCollName('报表树'),
    );
    super(_metadata, _directory, treeColl);
    this._nodeColl = _directory.resource.genTargetColl<XReportTaskTreeNode>(
      ReportTaskTree.getCollName('报表树节点'),
    );
    this.info = {
      taskId: _metadata.taskId,
      period: _metadata.period,
    };
  }

  readonly info: TaskSnapshotInfo;
  private readonly _nodeColl: XCollection<XReportTaskTreeNode>;
  get nodeColl() {
    return this._nodeColl;
  }

  async loadDistributionTree(
    parentNode: ReportStatus['treeNode'],
    dist: IReceptionProvider,
    onlyDirectChildren = false,
  ): Promise<[model.ReportTaskTreeNodeView[], ReportTaskTreeSummary]> {
    const summary: ReportTaskTreeSummary = getEmptySummary();

    let nodes: XReportTaskTreeNode[] = await this.nodeColl.loadSpace({
      options: {
        match: { parentId: parentNode.id },
      },
    } as model.LoadOptions<XReportTreeNode>);

    if (!onlyDirectChildren && nodes.length > 0) {
      nodes = await this.loadNodes();
    } else {
      const [rootNode] = await this.nodeColl.find([parentNode.id]);
      if (!rootNode) {
        console.warn(`找不到节点 ${parentNode.id}`);
      }
      nodes.unshift(rootNode ?? {
        ...parentNode,
        name: '（已删除节点）',
      });
    }

    const nodeMap = nodes.reduce<Dictionary<model.ReportTaskTreeNodeView>>((a, v) => {
      a[v.id] = {
        ...v,
        children: [],
        count: 0,
        isLeaf: true,
      };
      return a;
    }, {});

    const root = nodeMap[parentNode.id];

    // 公共集合只有新的数据
    const nodeIds = nodes.map((n) => n.id);
    const receptionMap = await dist.findReportReceptions(nodeIds);

    const pool = Object.values(nodeMap);
    for (const node of pool) {
      node.reception = receptionMap[node.id];
      // 如果有新的刷新状态
      if (node.reception) {
        node.taskStatus = getStatus(node.reception);
      }

      const parent = nodeMap[node.parentId!];
      if (!parent) {
        continue;
      }
      parent.children.push(node);
    }

    await nextTick();
    // 筛选子树的情况
    const subNodes = getAllNodes([root]);
    for (const node of subNodes) {
      node.isLeaf = node.children.length == 0;
      summary.total++;
      const status = node.taskStatus || getStatus(node.reception);
      summary[status]++;
    }
    return [[root], summary];
  }

  loadFullDistributionTree(
    parentNode: ReportStatus['treeNode'],
    dist: IReportDistribution
  ): Promise<[model.ReportTaskTreeNodeView[], ReportTaskTreeSummary]> {

    const p: IReceptionProvider = {
      findReportReceptions: async (nodeIds) => {
        const publicMap = await dist.findReportReceptions(nodeIds);
        const privateMap = await dist.getPrivateProvider().findReportReceptions(nodeIds);
        return Object.assign({}, publicMap, privateMap);
      },
    };
    return this.loadDistributionTree(parentNode, p);
  }

  async loadDistributionSimpleTree(
    parentNode: XReportTaskTreeNode,
    dist: IReceptionStatus,
  ): Promise<[model.ReportTaskTreeNodeView[], ReportTaskTreeSummary]> {
    const summary: ReportTaskTreeSummary = getEmptySummary();

    let nodes: XReportTaskTreeNode[] = await this.nodeColl.loadSpace({
      options: {
        match: { parentId: parentNode.id },
      },
    } as model.LoadOptions<XReportTreeNode>);

    if (nodes.length > 0) {
      nodes = await this.loadNodes();
    } else {
      nodes.unshift(parentNode);
    }

    const nodeMap = nodes.reduce<Dictionary<model.ReportTaskTreeNodeView>>((a, v) => {
      a[v.id] = {
        ...v,
        children: [],
        count: 0,
        isLeaf: true,
      };
      return a;
    }, {});

    const root = nodeMap[parentNode.id];
    if (!root) {
      console.warn(`找不到节点 ${parentNode.id}(${parentNode.name})`);
      return [[], summary];
    }

    const nodeIds = nodes.map((n) => n.id);
    const receptionMap = await dist.findReportReceptionInfo(nodeIds);

    const pool = Object.values(nodeMap);
    for (const node of pool) {
      let reception = receptionMap[node.id];
      // 如果有新的刷新状态
      if (reception) {
        node.taskStatus = getStatus(reception);
      }

      const parent = nodeMap[node.parentId!];
      if (!parent) {
        continue;
      }
      parent.children.push(node);
    }

    await nextTick();
    // 筛选子树的情况
    const subNodes = getAllNodes([root]);
    for (const node of subNodes) {
      node.isLeaf = node.children.length == 0;
      summary.total++;
      const status = node.taskStatus || getStatus(node.reception);
      summary[status]++;
    }
    return [[root], summary];
  }
}
