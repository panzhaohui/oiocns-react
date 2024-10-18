import React, { useEffect, useState } from 'react';
import { schema } from '@/ts/base';
import { IEntity } from '@/ts/core';
import SpeciesModal from './speciesModal';
import WorkModal from './workModal';
import FillWorkModal from './fillWorkModal';
import FormModal from './formModal';
import { TransferModal } from './transferModal';
import TemplateModal from './templateModal';
import MallTemplateModal from './mallTemplateModal';
import DashboardTemplateModal from './dashboardTemplateModal';
import ReportModal from './reportModal';
import ReportTreeModal from './reportTreeModal';
import DocumentModal from './documentModal';
import DataAnalysisModal from './dataAnalysisModal';
interface IProps {
  cmd: string;
  entity: IEntity<schema.XEntity>;
  finished: () => void;
}

const OperateModal: React.FC<IProps> = ({ cmd, entity, finished }) => {
  const [loaded, setLoaded] = useState<boolean>(false);

  useEffect(() => {
    const load = async () => {
      await (entity as any)?.load();
      setLoaded(true);
    };
    if (
      ['表单', '报表', '视图'].includes((entity as IEntity<schema.XEntity>)?.typeName)
    ) {
      load();
    }
  }, [entity]);
  switch (entity.typeName) {
    case '视图':
    case '表单':
      if (loaded) {
        if (cmd == 'dataAnalysis') {
          return <DataAnalysisModal finished={finished} current={entity as any} />;
        }
        if (cmd == 'design' && (entity as any).subTypeName == '报表') {
          return <ReportModal finished={finished} current={entity as any} />;
        }
        return <FormModal finished={finished} current={entity as any} />;
      } else {
        return <></>;
      }
    case '报表':
      if (loaded) {
        return <ReportModal finished={finished} current={entity as any} />;
      } else {
        return <></>;
      }
    case '迁移配置':
      return <TransferModal finished={finished} current={entity as any} />;
    case '页面模板':
      return <TemplateModal finished={finished} current={entity as any} />;
    case '数据模板':
      return <DashboardTemplateModal finished={finished} current={entity as any} />;
    case '商城模板':
      return <MallTemplateModal finished={finished} current={entity as any} />;
    case '文档模板':
      return <DocumentModal finished={finished} current={entity as any} />;
    case '办事':
    case '集群模板':
      if (cmd == 'fillWork') {
        return <FillWorkModal finished={finished} current={entity as any} />;
      }
      return <WorkModal finished={finished} current={entity as any} />;
    case '字典':
    case '分类':
      return <SpeciesModal finished={finished} current={entity as any} />;
    case '报表树':
      return <ReportTreeModal finished={finished} current={entity as any} />;
    default:
      return <></>;
  }
};

export default OperateModal;
