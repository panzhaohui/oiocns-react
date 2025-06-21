import useAsyncLoad from '@/hooks/useAsyncLoad';
import { AssignTaskContext } from '.';
import { Empty } from 'antd';
import React from 'react';
import WorkForm from '@/executor/tools/workForm';
import { IAssignTask } from '@/ts/core/work/assign';
import LoadingView from '@/components/Common/Loading';
import orgCtrl from '@/ts/controller';

export interface IProps {
  assignTask: IAssignTask;
}

export function AssignView({ assignTask }: IProps) {
  const [loaded, combine] = useAsyncLoad(async () => {
    let detail = await assignTask.loadInstanceDetail();
    if (!detail) {
      return;
    }
    return {
      instance: detail,
      data: assignTask.instanceData,
      belong:
        orgCtrl.user.companys.find((a) => a.id == assignTask.metadata.belongId) ||
        orgCtrl.user,
    };
  });

  if (!loaded) {
    return (
      <div className="loading-page">
        <LoadingView text="信息加载中..." />
      </div>
    );
  }
  if (!combine) {
    return (
      <div style={{ width: '100%', height: '100%' }}>
        <Empty description="找不到关联办事" />
      </div>
    );
  }

  return (
    <AssignTaskContext.Provider value={assignTask}>
      <WorkForm
        allowEdit={false}
        belong={combine.belong}
        nodeId={combine.data!.node.id}
        data={combine.data!}
      />
    </AssignTaskContext.Provider>
  );
}
