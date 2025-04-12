import { getItemNums } from '@/components/DataStandard/WorkForm/Utils';
import FormItem from '@/components/DataStandard/WorkForm/Viewer/formItem';
import { OrderSyncProperties } from '@/config/column';
import OrderView from '@/executor/open/form/detail/OrderView';
import useStorage from '@/hooks/useStorage';
import { model, schema } from '@/ts/base';
import { IBelong } from '@/ts/core';
import { Divider, Space } from 'antd';
import Toolbar, { Item } from 'devextreme-react/toolbar';
import React, { useEffect, useState } from 'react';

interface IProps {
  height?: string;
  current: schema.XOrder;
}
// 订单视图
const OrderViewer: React.FC<IProps> = (props) => {
  const [fields, setFields] = useState<any[]>([]);
  const [colNum, setColNum] = useStorage('workFormColNum', '一列');

  useEffect(() => {
    const fields = OrderSyncProperties().filter((item: any) => {
      item['options'] = {
        ...(item['options'] || {}),
        readOnly: true,
      };
      return item.code !== 'itemList';
    });
    setFields(fields);
  }, []);

  return (
    <div style={{ padding: 10 }}>
      <Space size={20} direction="vertical" style={{ width: '100%' }}>
        <Toolbar style={{ marginBottom: '10px' }}>
          <Item
            location="after"
            locateInMenu="never"
            widget="dxSelectBox"
            options={{
              text: '项排列',
              value: colNum,
              items: getItemNums(),
              onItemClick: (e: { itemData: string }) => {
                setColNum(e.itemData);
              },
            }}
          />
        </Toolbar>
        <div style={{ display: 'flex', width: '100%', flexWrap: 'wrap', gap: 10 }}>
          <FormItem
            key={'name'}
            data={props.current}
            numStr={colNum}
            rules={[]}
            readOnly={false}
            field={
              {
                id: 'name',
                name: '名称',
                code: 'name',
                valueType: '描述型',
                remark: '数据的名称。',
                options: { hideField: true },
              } as model.FieldModel
            }
            belong={null as unknown as IBelong}
          />
          {fields.map((field) => {
            if (!('id' in field)) {
              return (
                <div key={field.name}>
                  <Divider type="vertical" />
                  <span>{field.name}</span>
                </div>
              );
            } else {
              return (
                <FormItem
                  key={field.id}
                  data={props.current}
                  numStr={colNum}
                  rules={[]}
                  field={field as model.FieldModel}
                  belong={null as unknown as IBelong}
                />
              );
            }
          })}
        </div>

        <OrderView thingData={props.current} />
      </Space>
    </div>
  );
};

export default OrderViewer;
