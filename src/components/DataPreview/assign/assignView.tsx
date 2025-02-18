// todo 任务查看、提交组件，通过参数确认展示数据和按钮
import React from 'react';
// import DefaultWayStart from '@/executor/tools/task/start/report';
import DefaultWayStart from '@/executor/tools/task/start/default';
import { IAssignTask } from '@/ts/core/work/assign';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { FormEditData, InstanceDataModel } from '@/ts/base/model';
import { AssignTaskContext } from '@/components/DataPreview/assign/index';

interface AssignViewType {
  assignTask: IAssignTask;
}
const AssignView: React.FC<AssignViewType> = ({ assignTask }) => {
  console.log('打印assignView', assignTask);
  const [loaded, apply] = useAsyncLoad(async () => {
    const work = await assignTask.loadWork(true);
    if (!work) {
      return;
    }
    const node = await work.loadNode();
    if (!node) {
      return;
    }
    let data: Dictionary<FormEditData[]> = {};
    let instance: InstanceDataModel = {
      data,
      fields: {},
      primary: {},
      node: node,
      rules: [],
      assignTask: assignTask.metadata,
    };
    console.log('ddd', assignTask.work);

    return work.createApply(undefined, instance, '0', false);
  });
  if (!loaded) return <>加载中...</>;
  if (!apply) return <>办事加载异常</>;
  return (
    <>
      <AssignTaskContext.Provider value={assignTask}>
        <DefaultWayStart
          key={assignTask.key}
          curTreeNode={undefined}
          apply={apply}
          work={assignTask.work!}
          content={assignTask.period}
          onStagging={async (instanceId) => {
            //TODO: 保存草稿
            // await reception.draft(instanceId);
            // setKey(generateUuid());
          }}
          finished={(success, instanceId) => {
            //TODO: 提交数据
            // if (success && instanceId) {
            //   onFinished(success, instanceId);
            // }
          }}>
          <div>
            <div>{assignTask.period}</div>
          </div>
        </DefaultWayStart>
      </AssignTaskContext.Provider>
    </>
  );
};

export default AssignView;
