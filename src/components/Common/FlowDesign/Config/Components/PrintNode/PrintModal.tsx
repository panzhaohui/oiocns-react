import React, { FC, useState, useEffect } from 'react';
import FullScreenModal from '@/components/Common/fullScreen';
import PrintTemplate from './Template';
import Drafts from './Template/drafts';
import { IPrint, IWork, IWorkTask } from '@/ts/core';
import { schema } from '@/ts/base';
import orgCtrl from '@/ts/controller';
import { Spin } from 'antd';
interface IProps {
  refresh: (cur: any) => void;
  printType: string;
  print: any;
  work?: IWork | IWorkTask;
  primaryForms: schema.XForm[];
  detailForms: schema.XForm[];
  resource: any;
  type?: string;
  ser?: any;
}

const ConfigModal: FC<IProps> = (props) => {
  const [print2, setPrint2] = useState<IPrint>();
  const [loaded, setLoaded] = useState<boolean>(false);
  useEffect(() => {
    const fetchData = async () => {
      setLoaded(false);
      const IPrints = await orgCtrl.loadPrint();
      IPrints.forEach((item: any) => {
        if (item.id === props.printType) {
          const print = item as IPrint;
          setPrint2(print);
        }
      });
      setLoaded(true);
    };
    fetchData();
  }, []);
  return (
    <FullScreenModal
      open
      title={'打印模板配置'}
      onCancel={() => props.refresh(props.resource)}
      destroyOnClose
      width={'80vw'}
      bodyHeight={'70vh'}>
      <>
        {!loaded && (
          <Spin tip={'信息加载中...'}>
            <div style={{ width: '100%', height: '100%' }}></div>
          </Spin>
        )}
        {props.type != 'default' && props.work && loaded && (
          <PrintTemplate
            resource={props.resource}
            printType={props.printType}
            work={props.work}
            primaryForms={props.primaryForms}
            detailForms={props.detailForms}
            print={print2 as IPrint}
            type={props.type}
          />
        )}
        {props.type == 'default' && loaded && (
          <Drafts
            resource={props.resource}
            printType={props.printType}
            ser={props.ser}
            primaryForms={props.primaryForms}
            detailForms={props.detailForms}
            print={print2 as IPrint}
          />
        )}
      </>
    </FullScreenModal>
  );
};

export default ConfigModal;
