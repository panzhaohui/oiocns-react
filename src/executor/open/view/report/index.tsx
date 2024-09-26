import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import FullScreenModal from '@/components/Common/fullScreen';
import { schema } from '@/ts/base';
import { IDirectory } from '@/ts/core';
import React from 'react';
import ReportView from './reportView';

interface IProps {
  form: schema.XView;
  directory: IDirectory;
  finished: () => void;
}

const ReportViewModal: React.FC<IProps> = ({ form, directory, finished }) => {
  console.log(form, directory, '123231');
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
      <ReportView form={form} directory={directory} />
    </FullScreenModal>
  );
};

export default ReportViewModal;
