import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import FullScreenModal from '@/components/Common/fullScreen';
import { schema } from '@/ts/base';
import { IDirectory } from '@/ts/core';
import React, { useState } from 'react';
import DictFormView from './DictFormView';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { Spin } from 'antd';
import { IFormView } from '@/ts/core/thing/standard/view/formView';
interface IProps {
  current: IFormView;
  form: schema.XView;
  directory: IDirectory;
  isMemberView: boolean;
  finished: () => void;
}

/** 表单查看--字典项过多 */
const DictFormViewModal: React.FC<IProps> = ({
  current,
  form,
  directory,
  isMemberView,
  finished,
}) => {
  const [formView, setFormView] = useState<schema.XView>(form);

  const [loaded] = useAsyncLoad(async () => {
    const data = await current.load();
    setFormView(data);
  }, []);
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
      {loaded ? (
        <DictFormView form={formView} directory={directory} isMemberView={isMemberView} />
      ) : (
        <Spin tip={'配置信息加载中...'}>
          <div style={{ width: '100%', height: '100%' }}></div>
        </Spin>
      )}
    </FullScreenModal>
  );
};

export default DictFormViewModal;
