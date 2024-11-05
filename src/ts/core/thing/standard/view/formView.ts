import { IBaseView, BaseView } from './baseView';

export interface IFormView extends IBaseView {
  /** 加载组织菜单 */
  loadOrganizationMenu(): Promise<any[]>;
  /** 加载分类菜单 */
  loadSpeciesMenu(): Promise<any[]>;
}
/** 表单视图 */
export class FormView extends BaseView implements IFormView {
  //TODO: 从页面抽离逻辑

  async loadOrganizationMenu() {
    if (this.isGroupSpace) {
      //TODO: 成员/配置的组织树
    }
    return [];
  }
  async loadSpeciesMenu() {
    //已配置侧边展示 的分类 字典
    return [];
  }
}
