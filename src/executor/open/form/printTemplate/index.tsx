import React, { FC } from 'react';
import './index.less';
import { styleTemplate } from './style';
import Template1 from './Template1';
import { schema } from '@/ts/base';

interface IProps {
  printData: any;
  print: any;
  current: any;
  att:schema.XAttribute[];
  loading: () => void;
}
const Template: FC<IProps> = ({ printData, current, loading, print,att }) => {
  return (
    <>
      <Template1
        printData={printData}
        print={print}
        current={current}
        loading={loading}
        styleTemplate={styleTemplate}
        att={att}
      />
    </>
  );
};
export default Template;
