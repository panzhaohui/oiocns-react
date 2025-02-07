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

const Panel = Collapse.Panel;

interface IProps {
  height?: string;
}

export default function TaskViewer(props: IProps) {
  const [current, setCurrent] = useState<IGroup>();
  const [groups, setGroups] = useState<IGroup[]>([]);
  const [activeKey, setActiveKey] = useState('');

  const [tasks, setTasks] = useState<IDistributionTask[]>([]);
  const [focusFile, setFocusFile] = useState<IDistributionTask>();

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
  function fileOpen(entity: IDistributionTask, dblclick: boolean) {
    if (dblclick) {
      return;
    } else {
      setFocusFile(entity);
    }
  }
  function contextMenu(entity: IDistributionTask): MenuProps {
    return {
      items: [],
    };
  }

  return (
    <div className="task-viewer" style={{ height: props.height || '100%' }}>
      <div className="directory-viewer">
        <Collapse
          accordion
          defaultActiveKey={activeKey}
          destroyInactivePanel
          onChange={(key) => {
            setActiveKey(key as string);
            if (key) {
              const group = groups.find((g) => g.id == key);
              if (group) {
                setCurrent(group);
                loadTasks(group);
              } else {
                debugger;
                console.warn(`不应该发生的情况：找不到组织群 ${key}`);
              }
            } else {
              setCurrent(undefined);
              setTasks([]);
            }
          }}>
          {groups.map((group) => {
            return (
              <Panel
                header={<EntityIcon entity={group.metadata} showName />}
                key={group.id}>
                {current?.id == group.id &&
                  (tasks.length > 0 ? (
                    <ListMode
                      selectFiles={[]}
                      focusFile={focusFile}
                      isMenu
                      content={tasks}
                      directory={current.directory}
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
        {/* <DirectoryViewer
          isMenu
          extraTags={false}
          currentTag={'任务'}
          height={'100%'}
          selectFiles={[]}
          focusFile={focusFile}
          content={content}
          badgeCount={getBadgeCount}
          tagChanged={(t) => {
            setAutoApproval(false);
            loadContent(t);
          }}
          initTags={['任务', '未接收']}
          fileOpen={(entity, dblclick) => clickHanlder(entity as IWorkTask, dblclick)}
          contextMenu={(entity) => contextMenu(entity as IWorkTask)}
          rightBars={renderMore()}
          onScrollEnd={() => {}}
          onFilter={(filter) => {}}
          onFocusFile={(file) => {
            setFocusFile(file as IFile);
          }}
          onViewChanged={(files) => setViewContent(files as IFile[])}
        /> */}
      </div>
    </div>
  );
}
