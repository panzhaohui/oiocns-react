import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import FullScreenModal from '@/components/Common/fullScreen';
import { schema } from '@/ts/base';
import { IDirectory } from '@/ts/core';
import React from 'react';
import '../../form/index.less';
import _ from 'lodash';
import DictFormView from './DictFormView'
interface IProps {
  form: schema.XForm & { options?: { organizationTree: string } };
  directory: IDirectory;
  finished: () => void;
}

/** 表单查看--字典项过多 */
const DictFormViewModal: React.FC<IProps> = ({ form, directory, finished }) => {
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
        <DictFormView 
          form={form}
          directory={directory}
        />
    </FullScreenModal>
  );
};

export default DictFormViewModal;
