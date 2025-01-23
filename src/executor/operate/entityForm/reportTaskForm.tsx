import SchemaForm from '@/components/SchemaForm';
import { schema } from '@/ts/base';
import { ProFormColumnsType } from '@ant-design/pro-components';
import React, { useRef } from 'react';
import { ProFormInstance } from '@ant-design/pro-form';
import { EntityInput as _EntityInput } from '@/components/Common/EntityInput';
import OrgCtrl from '@/ts/controller';
interface Iprops {
  formType: string;
  current: any;
  finished: () => void;
}
const EntityInput: any = _EntityInput;
/*
  编辑
*/
const ReportTaskForm = (props: Iprops) => {
  let title = '新建任务';
  let initialValue: any = {};
  const formRef = useRef<ProFormInstance>();
  const columns: ProFormColumnsType<schema.XStandard>[] = [
    {
      title: '分发类型',
      dataIndex: 'assignType',
      valueType: 'select',
      initialValue: 'all',
      fieldProps: {
        options: [
          {
            value: 'all',
            label: '全部分发',
          },
          {
            value: 'step',
            label: '逐级分发',
          },
        ],
      },
      formItemProps: {
        rules: [{ required: true, message: '文档类型为必填项' }],
      },
    },
    {
      title: '数据时期',
      dataIndex: 'period',
      valueType: 'date',
      readonly: false,
      formItemProps: {
        rules: [{ required: true, message: '数据时期为必填项' }],
      },
    },
    {
      title: '任务模板',
      dataIndex: 'assignTaskModel',
      readonly: false,
      colProps: { span: 24 },
      formItemProps: {
        rules: [{ required: true, message: '任务模板为必填项' }],
      },
      renderFormItem: () => {
        return (
          <EntityInput
            readonly={false}
            typeName="任务模板"
            directory={OrgCtrl.user.directory}
            rootKey={'disk'}
            onValueChange={(file: any) => {
              if (file) {
                // setDirectory(file);
                console.log('file', file);
              }
            }}
          />
        );
      },
    },

    {
      title: '报表树',
      dataIndex: 'treeId',
      readonly: false,
      colProps: { span: 24 },
      formItemProps: {
        rules: [{ required: true, message: '报表树为必填项' }],
      },
      renderFormItem: () => {
        return (
          <EntityInput
            readonly={false}
            typeName="报表树"
            directory={OrgCtrl.user.directory}
            rootKey={'disk'}
            onValueChange={(file: any) => {
              if (file) {
                // setDirectory(file);
                console.log('file', file);
              }
            }}
          />
        );
      },
    },
  ];
  return (
    <SchemaForm<schema.XStandard>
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
      onFinish={async (values) => {
        const file = new Blob(['\n'], { type: 'text/markdown' });
        await props.current.createFile(values.name + '.md', file);
        props.finished();
      }}
    />
  );
};

export default ReportTaskForm;
