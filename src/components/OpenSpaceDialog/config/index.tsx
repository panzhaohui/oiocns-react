import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import React from 'react';
import { loadFileMenus } from '@/executor/fileOperate';
import { MenuItemType } from 'typings/globelType';
import { ITarget, IDirectory, IAbstractSpace } from '@/ts/core';

const createMenu = (target: ITarget, children: MenuItemType[]) => {
  return {
    key: target.abstractSpace.key,
    item: target.abstractSpace,
    label: target.name,
    itemType: target.abstractSpace.typeName,
    menus: loadFileMenus(target.abstractSpace),
    tag: [target.typeName],
    icon: <EntityIcon entityId={target.id} size={18} />,
    children: children,
  };
};

/** 编译空间树 */
const buildSpaceTree = (
  spaces: IAbstractSpace[],
  typeNames: string[],
): MenuItemType[] => {
  return spaces.map((space) => {
    let children: MenuItemType[] = [];
    if (space.typeName === '空间') {
      children = buildSpaceTree(space.children, typeNames);
    }
    return {
      key: space.key,
      item: space,
      label: space.name,
      tag: [space.typeName],
      icon: <EntityIcon entityId={space.id} typeName={space.typeName} size={18} />,
      itemType: space.typeName,
      menus: loadFileMenus(space),
      children: children,
    };
  });
};

/** 获取个人菜单 */
const getSpaceMenu = (directory: IDirectory, typeNames: string[]) => {
  return createMenu(
    directory.target,
    buildSpaceTree(directory.target.abstractSpace.children, typeNames),
  );
};

/** 加载设置模块菜单 */
export const loadSettingMenu = (
  directory: IDirectory,
  typeNames?: string[] | undefined,
) => {
  if (!typeNames) {
    typeNames = ['人员', '单位', '空间', '仓储空间'];
  }
  const rootMenu: MenuItemType = getSpaceMenu(directory, typeNames);
  return rootMenu;
};
