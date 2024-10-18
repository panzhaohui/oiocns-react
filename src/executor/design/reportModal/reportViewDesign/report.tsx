import React, { useEffect, useState } from 'react';
import { IView } from '@/ts/core';
import { Emitter } from '@/ts/base/common';
import ReportViewer from './reportViewer';
import { XFormOptions } from '@/ts/base/schema';
import { Empty, Spin, Tabs } from 'antd';
import { Form } from '@/ts/core/thing/standard/form';
import { schema } from '@/ts/base';

interface IProps {
  current: IView;
  notityEmitter: Emitter;
}

const ReportRender: React.FC<IProps> = ({ current, notityEmitter }: IProps) => {
  const [formOptions, setFormOptions] = useState<XFormOptions[]>(
    current.metadata.options?.formOptions ?? [],
  );
  const [proOptions, setProOptions] = useState<any[]>([]);
  const [loaded, setLoaded] = useState<boolean>(false);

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

  const getFormOptions = async (formOptions: schema.XFormOptions[]) => {
    const newOptions = await Promise.all(
      formOptions.map(async (item) => {
        let metaForm = new Form(item.metadata, current.directory);
        const data = await metaForm.load();
        return {
          ...item,
          data: data,
        };
      }),
    );
    return newOptions;
  };

  useEffect(() => {
    (async () => {
      const result = await getFormOptions(formOptions);
      setProOptions(result);
      setLoaded(true);
    })();
  }, [formOptions]);

  if (!loaded) {
    return (
      <Spin tip="配置信息加载中...">
        <div style={{ width: '100%', height: '100%' }} />
      </Spin>
    );
  }

  return (
    <>
      {formOptions.length > 0 ? (
        <div>
          <Tabs
            type={'card'}
            tabPosition={'bottom'}
            items={proOptions.map((item, _index) => {
              return {
                label: item.name,
                key: item.id,
                children: (
                  <ReportViewer
                    current={current}
                    form={item.data}
                    readonly={true}
                    height={'calc(85vh - 20px)'}
                    allowEdit={false}
                  />
                ),
              };
            })}
          />
        </div>
      ) : (
        <Empty>暂未获取到配置信息</Empty>
      )}
    </>
  );
};

export default ReportRender;
