import React, { useRef } from 'react';
import { ProFormColumnsType, ProFormInstance } from '@ant-design/pro-components';
import SchemaForm from '@/components/SchemaForm';
import { IAbstractSpace } from '@/ts/core';
import { EntityColumns } from './entityColumns';
import { schema } from '@/ts/base';
import { generateCodeByInitials } from '@/utils/tools';

interface Iprops {
  formType: string;
  current: IAbstractSpace;
  finished: () => void;
}
/*
  编辑
*/
const SpaceForm = (props: Iprops) => {
  let title = '';
  const readonly = props.formType === 'remarkSpace';
  let initialValue: any = props.current.metadata;
  const formRef = useRef<ProFormInstance>();
  switch (props.formType) {
    case 'newSpace':
      title = '新建空间';
      initialValue = { shareId: props.current.target.id };
      break;
    case 'updateSpace':
      title = '更新空间';
      break;
    case 'remarkSpace':
      title = '查看空间';
      break;
    default:
      return <></>;
  }
  const columns: ProFormColumnsType<schema.XAbstractSpace>[] = [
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
      title: '地址',
      dataIndex: 'address',
      colProps: { span: 24 },
      readonly: readonly,
      formItemProps: {
        rules: [{ required: true, message: '地址信息为必填项' }],
      },
    },
    {
      title: '制定组织',
      dataIndex: 'shareId',
      valueType: 'select',
      hideInForm: true,
      readonly: readonly,
      formItemProps: { rules: [{ required: true, message: '组织为必填项' }] },
      fieldProps: {
        options: [
          {
            value: props.current.target.id,
            label: props.current.target.name,
          },
        ],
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
    <SchemaForm<schema.XAbstractSpace>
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
          case 'updateSpace':
            await props.current.update(values);
            break;
          case 'newSpace':
            await props.current.create(values);
            break;
        }
        props.finished();
      }}></SchemaForm>
  );
};

export default SpaceForm;
