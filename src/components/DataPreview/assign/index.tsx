import { AssignTask, IAssignTask } from '@/ts/core/work/assign';
import React, { createContext, useMemo, useState } from 'react';
import { Button, message } from 'antd';
import cls from './index.module.less';
import { useEffectOnce } from 'react-use';
import AssignTree from './assignTree';

export interface IProps {
  assignTask: IAssignTask;
}
export const AssignTaskContext = createContext(null as IAssignTask | null);

const Assign: React.FC<IProps> = (props) => {
  console.log(props, 'props===>');
  const [tree, setTree] = useState<AssignTask[]>([]);
  const [expand, setExpand] = useState<boolean>(true);

  async function loadTree() {
    const assignTree = await props.assignTask.loadAssignTree();
    console.log(assignTree, 'assignTree===>');
    if (!assignTree) {
      message.error('找不到当前任务树');
    }
    const loadNodes = await assignTree?.loadNodes();
    // todo 构建树
    // setTree(loadNodes);
  }

  const showTree = useMemo(() => {
    if (tree.length == 0) {
      return false;
    }
    // return tree[0].children.length > 0;
  }, [tree]);

  useEffectOnce(() => {
    loadTree();
  });

  // todo 主界面，左侧任务树，右边任务内容，兼容task文件夹下功能，根据不同场景、状态展示不同内容
  return (
    <div className={cls['assign']}>
      <div className={cls['content']}>
        {showTree ? (
          <div className={[cls['left-content'], !expand ? 'is-collapsed' : ''].join(' ')}>
            <Button
              type="primary"
              shape="round"
              className={cls['expand-btn']}
              onClick={() => {
                setExpand(!expand);
              }}>
              {expand ? '收起' : '展开'}
            </Button>
            <AssignTree
              width={300}
              tree={tree as any}
              currentNode={treeNode}
              onNodeSelect={handleNodeSelect}
              readOnly={true}
              summary={treeSummary}
            />
          </div>
        ) : (
          <></>
        )}
        <div className={cls['assign-wrap']}>{/* toDo 内容展示 */}</div>
      </div>
    </div>
  );
};

export default Assign;
