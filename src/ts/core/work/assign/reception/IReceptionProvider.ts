import { ReceptionStatusModel } from '@/ts/base/model';
import { schema } from '../../../../base';


export interface IReceptionProvider {
  /** 根据节点id获取任务接收列表 */
  findReportReceptions(nodeIds: string[]): Promise<Dictionary<schema.XReception | null>>;
}

export interface IReceptionStatus {
  /** 根据节点id获取任务接收列表 */
  findReportReceptionInfo(nodeIds: string[]): Promise<Dictionary<ReportReceptionInfo | null>>;
}



export interface ReportReceptionInfo extends ReceptionStatusModel {
  id: string;
  nodeId: string;
}
