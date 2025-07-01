import React, { useRef } from 'react';
import { ProFormColumnsType, ProFormInstance } from '@ant-design/pro-components';
import SchemaForm from '@/components/SchemaForm';
import { IAbstractSpace } from '@/ts/core';
import { EntityColumns } from './entityColumns';
import { schema } from '@/ts/base';
import { generateCodeByInitials } from '@/utils/tools';
import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';

interface Iprops {
  formType: string;
  current: IAbstractSpace | IWareHousing;
  finished: () => void;
}
/*
  编辑
*/
const WareHousingForm = (props: Iprops) => {
  let title = '';
  let abstractSpace: IAbstractSpace;
  let wareHousing: IWareHousing | undefined;
  const readonly = props.formType === 'remarkWareHousing';
  let initialValue: any = props.current.metadata;
  const formRef = useRef<ProFormInstance>();
  switch (props.formType) {
    case 'newWareHousing':
      title = '新建仓储空间';
      abstractSpace = props.current as IAbstractSpace;
      initialValue = {};
      break;
    case 'updateWareHousing':
      wareHousing = props.current as IWareHousing;
      abstractSpace = wareHousing.abstractSpace;
      title = '更新' + wareHousing.typeName;
      break;
    case 'remarkWareHousing':
      wareHousing = props.current as IWareHousing;
      abstractSpace = wareHousing.abstractSpace;
      title = '查看' + wareHousing.typeName;
      break;
    default:
      return <></>;
  }
  const columns: ProFormColumnsType<schema.XWareHousingSpace>[] = [
    {
      title: '名称',
      dataIndex: 'name',
      readonly: readonly,
      formItemProps: {
        rules: [{ required: true, message: '名称为必填项' }],
      },
    },
    {
      title: '代码',
      dataIndex: 'code',
      readonly: readonly,
      formItemProps: {
        rules: [{ required: true, message: '代码为必填项' }],
      },
    },
    {
      title: '长(m)',
      dataIndex: 'length',
      readonly: readonly,
      valueType: 'digit',
      fieldProps: {
        min: 0,
      },
      formItemProps: {
        rules: [{ required: true, message: '长(m)为必填项' }],
      },
    },
    {
      title: '宽(m)',
      dataIndex: 'width',
      readonly: readonly,
      valueType: 'digit',
      fieldProps: {
        min: 0,
      },
      formItemProps: {
        rules: [{ required: true, message: '宽(m)为必填项' }],
      },
    },
    {
      title: '地址',
      dataIndex: 'address',
      readonly: readonly,
      colProps: { span: 24 },
      formItemProps: {
        rules: [{ required: true, message: '地址信息为必填项' }],
      },
    },
  ];
  if (readonly) {
    columns.push(...EntityColumns(props.current.metadata));
  }
  columns.push({
    title: '备注信息',
    dataIndex: 'remark',
    valueType: 'textarea',
    colProps: { span: 24 },
    readonly: readonly,
    formItemProps: {
      rules: [{ required: true, message: '备注信息为必填项' }],
    },
  });
  return (
    <SchemaForm<schema.XWareHousingSpace>
      formRef={formRef}
      open
      title={title}
      width={640}
      columns={columns}
      initialValues={initialValue}
      rowProps={{
        gutter: [24, 0],
      }}
      layoutType="ModalForm"
      onOpenChange={(open: boolean) => {
        if (!open) {
          props.finished();
        }
      }}
      onValuesChange={async (values: any) => {
        if (Object.keys(values)[0] === 'name') {
          formRef.current?.setFieldValue('code', generateCodeByInitials(values['name']));
        }
      }}
      onFinish={async (values) => {
        switch (props.formType) {
          case 'updateWareHousing':
            await wareHousing!.update(values);
            break;
          case 'newWareHousing':
            await abstractSpace.standard.createWareHousing(values);
            break;
        }
        props.finished();
      }}></SchemaForm>
  );
};

export default WareHousingForm;
