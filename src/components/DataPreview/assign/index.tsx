import { AssignTask, IAssignTask } from '@/ts/core/work/assign';
import React, { createContext, useMemo, useState } from 'react';
import { Button, Empty, message, Result } from 'antd';
import cls from './index.module.less';
import { useEffectOnce } from 'react-use';
import { AssignTree } from './assignTree';
import { XAssignTask } from '@/ts/base/schema';
import { IAssignTaskTree } from '@/ts/core/work/assignTree';
import { getEmptySummary } from '@/ts/core/work/assign/assignTask/status';
import { MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons';
import { NodeType } from '@/ts/base/enum';
import { AssignDataView } from '@/components/DataPreview/assign/assignDataView';
import AssignStart from '@/components/DataPreview/assign/assignStart';
import { AssignView } from '@/components/DataPreview/assign/assignView';
import orgCtrl from '@/ts/controller';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';

export interface IProps {
  assignTask: IAssignTask;
}
export const AssignTaskContext = createContext(null as IAssignTask | null);

const Assign: React.FC<IProps> = (props) => {
  const [tree, setTree] = useState<XAssignTask[]>([]);
  const [expand, setExpand] = useState<boolean>(true);
  const [treeNodes, setTreeNodes] = useState<XAssignTask[]>([]);
  const [assignTree, setAssignTree] = useState<IAssignTaskTree | undefined>(undefined);
  const [currentTask, setCurrentTask] = useState<IAssignTask | undefined>(
    props.assignTask,
  );
  function buildTree(data: XAssignTask[]) {
    const map: any = {};
    if (!data.find((value) => value.id === props.assignTask.id)) {
      data.push(props.assignTask.metadata);
    }
    data.forEach((item) => {
      map[item.id] = { ...item, children: [] };
    });

    const tree: XAssignTask[] = [];
    data.forEach((item) => {
      if (item.parentId && map[item.parentId]) {
        const parent = map[item.parentId];
        if (parent) {
          parent.children.push(map[item.id]);
        }
      } else {
        tree.push(map[item.id]);
      }
    });
    return tree;
  }

  async function loadTree() {
    const assignTree = await props.assignTask.loadTree();
    setAssignTree(assignTree);
    if (!assignTree) {
      message.error('找不到当前任务树');
    }
    const loadNodes: XAssignTask[] | undefined = await assignTree?.loadSubNodes(
      props.assignTask.id,
    );
    const builtTree = buildTree(loadNodes ?? []);
    setTreeNodes(loadNodes ?? []);
    setTree(builtTree);
  }

  const showTree = useMemo(() => {
    if (tree.length == 0) {
      return false;
    }
    return tree[0].children!.length > 0;
  }, [tree]);

  const treeSummary = useMemo(() => {
    let summary = getEmptySummary();
    treeNodes.forEach((node) => {
      if (node.taskStatus) {
        switch (node.taskStatus) {
          case 'received':
            summary.received++;
            break;
          case 'submitted':
            summary.submitted++;
            break;
          case 'finished':
            summary.finished++;
            break;
          case 'rejected':
            summary.rejected++;
            break;
          case 'changed':
            summary.changed++;
            break;
          default:
            summary.empty++;
            break;
        }
      } else {
        summary.empty++;
      }
      summary.total++;
    });
    return summary;
  }, [treeNodes]);

  useEffectOnce(() => {
    if (props.assignTask.metadata.nodeType === NodeType.Summary) {
      loadTree();
    }
  });
  async function handleNodeSelect(_node: XAssignTask) {
    setCurrentTask(undefined);
    const NewAssignTask = new AssignTask(
      _node,
      assignTree ? assignTree.directory.target : props.assignTask.target,
    );
    setCurrentTask(NewAssignTask);
  }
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
              {expand ? <MenuFoldOutlined color="#154AD8" /> : <MenuUnfoldOutlined />}
            </Button>
            <AssignTree
              assignTask={props.assignTask}
              assignTree={assignTree}
              width={300}
              tree={treeNodes}
              onNodeSelect={handleNodeSelect}
              readOnly={true}
              summary={treeSummary}
            />
          </div>
        ) : (
          <></>
        )}
        <div className={cls['assign-wrap']}>
          {currentTask ? (
            currentTask.metadata.isReject ? (
              <AssignStart
                assignTask={currentTask || props.assignTask}
                finished={() => {
                  handleNodeSelect(currentTask?.metadata || props.assignTask.metadata);
                }}
              />
            ) : currentTask.metadata.instanceId ? (
              <AssignView assignTask={currentTask || props.assignTask} />
            ) : currentTask.metadata.isAutoFill ? (
              <AssignDataView assignTask={currentTask || props.assignTask} />
            ) : currentTask.metadata.receiveUserId != orgCtrl.user.id ? (
              <Empty>
                当前任务正在等待
                <EntityIcon entityId={currentTask.metadata.receiveUserId} showName />
                办理
              </Empty>
            ) : (
              <AssignStart
                assignTask={currentTask || props.assignTask}
                finished={() => {
                  handleNodeSelect(currentTask?.metadata || props.assignTask.metadata);
                }}
              />
            )
          ) : (
            <Empty></Empty>
          )}
        </div>
      </div>
    </div>
  );
};

export default Assign;

export const EmptyAssign = (props: IProps) => {
  const [loading, setLoading] = useState(false);

  return (
    <div className={cls['assign']}>
      <div className={cls['content']}>
        <div className={cls['empty-assign']}>
          <Result status="info" title="任务未接收">
            <Button
              type="primary"
              loading={loading}
              onClick={async () => {
                try {
                  setLoading(true);
                  const ret = await props.assignTask.receiveAssignTask();
                  if (!ret) {
                    return;
                  }
                  message.success('接收任务成功');
                } finally {
                  setLoading(false);
                }
              }}>
              接收任务
            </Button>
          </Result>
        </div>
      </div>
    </div>
  );
};
