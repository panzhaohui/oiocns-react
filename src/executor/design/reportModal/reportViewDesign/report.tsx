import React, { useEffect, useState } from 'react';
import { IView } from '@/ts/core';
import { Emitter } from '@/ts/base/common';
import ReportViewer from './reportViewer';
import { XFormOptions } from '@/ts/base/schema';
import { Empty, Tabs } from 'antd';

interface IProps {
  current: IView;
  onItemSelected: (index: number) => void;
  notityEmitter: Emitter;
}

const ReportRender: React.FC<IProps> = ({ current, notityEmitter }: IProps) => {
  const [formOptions, setFormOptions] = useState<XFormOptions[]>(
    current.metadata.options?.formOptions ?? [],
  );

  useEffect(() => {
    const id = notityEmitter.subscribe((_, type, _data) => {
      if (type === 'form') {
        setFormOptions(current.metadata.options?.formOptions ?? []);
      }
    });
    return () => {
      notityEmitter.unsubscribe(id);
    };
  }, []);

  return (
    <>
      {formOptions.length > 0 ? (
        <>
          <div>
            {formOptions.length}
            <Tabs
              type={'card'}
              tabPosition={'bottom'}
              items={formOptions?.map((item, _index) => {
                return {
                  label: item.name,
                  key: item.id,
                  children: (
                    <ReportViewer
                      current={current}
                      form={item}
                      readonly={true}
                      height={'calc(85vh - 20px)'}
                      allowEdit={false}
                    />
                  ),
                };
              })}
            />
          </div>
        </>
      ) : (
        <Empty>暂未获取到配置信息</Empty>
      )}
    </>
  );
};

export default ReportRender;
