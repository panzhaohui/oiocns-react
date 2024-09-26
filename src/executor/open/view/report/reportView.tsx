import React, { createRef, useEffect, useState } from 'react';
import { IDirectory } from '@/ts/core';
import { model, schema } from '@/ts/base';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import { Layout, Spin, Tabs, Typography } from 'antd';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import Sider from 'antd/lib/layout/Sider';
import { TreeView } from 'devextreme-react';
import { TreeViewTypes } from 'devextreme-react/cjs/tree-view';
import 'handsontable/dist/handsontable.min.css';
import ReportViewer from './reportViewer';

interface ViewContentType {
  form: schema.XView;
  directory: IDirectory;
}
const ReportView: React.FC<ViewContentType> = ({ form, directory }) => {
  console.log(form, 'form====>');
  const [select, setSelcet] = useState();
  const [fields, setFields] = useState<model.FieldModel[]>([]);
  const formOptions = form.options?.formOptions ?? [];
  const [loaded] = useAsyncLoad(async () => {
    console.log('1');
  });
  const treeViewRef = createRef<TreeView<any>>();

  const FormBrower: React.FC = () => {
    const [treeData, setTreeData] = useState<any>([]);
    const [selectMenu, setSelcetMenu] = useState<any>([]);

    const loadSpeciesItemMenu = () => {
      const speciesFields = fields.filter((i) => i.options?.species);
      const result: any[] = [];
      for (const filed of speciesFields) {
        const newFiled = filed;
        result.push({
          key: filed.id,
          item: newFiled,
          label: filed.name,
          hasItems: true,
          children: [],
        });
      }
      return result;
    };

    useEffect(() => {
      const result = loadSpeciesItemMenu();
      setTreeData(result);
      setSelcetMenu(result);
    }, []);

    if (!selectMenu && !treeData) return <></>;

    const loadDeatil = () => {
      if (select) {
        return 1234;
      }
    };

    const customTreeView = () => {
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

      const getChildren = async (node: TreeViewTypes.Node) => {
        let result: any[] = [],
          children: any[] = [],
          items: any[] = [];
        if (node.parent) {
          children = await metaForm.loadItemsByParentId(
            [node.itemData?.item.speciesId],
            [node.key],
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
            hasItems: arr.length > 0 ? true : false,
            children: arr,
          });
        }
        return result;
      };

      const createChildren = async (node: TreeViewTypes.Node) => {
        let result: any[] = [];
        if (node) {
          result = await getChildren(node);
        } else {
          result = loadSpeciesItemMenu();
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
            keyExpr="key"
            parentIdExpr="parentId"
            selectionMode="single"
            selectNodesRecursive={false}
            displayExpr="label"
            selectByClick={true}
            searchEnabled
            onItemClick={(item) => {
              setSelcetMenu(item.itemData);
            }}
          />
        </div>
      );
    };

    return (
      <React.Fragment>
        {select ? (
          <>{loadDeatil()}</>
        ) : (
          <Layout className={'main_layout'}>
            <Layout className={'body'}>
              <Sider className={'sider'} width={250}>
                <div className={'title'}>
                  <div className={'label'}>
                    <span style={{ marginRight: 6 }}>
                      <EntityIcon entityId={form.id} size={18} />
                    </span>
                    <Typography.Text ellipsis>{form.name}</Typography.Text>
                  </div>
                </div>
                <div className={'container'} id="templateMenu">
                  {customTreeView()}
                </div>
              </Sider>
              <div className={'content'} style={{ width: 'calc(100% - 250px)' }}>
                <Tabs
                  type={'card'}
                  tabPosition={'bottom'}
                  items={formOptions?.map((item, _index) => {
                    return {
                      label: item.name,
                      key: item.id,
                      children: (
                        <ReportViewer
                          form={item}
                          directory={directory}
                          readonly={true}
                          height={'calc(85vh - 40px)'}
                        />
                      ),
                    };
                  })}
                />
              </div>
            </Layout>
          </Layout>
        )}
      </React.Fragment>
    );
  };

  return (
    <>
      {loaded ? (
        <FormBrower />
      ) : (
        <Spin tip={'配置信息加载中...'}>
          <div style={{ width: '100%', height: '100%' }}></div>
        </Spin>
      )}
    </>
  );
};

export default ReportView;
