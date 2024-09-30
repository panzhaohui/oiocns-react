import { IBaseView, BaseView } from './baseView';
import { schema } from '@/ts/base';

export interface IReportView extends IBaseView {
  /** 加载当前单位的报表树节点 */
  loadNodes(nodes: schema.XReportTreeNode[]): Promise<any[] | undefined>;
}
/** 报表视图 */
export class ReportView extends BaseView implements IReportView {
  async loadNodes(nodes: schema.XReportTreeNode[]) {
    const targetNode = nodes.find((item) => item.id === this.belongId);
    if (!targetNode) {
      return [];
    }
    if (targetNode.nodeTypeName === '单户表') {
      return [targetNode];
    } else if (targetNode.nodeTypeName === '汇总表') {
      const matchingElement = nodes.filter((item) => item.parentId === targetNode.treeId);
      return matchingElement;
    }
  }
}
