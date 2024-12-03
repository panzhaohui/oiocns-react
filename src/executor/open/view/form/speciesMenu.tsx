import React, { createRef, useEffect, useState } from 'react';
import TreeView, { TreeViewTypes } from 'devextreme-react/cjs/tree-view';
import { IDirectory, IView } from '@/ts/core';
import { ReportTree } from '@/ts/core/thing/standard/reporttree/ReportTree';
import { schema } from '@/ts/base';
import { cloneDeep } from 'lodash';

interface SpeciesMenuType {
  form: schema.XView;
  metaForm: IView;
  directory: IDirectory;
  searchType: string;
  isMemberView: boolean; //是否成员视图
  setSelectSpecies: React.Dispatch<React.SetStateAction<any[]>>;
}
const SpeciesMenu: React.FC<SpeciesMenuType> = ({
  form,
  metaForm,
  directory,
  searchType,
  isMemberView,
  setSelectSpecies,
}) => {
  const [treeData, setTreeData] = useState<any>([]);
  const treeViewRef = createRef<TreeView<any>>();
  const loadSpeciesItemMenu = () => {
    const speciesFields = metaForm.fields.filter((i) => i.options?.species);
    const result: any[] = [];
    for (const filed of speciesFields) {
      const newFiled = filed;
      const targetFilterKey = newFiled.options?.viewFilterKey || filed.code;
      result.push({
        key: filed.id,
        item: newFiled,
        label: filed.name,
        hasItems: true,
        rootCode: targetFilterKey,
        typeName: filed.valueType,
        children: [],
      });
    }
    return result;
  };
  const treeItemMenu = async () => {
    let rootCode: string = '';
    const loopData = (arr: any[]): any[] => {
      return arr.map((item: any) => {
        item.value = item.targetId;
        return {
          key: item.id,
          label: item.name,
          rootCode,
          hasItems: item.children.length > 0,
          typeName: '组织树',
          children: loopData(item.children),
          value: item.targetId,
          item: item,
        };
      });
    };
    let result = [];
    if (searchType === 'tree' && form.options?.organizationTree) {
      const res = await directory.resource.reportTreeColl.find([
        form.options.organizationTree,
      ]);
      if (Array.isArray(res) && res.length > 0) {
        const _field = res[0];
        const tree = new ReportTree(_field, directory);
        let nodes = cloneDeep(await tree.loadNodes(true));
        const root = nodes.find((n) => n.id == _field.rootNodeId);
        if (!root) {
          return [];
        }
        rootCode = root.code;
        let subTree = await tree.loadSubTree(root);
        result = loopData(subTree);
      }
    }
    return result;
  };

  useEffect(() => {
    const result = loadSpeciesItemMenu();
    setTreeData(result);
  }, []);

  const getItem = async (node: TreeViewTypes.Node, fileds: any) => {
    const arr = fileds.map((filed: any) => {
      return filed.id;
    });
    const children = await metaForm.loadItemsByParentId(
      [node.itemData?.item.speciesId],
      arr,
    );
    return children;
  };

  const getSpeciesChildren = async (node: TreeViewTypes.Node) => {
    let result: any[] = [],
      children: any[] = [],
      items: any[] = [];
    if (node.parent) {
      children = await metaForm.loadItemsByParentId(
        [node.itemData?.item.speciesId],
        [node.itemData?.key],
      );
      items = await getItem(node, children);
    } else {
      children = await metaForm.loadItemsByParentId(
        [node.itemData?.item.speciesId],
        [undefined],
      );
      items = await getItem(node, children);
    }
    for (const filed of children) {
      let arr: any[] = [];
      items.forEach((item: any) => {
        if (item.parentId === filed.id) {
          const newFiled: any = item;
          newFiled.value = 'S' + newFiled.id;
          arr.push({
            key: item.id,
            item: newFiled,
            label: item.name,
            parentId: item.parentId,
            hasItems: false,
            rootCode: item.code,
            typeName: '分类型',
            children: [],
          });
        }
      });
      const newFiled = filed;
      newFiled.value = 'S' + newFiled.id;
      result.push({
        key: filed.id,
        item: newFiled,
        label: filed.name,
        parentId: node.key,
        rootCode: node.itemData?.rootCode,
        hasItems: arr.length > 0 ? true : false,
        typeName: '分类型',
        children: arr,
      });
    }
    return result;
  };

  const getOrganizationChildren = async (node: TreeViewTypes.Node) => {
    const loopData = (arr: any[], pid?: string): any[] => {
      return arr.map((item: any) => {
        return {
          key: item.id,
          label: item.name,
          parentId: pid,
          rootCode: node.itemData?.rootCode,
          hasItems: item.children.length > 0,
          typeName: '组织树',
          value: item.targetId,
          children: loopData(item.children, item.id),
          item: item,
        };
      });
    };

    if (node.itemData?.item) {
      if (node.itemData.children) {
        return node.itemData.children.map((v: { [x: string]: any }) => {
          v['parentId'] = node.key;
          return v;
        });
      }
      const tree = new ReportTree(node.itemData.item, directory);
      let nodes = cloneDeep(await tree.loadNodes(true));
      const root = nodes.find((n) => n.id == node.itemData?.item.rootNodeId);
      if (!root) {
        return [];
      }
      let subTree = await tree.loadSubTree(root);
      return loopData(subTree);
    }

    return [];
  };

  const createChildren = async (node: TreeViewTypes.Node) => {
    let result: any[] = [];
    if (node) {
      switch (node.itemData!.typeName) {
        case '组织树':
          result = await getOrganizationChildren(node);
          break;
        case '分类型':
        case '分类项':
        case '选择型':
          result = await getSpeciesChildren(node);
          break;
        default:
          console.log('暂不支持类型：', node);
          result = [];
          break;
      }
    } else {
      result = [...(await treeItemMenu()), ...loadSpeciesItemMenu()];
    }
    return result;
  };

  return (
    <div style={{ height: 'calc(100vh - 150px)', overflow: 'auto' }}>
      <TreeView
        ref={treeViewRef}
        dataStructure="plain"
        dataSource={treeData}
        expandNodesRecursive={false}
        createChildren={createChildren}
        keyExpr="id"
        parentIdExpr="parentId"
        selectionMode="multiple"
        selectNodesRecursive={isMemberView ? false : true}
        showCheckBoxesMode={isMemberView ? 'none' : 'normal'}
        displayExpr="label"
        selectByClick={true}
        searchEnabled
        onItemSelectionChanged={(e) => {
          const currentItem = e.node;
          const allSelecteds = e.component.getSelectedNodes();
          if (currentItem?.selected) {
            const oldSelectKey = allSelecteds.find(
              (v) =>
                v.itemData?.rootCode === currentItem?.itemData?.rootCode &&
                v.itemData?.key !== currentItem?.itemData?.key,
            );
            !isMemberView &&
              currentItem.itemData?.typeName !== '组织树' &&
              oldSelectKey &&
              treeViewRef.current?.instance.unselectItem(oldSelectKey.itemData);
          }
          setSelectSpecies(allSelecteds.filter((v) => v.selected));
        }}
      />
    </div>
  );
};

export default React.memo(SpeciesMenu, (pre, next) => pre.form.id === next.form.id);
