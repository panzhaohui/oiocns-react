import React, { useEffect, useState } from 'react';
import { Modal, List, Spin, Tag, message } from 'antd';
import orgCtrl from '@/ts/controller';
import { IAssignTask } from '@/ts/core/work/assign';
import moment from 'moment';

interface TaskSelectDialogProps {
  onOk: (task: IAssignTask) => void;
  onCancel: () => void;
}
const taskStatusMap: Record<string, { text: string; color: string }> = {
  empty: { text: '未接收', color: 'default' },
  received: { text: '已接收', color: 'processing' },
  assigned: { text: '已分发', color: 'warning' },
  submitted: { text: '已上报', color: 'geek-blue' },
  rejected: { text: '已退回', color: 'error' },
  finished: { text: '已完结', color: 'success' },
};

const TaskSelectDialog: React.FC<TaskSelectDialogProps> = ({ onOk, onCancel }) => {
  const [tasks, setTasks] = useState<IAssignTask[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedTask, setSelectedTask] = useState<IAssignTask>();

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const companys = orgCtrl.user.companys;
      let allTasks: IAssignTask[] = [];
      for (const company of companys) {
        const paddingTasks = await company.loadPaddingTasks(true);
        allTasks = allTasks.concat(paddingTasks);
        console.log('allTasks', allTasks);
      }
      setTasks(allTasks);
    } catch (error) {
      message.error('加载任务失败');
    }
    setLoading(false);
  };

  return (
    <Modal
      visible
      title="选择任务"
      width={600}
      onOk={() => selectedTask && onOk(selectedTask)}
      onCancel={onCancel}>
      {loading ? (
        <Spin spinning />
      ) : (
        <List
          bordered
          dataSource={tasks}
          renderItem={(task) => (
            <List.Item
              style={{
                cursor: 'pointer',
                backgroundColor: selectedTask?.id === task.id ? '#e6f7ff' : '',
              }}
              onClick={() => setSelectedTask(task)}>
              <List.Item.Meta
                title={task.name}
                description={
                  <>
                    <Tag color="blue">{task.metadata.name}</Tag>
                    <Tag color="blue">{task.metadata.nodeTypeName}</Tag>
                    <Tag color="blue">{task.metadata.periodType}</Tag>
                    <Tag
                      color={taskStatusMap[task.metadata.taskStatus]?.color || 'default'}>
                      {taskStatusMap[task.metadata.taskStatus]?.text ||
                        task.metadata.taskStatus}
                    </Tag>
                    <Tag color="blue">
                      {moment(task.metadata.createTime).format('YYYY-MM-DD')}
                    </Tag>
                  </>
                }
              />
            </List.Item>
          )}
        />
      )}
    </Modal>
  );
};

export default TaskSelectDialog;
