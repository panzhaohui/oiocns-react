import React, { useState } from 'react';
import { IWork } from '@/ts/core';
import { WorkNodeDisplayModel } from '@/utils/work';
import ProcessTree from './ProcessTree';
import { Resizable } from 'devextreme-react';
import { Layout } from 'antd';
import useCtrlUpdate from '@/hooks/useCtrlUpdate';
import Config from './Config';

interface IProps {
  current: IWork;
  resource: WorkNodeDisplayModel;
}

const Design: React.FC<IProps> = ({ current, resource }) => {
  const [key, Refresh] = useCtrlUpdate(current);
  const [mainWidth, setMainWidth] = React.useState<number | string>('70%');
  const [currentNode, setCurrentNode] = useState<WorkNodeDisplayModel>(resource);

  return (
    <Layout>
      <Resizable
        handles={'right'}
        width={mainWidth}
        maxWidth={800}
        minWidth={400}
        onResize={(e) => setMainWidth(e.width)}>
        <Layout.Sider key={key} width={'100%'} style={{ height: '100%' }}>
          <ProcessTree
            target={current.directory.target}
            isEdit={true}
            resource={resource}
            isGroupWork={current.typeName == '集群模板'}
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
