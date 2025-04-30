import React, { useEffect, useState } from 'react';
import { ICompany, IFile } from '@/ts/core';
import { useEffectOnce } from 'react-use';
import orgCtrl from '@/ts/controller';
import { Collapse, Empty, message, Spin, Button, Space, DatePicker, Badge } from 'antd';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import ListMode from '@/components/Directory/views/listMode';
import './index.less';
import { IAssignTask } from '@/ts/core/work/assign';
import { operatesToMenus } from '@/executor/fileOperate';
import { Moment } from 'moment';

const Panel = Collapse.Panel;

interface IProps {
  height?: string;
  openTask: (task: IAssignTask) => void;
  targetMetadataId: string;
}

export default function TaskViewer(props: IProps) {
  const [spaces, setSpaces] = useState<ICompany[]>([]);
  const [activeKey, setActiveKey] = useState('');
  const [tasks, setTasks] = useState<IAssignTask[]>([]);
  const [selectedTask, setSelectedTask] = useState<IAssignTask>();
  const [loading, setLoading] = useState(false);
  const [taskType, setTaskType] = useState<'month' | 'year' | 'all'>('all');
  const [receivedTaskCountAll, setReceivedTaskCountAll] = useState<number>(0);
  const [receivedTaskCountMonth, setReceivedTaskCountMonth] = useState<number>(0);
  const [receivedTaskCountYear, setReceivedTaskCountYear] = useState<number>(0);
  const [taskStatusFilter, setTaskStatusFilter] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<Moment | null>(null);

  useEffectOnce(() => {
    loadCompanys();
  });

  useEffect(() => {
    refreshTasks(true);
  }, [taskStatusFilter, taskType, selectedDate]);

  async function loadCompanys() {
    const companys = orgCtrl.user.companys;
    const filteredCompanys = companys.filter(
      (company) => company.metadata.id === props.targetMetadataId,
    );

    if (filteredCompanys.length > 0) {
      setSpaces(filteredCompanys);
      setActiveKey(filteredCompanys[0].id);
      refreshTasks(true);
    } else {
      setSpaces([]);
      message.warning('未找到匹配的单位数据！');
    }
  }

  async function loadTasks(company: ICompany, type: 'month' | 'year', reload = false) {
    const tasks =
      type === 'month'
        ? await company.loadPaddingTasks(reload)
        : await company.loadPaddingYearTasks(reload);
    return tasks.sort((a, b) => {
      return new Date(b.metadata.updateTime).getTime() - new Date(a.metadata.updateTime).getTime();
    });
  }

  async function loadAllTasks() {
    const company = spaces.find((s) => s.id === activeKey);
    if (company) {
      const loadedTasks = await company.loadAssignTasks(true); // 加载所有任务
      setTasks(loadedTasks);
      setReceivedTaskCountAll(loadedTasks.filter(task => task.taskStatus === 'received').length);
    }
  }

  async function refreshTasks(reload = false, overrideType?: 'month' | 'year') {
    setLoading(true);
    setTasks([]);
    setSelectedTask(undefined);

    const company = spaces.find((s) => s.id === activeKey);
    if (company) {
      let loadedTasks: IAssignTask[] = [];

      if (taskType === 'all') {
        loadedTasks = await company.loadAssignTasks(reload); // 加载全部任务
        setReceivedTaskCountAll(loadedTasks.filter(task => task.taskStatus === 'received').length);
      } else if (taskType === 'month') {
        loadedTasks = await loadTasks(company, 'month', reload);
        setReceivedTaskCountMonth(loadedTasks.filter(task => task.taskStatus === 'received').length);
      } else if (taskType === 'year') {
        loadedTasks = await loadTasks(company, 'year', reload);
        setReceivedTaskCountYear(loadedTasks.filter(task => task.taskStatus === 'received').length);
      }

      // 根据任务状态进行筛选
      if (taskStatusFilter) {
        loadedTasks = loadedTasks.filter(task => task.taskStatus === taskStatusFilter);
      }

      if (selectedDate) {
        const formattedDate = selectedDate.format(taskType === 'month' ? 'YYYY-MM' : 'YYYY');
        loadedTasks = loadedTasks.filter(task => task.period === formattedDate);
      }

      setTasks(loadedTasks);
    }
    setLoading(false);
  }

  async function openTask(entity: IAssignTask) {
    setSelectedTask(entity);
    props.openTask(entity);
  }

  const contextMenu = (file?: IFile) => ({
    items: operatesToMenus(
      [
        {
          sort: 1,
          cmd: 'cancelReceive',
          label: '取消接收',
          iconType: 'restore',
        },
      ],
      file as IAssignTask,
    ),
    onClick: async ({ key }: { key: string }) => {
      if (key === 'cancelReceive' && file) {
        const ret = await (file as IAssignTask).cancelReceive();
        if (ret) {
          message.success('取消接收任务成功');
          refreshTasks();
        }
      }
    },
  });

  const handleChangeTaskType = async (type: 'month' | 'year') => {
    setTaskType(type);
    await refreshTasks(true, type);
  };

  const handleAllTasks = async () => {
    setTaskType('all');
    await loadAllTasks();
  };

  const handleTaskStatusFilter = (status: string) => {
    setTaskStatusFilter(status);
  };

  const handleDateChange = (date: Moment | null) => {
    setSelectedDate(date);
  };

  return (
    <div className="task-viewer" style={{ height: props.height || '100%' }}>
      <div className="task-tags" style={{ display: 'flex', alignItems: 'center' }}>
        <Space>
          <Button
            type={taskType === 'all' ? 'primary' : 'default'}
            onClick={handleAllTasks}>
            全部任务
            <Badge count={receivedTaskCountAll} style={{ marginLeft: 10 }} />
          </Button>
          <Button
            type={taskType === 'month' ? 'primary' : 'default'}
            onClick={() => handleChangeTaskType('month')}>
            资产月报
            <Badge count={receivedTaskCountMonth} style={{ marginLeft: 10 }} />
          </Button>
          <Button
            type={taskType === 'year' ? 'primary' : 'default'}
            onClick={() => handleChangeTaskType('year')}>
            资产年报
            <Badge count={receivedTaskCountYear} style={{ marginLeft: 10 }} />
          </Button>
        </Space>
        <div style={{ flex: 1 }} />
        <Button loading={loading} onClick={() => refreshTasks(true)}>
          重载任务
        </Button>
      </div>

      <div className="task-status-filter" style={{ marginTop: 10 }}>
        <Space>
          <Button
            size="small"
            type={taskStatusFilter === '' ? 'primary' : 'default'}
            onClick={() => handleTaskStatusFilter('')}>
            全部
          </Button>
          <Button
            size="small"
            type={taskStatusFilter === 'received' ? 'primary' : 'default'}
            onClick={() => handleTaskStatusFilter('received')}>
            已接收
          </Button>
          <Button
            size="small"
            type={taskStatusFilter === 'finished' ? 'primary' : 'default'}
            onClick={() => handleTaskStatusFilter('finished')}>
            已完结
          </Button>
          <Button
            size="small"
            type={taskStatusFilter === 'submitted' ? 'primary' : 'default'}
            onClick={() => handleTaskStatusFilter('submitted')}>
            已上报
          </Button>
          <Button
            size="small"
            type={taskStatusFilter === 'rejected' ? 'primary' : 'default'}
            onClick={() => handleTaskStatusFilter('rejected')}>
            已退回
          </Button>

          {taskType === 'month' && (
            <DatePicker.MonthPicker
              size="small"
              format="YYYY-MM"
              onChange={handleDateChange}
              style={{ width: 120 }}
            />
          )}
          {taskType === 'year' && (
            <DatePicker.YearPicker
              size="small"
              format="YYYY"
              onChange={handleDateChange}
              style={{ width: 120 }}
            />
          )}
        </Space>
      </div>

      <div className="directory-viewer group-collapse">
        {loading && <Spin spinning className="loading-spin" />}
        <Collapse
          accordion
          activeKey={activeKey}
          destroyInactivePanel
          onChange={(key) => {
            setActiveKey(key as string);
            setSelectedTask(undefined);
            setTasks([]);
            if (key) {
              refreshTasks();
            }
          }}>
          {spaces.map((g) => (
            <Panel header={<EntityIcon entity={g.metadata} showName />} key={g.id}>
              {activeKey === g.id &&
                (tasks.length > 0 ? (
                  <ListMode
                    selectFiles={[]}
                    focusFile={selectedTask}
                    isMenu
                    content={tasks}
                    directory={g.directory}
                    fileOpen={(f, dblclick) => {
                      if (!dblclick) openTask(f as IAssignTask);
                    }}
                    contextMenu={(f) => (f ? contextMenu(f as IAssignTask) : {})}
                  />
                ) : (
                  <Empty />
                ))}
            </Panel>
          ))}
        </Collapse>
      </div>
    </div>
  );
}
