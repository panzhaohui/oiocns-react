import React from 'react';
import { IView } from '@/ts/core';
import FormView from './form';
import ReportView from './report';
import { ViewType } from '@/ts/base/enum';
import { message } from 'antd';

interface ViewContentType {
  current: IView;
  cmdType: string;
  finished: () => void;
}
const Index: React.FC<ViewContentType> = ({ current, cmdType, finished }) => {
  console.log('打开视图', cmdType, current, current.typeName, current.subTypeName);
  if (!current.subTypeName) {
    current.subTypeName = ViewType.Form;
  }
  switch (current.subTypeName) {
    case ViewType.Form:
      return (
        <FormView
          form={current.metadata}
          directory={current.directory}
          isMemberView={cmdType === 'openMember'}
          finished={finished}
        />
      );
    case ViewType.Chart:
    case ViewType.Total:
    case ViewType.Report:
      return (
        <ReportView
          form={current.metadata}
          directory={current.directory}
          finished={finished}
        />
      );
    case ViewType.Summary:
    default:
      message.warn(`暂不支持视图类型： ${current.typeName}`);
      return <></>;
  }
};

export default Index;
