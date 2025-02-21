import React, { FC } from 'react';
import './index.less';
import { styleTemplate } from './style';
import { IWorkTask, IWorkApply } from '@/ts/core';
import Template1 from './Template1';
import Drafts from './drafts';
import { XWorkTask } from '@/ts/base/schema';

interface IProps {
  name?: string;
  instanceData?: any;
  printData: any;
  print: any;
  current?: IWorkTask | IWorkApply;
  tasks: XWorkTask[];
  allNodes: any[];
  type?: string;
  primary?: any;
  loading: () => void;
}
const Template: FC<IProps> = ({
  printData,
  current,
  loading,
  print,
  type,
  name,
  instanceData,
  primary,
  tasks,
  allNodes,
}) => {
  return (
    <>
      {type != 'default' && current && (
        <Template1
          printData={printData}
          print={print}
          tasks={tasks}
          allNodes={allNodes}
          current={current as IWorkTask}
          loading={loading}
          styleTemplate={styleTemplate}
        />
      )}
      {type == 'default' && name && instanceData && (
        <Drafts
          name={name}
          instanceData={instanceData}
          printData={printData}
          print={print}
          loading={loading}
          primary={primary}
          styleTemplate={styleTemplate}
        />
      )}
    </>
  );
};
export default Template;
