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
    // todo 分发类型在分发时选择，这里不需要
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
    // todo 报表树已在任务模板中关联，这里不需要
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
        // todo src/ts/core/thing/standard/assignTaskModel.ts该接口有创建任务的方法
        // todo 根据任务模板中的报表树生成任务树，src/ts/core/thing/standard/reporttree/ReportTree.tscreateAssignTree
        props.finished();
      }}
    />
  );
};

export default ReportTaskForm;
