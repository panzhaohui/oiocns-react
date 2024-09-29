import React, { createRef, useState } from 'react';
import { IDirectory } from '@/ts/core';
import { schema } from '@/ts/base';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import { Layout, Spin, Tabs, Typography } from 'antd';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import Sider from 'antd/lib/layout/Sider';
import { TreeView } from 'devextreme-react';
import 'handsontable/dist/handsontable.min.css';
import ReportViewer from './reportViewer';
import { IReportView } from '@/ts/core/thing/standard/view/reportView';

interface ViewContentType {
  current: IReportView;
  form: schema.XView;
  directory: IDirectory;
}
const ReportView: React.FC<ViewContentType> = ({ current, form, directory }) => {
  const formOptions = form.options?.formOptions ?? [];
  const [treeData, setTreeData] = useState<schema.XReportTreeNode[]>([]);
  const [loaded] = useAsyncLoad(async () => {
    const treeInfo = form.options?.treeInfo ?? ({} as schema.XTreeInfo);
    if (treeInfo.directoryId) {
      try {
        // const tree = await directory.searchFile(
        //   treeInfo.directoryId,
        //   treeInfo.applicationId,
        //   treeInfo.id,
        //   treeInfo.key,
        // );
        const treeNodes = await current.loadNodes(treeInfo.nodes);
        setTreeData(treeNodes ?? []);
      } catch (error) {
        console.error('Failed to fetch tree:', error);
      }
    }
  });
  const treeViewRef = createRef<TreeView<any>>();

  const FormBrower: React.FC = () => {
    const [selectMenu, setSelectMenu] = useState<any>([]);

    const customTreeView = () => {
      return (
        <div style={{ height: 'calc(100vh - 150px)', overflow: 'auto' }}>
          <TreeView
            ref={treeViewRef}
            dataStructure="plain"
            dataSource={treeData}
            expandNodesRecursive={false}
            keyExpr="key"
            parentIdExpr="parentId"
            selectionMode="single"
            selectNodesRecursive={false}
            displayExpr="label"
            selectByClick={true}
            searchEnabled
            onItemClick={(item) => {
              setSelectMenu(item.itemData);
            }}
          />
        </div>
      );
    };

    return (
      <React.Fragment>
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
                        selectMenu={selectMenu}
                      />
                    ),
                  };
                })}
              />
            </div>
          </Layout>
        </Layout>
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
