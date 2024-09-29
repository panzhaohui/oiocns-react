import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import FullScreenModal from '@/components/Common/fullScreen';
import { schema } from '@/ts/base';
import { IDirectory } from '@/ts/core';
import React from 'react';
import ReportView from './reportView';
import { IReportView } from '@/ts/core/thing/standard/view/reportView';

interface IProps {
  current: IReportView;
  form: schema.XView;
  directory: IDirectory;
  finished: () => void;
}

const ReportViewModal: React.FC<IProps> = ({ current, form, directory, finished }) => {
  return (
    <FullScreenModal
      centered
      open={true}
      fullScreen
      width={'80vw'}
      title={form.name}
      bodyHeight={'80vh'}
      icon={<EntityIcon entityId={form.id} />}
      destroyOnClose
      onCancel={() => finished()}>
      <ReportView current={current} form={form} directory={directory} />
    </FullScreenModal>
  );
};

export default ReportViewModal;
