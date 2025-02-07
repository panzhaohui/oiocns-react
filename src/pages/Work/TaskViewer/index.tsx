import React, { useEffect, useState } from 'react';
import DirectoryViewer from '@/components/Directory/views';
import { IFile, IGroup } from '@/ts/core';
import { useEffectOnce } from 'react-use';
import orgCtrl from '@/ts/controller';
import { Collapse, Empty, MenuProps } from 'antd';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import {
  DistributionTask,
  IDistributionTask,
} from '@/ts/core/thing/standard/distributiontask';
import ListMode from '@/components/Directory/views/listMode';
import './index.less';
import _ from 'lodash';
import { IReception } from '@/ts/core/work/assign/reception';

const Panel = Collapse.Panel;

interface IProps {
  height?: string;
  openReception: (reception: IReception) => void;
}

export default function TaskViewer(props: IProps) {
  const [group, setGroup] = useState<IGroup>();
  const [groups, setGroups] = useState<IGroup[]>([]);
  const [activeKey, setActiveKey] = useState('');
  
  const [tasks, setTasks] = useState<IDistributionTask[]>([]);
  const [focusFile, setFocusFile] = useState<IDistributionTask>();
  
  const [receptions, setReceptions] = useState<IReception[]>([]);
  const [current, setCurrent] = useState<IReception>();

  useEffectOnce(() => {
    loadGroups();
  });

  async function loadGroups() {
    const companys = orgCtrl.user.companys;
    const res = await Promise.all(
      companys.map(async (company) => {
        const groups = await company.loadGroups();
        return groups;
      }),
    );
    setGroups(_.uniqBy(res.flat(), 'id'));
  }

  async function loadTasks(group: IGroup) {
    setTasks([]);
    const tasks = await group.directory.resource.distributionTaskColl.all();
    const files = tasks.map((t) => new DistributionTask(t, group.directory));
    console.warn(files);
    setTasks(files);
  }
  async function fileOpen(entity: IDistributionTask, dblclick: boolean) {
    if (dblclick) {
      return;
    } else {
      setFocusFile(entity);
      const receptions = await group!.loadPublicTasks(entity.id);
      console.warn(receptions);
      setReceptions(receptions);
    }
  }
  async function viewReception(entity: IReception, dblclick: boolean) {
    if (dblclick) {
      return;
    } else {
      setCurrent(entity);
      props.openReception(entity);
    }
  }
  function contextMenu(entity: IDistributionTask): MenuProps {
    return {
      items: [],
    };
  }

  return (
    <div className="task-viewer" style={{ height: props.height || '100%' }}>
      <div className="directory-viewer group-collapse">
        <Collapse
          accordion
          defaultActiveKey={activeKey}
          destroyInactivePanel
          onChange={(key) => {
            setActiveKey(key as string);
            if (key) {
              const group = groups.find((g) => g.id == key);
              if (group) {
                setGroup(group);
                loadTasks(group);
              } else {
                debugger;
                console.warn(`不应该发生的情况：找不到组织群 ${key}`);
              }
            } else {
              setGroup(undefined);
              setTasks([]);
            }
          }}>
          {groups.map((g) => {
            return (
              <Panel
                header={<EntityIcon entity={g.metadata} showName />}
                key={g.id}>
                {group?.id == g.id &&
                  (tasks.length > 0 ? (
                    <ListMode
                      selectFiles={[]}
                      focusFile={focusFile}
                      isMenu
                      content={tasks}
                      directory={g.directory}
                      fileOpen={(f, d) => fileOpen(f as IDistributionTask, d)}
                      contextMenu={(f) => contextMenu(f as IDistributionTask)}
                    />
                  ) : (
                    <Empty />
                  ))}
              </Panel>
            );
          })}
        </Collapse>
      </div>
      <div className="directory-viewer">
        <DirectoryViewer
          isMenu
          extraTags={false}
          currentTag={'任务'}
          selectFiles={[]}
          focusFile={focusFile}
          content={receptions}
          tagChanged={(t) => {
          }}
          initTags={['任务']}
          fileOpen={(entity, dblclick) => viewReception(entity as IReception, dblclick)}
          contextMenu={(entity) => contextMenu(entity as any)}
          rightBars={<></>}
          onScrollEnd={() => {}}
          onFilter={(filter) => {}}
          onFocusFile={(file) => {
            setCurrent(file as IReception);
          }}
          onViewChanged={(files) => {}}
        />
      </div>
    </div>
  );
}
