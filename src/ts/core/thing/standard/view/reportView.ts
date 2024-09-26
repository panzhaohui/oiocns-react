import { DataProvider, IBelong, IDirectory } from '@/ts/core';
import { IBaseView, BaseView } from './baseView';
import { schema } from '@/ts/base';

export interface IReportView extends IBaseView {
//   /** 当前用户 */
//   user: DataProvider;
//   /** 归属空间 */
//   belong: IBelong;
}
/** 报表视图 */
export class ReportView extends BaseView implements IReportView {
//   constructor(_metadata: schema.XView, _directory: IDirectory) {
//     super(_metadata as any, _directory);
//     this.user = _user;
//   }
//   user: DataProvider;
//   get belong(): IBelong {
//     for (const company of this.user.user!.companys) {
//       if (company.id === this.metadata.belongId) {
//         return company;
//       }
//     }
//     return this.user.user!;
//   }
}
