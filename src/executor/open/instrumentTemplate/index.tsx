import FullScreenModal from '@/components/Common/fullScreen';
import { IMallTemplate } from '@/ts/core/thing/standard/page/mallTemplate';
import React from 'react';
import { InstrumentTemplate } from './pages';

interface IProps {
  current: IMallTemplate;
  finished: () => void;
}

const InstrumentView: React.FC<IProps> = ({ current, finished }) => {
  return (
    <FullScreenModal
      open
      centered
      fullScreen
      width={'80vw'}
      bodyHeight={'80vh'}
      destroyOnClose
      title={'页面预览'}
      onCancel={() => finished()}>
      <InstrumentTemplate current={current}/>
    </FullScreenModal>
  );
};

export default InstrumentView;
