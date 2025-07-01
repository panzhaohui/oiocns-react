import React, { useRef } from 'react';
import { ProFormColumnsType, ProFormInstance } from '@ant-design/pro-components';
import SchemaForm from '@/components/SchemaForm';
import { schema } from '@/ts/base';
import { IGoodsShelvesSlot } from '@/ts/core/abstractSpace/standard/goodsShelvesSlot';

interface Iprops {
  slot: IGoodsShelvesSlot;
  onClose: () => void;
}
/*
  编辑
*/
const SlotEditModal = (props: Iprops) => {
  let title = '库位编辑';
  const formRef = useRef<ProFormInstance>();
  const columns: ProFormColumnsType<schema.XGoodsShelvesSlot>[] = [
    {
      title: '名称',
      dataIndex: 'name',
      formItemProps: {
        rules: [{ required: true, message: '名称为必填项' }],
      },
    },
    {
      title: '代码',
      dataIndex: 'code',
      formItemProps: {
        rules: [{ required: true, message: '代码为必填项' }],
      },
    },
    {
      title: '容量',
      dataIndex: 'capacity',
      valueType: 'digit',
      fieldProps: {
        min: 0,
      },
      formItemProps: {
        rules: [{ required: true, message: 'capacity为必填项' }],
      },
    },
  ];
  return (
    <SchemaForm<schema.XGoodsShelvesSlot>
      formRef={formRef}
      open
      title={title}
      width={640}
      columns={columns}
      initialValues={props.slot.metadata}
      rowProps={{
        gutter: [24, 0],
      }}
      onOpenChange={(open: boolean) => {
        if (!open) {
          props.onClose();
        }
      }}
      layoutType="ModalForm"
      onFinish={async (values) => {
        props.slot.update(values);
        props.onClose();
      }}></SchemaForm>
  );
};

export default SlotEditModal;
