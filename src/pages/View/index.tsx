import React  from 'react';
import orgCtrl from '@/ts/controller';
import FormView from '@/executor/open/view/form/formView';
import AssetModule from '@/components/DataPreview/session/WorkBench/AssetModule';
import { MallTemplate } from '@/executor/open/mallTemplate/pages';
import { InstrumentTemplate } from '@/executor/open/instrumentTemplate/pages';
import { DashboardTemplateHomeView } from '@/executor/open/dashboardTemplate';
import { IMallTemplate } from '@/ts/core/thing/standard/page/mallTemplate';
import { TotalView } from '@/ts/core/thing/standard/view/totalView';
import LedgerForm from '@/executor/open/view/ledger/LedgerForm';
import { IView } from '@/ts/core';

const View: React.FC = () => {
  const renderApp = (entity: any) => {
    const typeName = entity.metadata?.typeName;
    let data = <></>;
    switch (typeName) {
      case '应用':
        data = <AssetModule key={entity.key} selectXApp={entity}></AssetModule>;
        break;
      case '商城模板':
        data = <MallTemplate current={entity as IMallTemplate} />;
        break;
      case '商城模板-大仪':
        data = <InstrumentTemplate current={entity as IMallTemplate} />;
        break;
      case '视图':
        if (entity.groupTags.includes('图表视图')) {
          data = <DashboardTemplateHomeView current={entity as any} />;
          break;
        } else if (entity instanceof TotalView) {
          data = (
            <LedgerForm
              isFull={false}
              current={entity as IView}
              form={entity.metadata as any}
              directory={entity.directory}
            />
          );
        } else {
          data = (
            <FormView
              form={entity.metadata}
              directory={entity.directory}
              isMemberView={false}
            />
          );
        }
        break;
    }
    return data;
  };
  return <div style={{overflow: 'scroll'}}>{renderApp(orgCtrl.viewEntity)}</div>;
};
export default View;
