import React, { useEffect, useState } from 'react';
import { ICompany, IFile } from '@/ts/core';
import { useEffectOnce } from 'react-use';
import orgCtrl from '@/ts/controller';
import { Collapse, Empty, message, Spin, Button, Space } from 'antd';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import ListMode from '@/components/Directory/views/listMode';
import './index.less';
import { IAssignTask } from '@/ts/core/work/assign';
import { operatesToMenus } from '@/executor/fileOperate';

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
  const [taskType, setTaskType] = useState<'month' | 'year' | 'all'>('month');
  const [allTasks, setAllTasks] = useState<IAssignTask[]>([]);

  useEffectOnce(() => {
    loadCompanys();
  });

  async function loadCompanys() {
    const companys = orgCtrl.user.companys;
    // 新增加的过滤逻辑
    const filteredCompanys = companys.filter(
      (company) => company.metadata.id === props.targetMetadataId,
    );

    if (filteredCompanys.length > 0) {
      setSpaces(filteredCompanys);
      setActiveKey(filteredCompanys[0].id); // 自动选中第一条（如果需要）
      refreshTasks(true); // 自动加载任务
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
      const loadedTasks = await company.loadAssignTasks(true); // 获取全部任务
      setAllTasks(loadedTasks);
      setTasks(loadedTasks);
    }
  }

  async function refreshTasks(reload = false, overrideType?: 'month' | 'year') {
    setLoading(true);
    setTasks([]);
    setSelectedTask(undefined);
    const company = spaces.find((s) => s.id === activeKey);
    if (company) {
      const loadedTasks = await loadTasks(company, overrideType || taskType, reload);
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

  return (
    <div className="task-viewer" style={{ height: props.height || '100%' }}>
      <div className="task-tags" style={{ display: 'flex', alignItems: 'center' }}>
        <Space>
          <Button
            type={taskType === 'all' ? 'primary' : 'default'}
            onClick={handleAllTasks}>
            全部任务
          </Button>
          <Button
            type={taskType === 'month' ? 'primary' : 'default'}
            onClick={() => handleChangeTaskType('month')}>
            资产月报
          </Button>
          <Button
            type={taskType === 'year' ? 'primary' : 'default'}
            onClick={() => handleChangeTaskType('year')}>
            资产年报
          </Button>
        </Space>
        <div style={{ flex: 1 }} />
        <Button loading={loading} onClick={() => refreshTasks(true)}>
          重载任务
        </Button>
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
