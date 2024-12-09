import React, { useEffect, useState } from 'react';
import { IWork } from '@/ts/core';
import ReactDOM from 'react-dom';
import {
  convertNode,
  correctWorkNode,
  loadNilResouce,
  loadResource,
  ValidationInfo,
  WorkNodeDisplayModel,
} from '@/utils/work';
import ProcessTree from './ProcessTree';
import { Resizable } from 'devextreme-react';
import { Button, Layout, message, Spin } from 'antd';
import useCtrlUpdate from '@/hooks/useCtrlUpdate';
import Config from './Config';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { AiOutlineSave } from 'react-icons/ai';
import { model } from '@/ts/base';

interface IProps {
  current: IWork;
  isEdit?: boolean;
}

const Design: React.FC<IProps> = ({ current, isEdit = true }) => {
  const [saveElement, setSaveElement] = useState<any>();
  const [loaded, resource] = useAsyncLoad(async () => {
    setSaveElement(document.getElementById('modal-save'));
    const node = await current.loadNode();
    if (node && node.code) {
      return loadResource(correctWorkNode(node));
    }
    return loadNilResouce();
  }, [current]);
  const [key, Refresh] = useCtrlUpdate(current);
  const [mainWidth, setMainWidth] = React.useState<number | string>('70%');
  const [currentNode, setCurrentNode] = useState<WorkNodeDisplayModel>(resource);
  useEffect(() => {
    if (!currentNode) setCurrentNode(resource);
  });

  const onSave = async () => {
    const validation: ValidationInfo = {
      isPass: true,
      hasGateway: false,
    };
    //数据结构转化
    const resource_ = convertNode(resource, validation);
    if (validation.isPass) {
      current.metadata.hasGateway = validation.hasGateway;
      if (
        await current.update({
          ...current.metadata,
          node: resource_,
        } as model.WorkDefineModel)
      ) {
        message.info('保存成功');
      }
    }
  };

  if (!loaded || !currentNode) {
    return (
      <Spin tip={'资源信息加载中...'}>
        <div style={{ width: '100%', height: '100%' }}></div>
      </Spin>
    );
  }
  return (
    <Layout>
      {saveElement &&
        ReactDOM.createPortal(
          <Button size="small" type="primary" onClick={() => onSave()}>
            <AiOutlineSave size={16} style={{ verticalAlign: 'middle' }} />
            <span
              style={{
                fontSize: '12px',
                marginLeft: '2px',
                lineHeight: '24px',
                verticalAlign: 'middle',
              }}>
              发布
            </span>
          </Button>,
          saveElement,
        )}
      <Resizable
        handles={'right'}
        width={mainWidth}
        maxWidth={800}
        minWidth={200}
        onResize={(e) => setMainWidth(e.width)}>
        <Layout.Sider key={key} width={'100%'} style={{ height: '100%' }}>
          <ProcessTree
            target={current.directory.target}
            isEdit={isEdit}
            resource={resource}
            isGroupWork={current.typeName == '集群模板'}
            version={current.metadata.version}
            onSelectedNode={(node) => {
              setCurrentNode(node);
            }}
          />
        </Layout.Sider>
      </Resizable>
      <Layout.Content>
        <Config
          key={currentNode.id}
          node={currentNode}
          rootNode={resource}
          define={current}
          refresh={Refresh}
          isGroupWork={current.typeName == '集群模板'}
        />
      </Layout.Content>
    </Layout>
  );
};

export default Design;
