import React, { useEffect, useState } from 'react';
import orgCtrl from '@/ts/controller';
import { Spin, Empty, Tag } from 'antd';
import { command } from '@/ts/base';
import { IAssignTask } from '@/ts/core/work/assign';
import moment from 'moment';
import { useParams } from 'react-router-dom';

const TaskDetail: React.FC = () => {
  const [task, setTask] = useState<IAssignTask>();
  const [loading, setLoading] = useState<boolean>(false);
  const { taskId } = useParams<{ taskId: string }>();

  useEffect(() => {
    loadTaskDetail(taskId);
  }, [taskId]);

  useEffect(() => {
    if (task) {
      // 自动打开任务填报界面
      command.emitter('executor', 'open', task);
    }
  }, [task]);

  const loadTaskDetail = async (taskId: string) => {
    setLoading(true);
    try {
      const companies = orgCtrl.user.companys;
      let foundTask: IAssignTask | undefined;
      for (const company of companies) {
        const tasks = await company.loadAssignTasks(true);
        foundTask = tasks.find((t) => t.id === taskId);
        if (foundTask) break;
      }
      if (foundTask) {
        setTask(foundTask);
        command.emitter('preview', 'work', foundTask);
      }
    } finally {
      setLoading(false);
    }
  };

  const statusMap = {
    empty: { text: '未接收', color: 'default' },
    received: { text: '已接收', color: 'processing' },
    assigned: { text: '已分发', color: 'warning' },
    submitted: { text: '已上报', color: 'geek-blue' },
    rejected: { text: '已退回', color: 'error' },
    finished: { text: '已完结', color: 'success' },
  };

  if (loading) {
    return <Spin spinning />;
  }

  if (!task) {
    return <Empty description="未找到相关任务" />;
  }

  const taskStatus = statusMap[task.taskStatus] || { text: '未知状态', color: 'default' };

  return (
    <div
      style={{
        padding: '20px',
        backgroundColor: '#fff',
        borderRadius: '8px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      }}>
      <h3 style={{ fontSize: '24px', fontWeight: '600', color: '#333' }}>{task.name}</h3>
      <p style={{ fontSize: '18px', marginBottom: '12px' }}>
        <strong>任务状态：</strong>
        <Tag
          color={taskStatus.color}
          style={{ fontSize: '14px', borderRadius: '12px', padding: '4px 12px' }}>
          {taskStatus.text}
        </Tag>
      </p>
      <p style={{ fontSize: '18px', marginBottom: '12px' }}>
        <strong>创建时间：</strong>
        <span style={{ color: '#888' }}>
          {moment(task.metadata.createTime).format('YYYY-MM-DD')}
        </span>
      </p>
      <button
        type="primary"
        size="large"
        style={{
          backgroundColor: 'aliceblue',
          borderColor: '#1890ff',
          fontSize: '16px',
          padding: '10px 20px',
          borderRadius: '4px',
        }}
        onClick={() => {
          command.emitter('executor', 'open', task);
        }}>
        填报任务
      </button>
    </div>
  );
};

export default TaskDetail;
