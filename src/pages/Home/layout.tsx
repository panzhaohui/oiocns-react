import React from 'react';
import { MenuItemType } from 'typings/globelType';
import NavigationBar from './components/HomeNavTemplate';

/**
 * 内容区模板类
 */
type BudgetLayoutType = {
  previewFlag?: string;
  siderMenuData: MenuItemType;
  rightBar?: React.ReactNode;
  selectMenu: MenuItemType;
  rootMenu: MenuItemType;
  onSelect?: (item: MenuItemType) => void;
  onMenuClick?: (item: MenuItemType, menuKey: string) => void;
};

/**
 * 内容区模板
 *
 * 包含：左侧、内容区顶部(面包屑、操作区)、内容区
 * @returns
 */
const BudgetLayout: React.FC<BudgetLayoutType> = (props) => {
  return (
    <>
      <NavigationBar />
    </>
  );
};

export default BudgetLayout;
