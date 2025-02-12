// todo 任务查看、提交组件，通过参数确认展示数据和按钮
import React from 'react';
import { Button } from 'antd';
import DefaultWayStart from '@/executor/tools/task/start/report';
import { IAssignTask } from '@/ts/core/work/assign';
import useAsyncLoad from '@/hooks/useAsyncLoad';

interface AssignViewType {
  assignTask: IAssignTask;
}
const AssignView: React.FC<AssignViewType> = ({ assignTask }) => {
  console.log('打印assignView');
  const [loaded, apply] = useAsyncLoad(async () => {
    await assignTask.loadWork();

    console.log('ddd',assignTask.work);

    return assignTask.work!.createApply(undefined, undefined);
  });
  if (!apply) return <>加载中</>;
  return (
    <>
      <DefaultWayStart
        key={'123'}
        curTreeNode={undefined}
        apply={apply}
        work={assignTask.work!}
        content={assignTask.period + '-' + assignTask.currentTree?.name}
        onStagging={async (instanceId) => {
          // await reception.draft(instanceId);
          // setKey(generateUuid());
        }}
        finished={(success, instanceId) => {
          // if (success && instanceId) {
          //   onFinished(success, instanceId);
          // }
        }}>
        <div>
          {/* <div>{assignTask.period}</div>
          <Tag color="processing">{metadata.periodType}</Tag>
          <Tag color="orange">{metadata.content.type}</Tag>
          {children ? children : <></>} */}
        </div>
      </DefaultWayStart>
    </>
  );
};

export default AssignView;
