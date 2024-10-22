import React from 'react';
import FormView from './form';
import ReportView from './report';
import { ViewType } from '@/ts/base/enum';
import { message } from 'antd';
import { IView } from '@/ts/core';
import { IReportView } from '@/ts/core/thing/standard/view/reportView';
import { IFormView } from '@/ts/core/thing/standard/view/formView';

interface ViewContentType {
  current: IView;
  cmdType: string;
  finished: () => void;
}
const Index: React.FC<ViewContentType> = ({ current, cmdType, finished }) => {
  if (!current.subTypeName) {
    current.subTypeName = ViewType.Form;
  }
  switch (current.subTypeName) {
    case ViewType.Form:
      return (
        <FormView
          current={current as IFormView}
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
          current={current as IReportView}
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
