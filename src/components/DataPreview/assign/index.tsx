import { AssignTask, IAssignTask } from '@/ts/core/work/assign';
import React, { createContext, useState } from 'react';
import { message } from 'antd';

export interface IProps {
  assignTask: IAssignTask;
}
export const AssignTaskContext = createContext(null as IAssignTask | null);

const Assign: React.FC<IProps> = (props) => {
  console.log(props, 'props===>');
  const [tree, setTree] = useState<AssignTask[]>([]);

  async function loadTree() {
    const assignTree = await props.assignTask.loadAssignTree();
    if (!assignTree) {
      message.error('找不到当前任务树');
    }
    const loadNodes = await assignTree?.loadNodes();
    // todo 构建树
    setTree(loadNodes);
  }
  // todo 主界面，左侧任务树，右边任务内容，兼容task文件夹下功能，根据不同场景、状态展示不同内容
  return <></>;
};

export default Assign;
