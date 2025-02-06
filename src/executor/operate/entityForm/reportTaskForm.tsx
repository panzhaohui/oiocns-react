import SchemaForm from '@/components/SchemaForm';
import { schema } from '@/ts/base';
import { ProFormColumnsType } from '@ant-design/pro-components';
import React, { useRef, useState } from 'react';
import { ProFormInstance } from '@ant-design/pro-form';
import { EntityInput as _EntityInput } from '@/components/Common/EntityInput';
import OrgCtrl from '@/ts/controller';
import { AssignTaskModel } from '@/ts/core/thing/standard/assignTaskModel';
import { XAssignTask, XAssignTaskModel } from '@/ts/base/schema';
import { ReportTree } from '@/ts/core/thing/standard/reporttree/ReportTree';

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
  const [taskModel, setTaskModel] = useState<any>({});
  let title = '新建任务';
  let initialValue: any = {};
  const formRef = useRef<ProFormInstance>();
  const columns: ProFormColumnsType<schema.XStandard>[] = [
    // todo 根据任务模板中的任务周期显示数据时期的类型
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
                setTaskModel(file);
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
        const space = OrgCtrl.user.companys.find(
          (value) => value.id == taskModel.belongId,
        );
        if (!space) {
          throw new Error('未获取到模板对应组织!');
        }
        // const space = OrgCtrl.user.directory.target.space;
        const assignTaskModel = new AssignTaskModel(
          taskModel as XAssignTaskModel,
          space.directory,
        );
        // 根据任务模板查询报表树
        const xReportTree = await assignTaskModel.loadReportTree();
        if (!xReportTree) {
          throw new Error('未获取到任务模板绑定的报表树!');
        }
        const reportTree = new ReportTree(xReportTree, space.directory);
        // 报表树根节点信息 + 表单信息创建任务
        const nodes = await reportTree.loadNodeById([xReportTree.rootNodeId]);
        if (!nodes || nodes.length < 1) {
          throw new Error('未获取到任务模板绑定的报表树!');
        }
        const assignTask = {
          ...nodes[0],
          period: values.period,
        } as XAssignTask;
        const task = await assignTaskModel.create(assignTask);
        if (!task) {
          throw new Error('创建任务失败!');
        }
        // 根据任务生成任务树，任务树根节点为传入的任务
        await reportTree.createAssignTree(task, space.directory);
        props.finished();
      }}
    />
  );
};

export default ReportTaskForm;
