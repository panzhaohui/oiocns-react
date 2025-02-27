import React, { useEffect, useState } from 'react';
import { ICompany, IFile } from '@/ts/core';
import { useEffectOnce } from 'react-use';
import orgCtrl from '@/ts/controller';
import { Collapse, Empty, message, Spin, Tag } from 'antd';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import ListMode from '@/components/Directory/views/listMode';
import './index.less';
import { IAssignTask } from '@/ts/core/work/assign';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import { command } from '@/ts/base';
import { loadFileMenus, operatesToMenus } from '@/executor/fileOperate';
import { cleanMenus } from '@/utils/tools';

const Panel = Collapse.Panel;

interface IProps {
  height?: string;
  openTask: (task: IAssignTask) => void;
}

const tags = ['单位任务', '待接收任务'];

export default function TaskViewer(props: IProps) {
  const [space, setSpace] = useState<ICompany>();
  const [spaces, setSpaces] = useState<ICompany[]>([]);
  const [activeKey, setActiveKey] = useState('');

  const [tasks, setTasks] = useState<IAssignTask[]>([]);
  const [focusFile, setFocusFile] = useState<IAssignTask>();

  const [tag, setTag] = useState('单位任务');
  const [loading, setLoading] = useState(false);

  useEffectOnce(() => {
    loadCompanys();
  });

  useEffect(() => {
    if (space) {
      loadTasks(space);
    }
  }, [tag]);

  async function loadCompanys() {
    const companys = orgCtrl.user.companys;
    setSpaces(companys);
  }

  async function loadTasks(company: ICompany, reload = false) {
    setTasks([]);
    const tasks =
      tag == '单位任务'
        ? await company.loadAssignTasks(reload)
        : await company.loadPaddingTasks(reload);
    console.warn(tasks);
    setTasks(tasks);
  }
  async function fileOpen(entity: IAssignTask, dblclick: boolean) {
    if (dblclick) {
      return;
    } else {
      setFocusFile(entity);
      props.openTask(entity);
    }
  }

  async function receiveTask(entity: IAssignTask) {
    const ret = await entity.receiveAssignTask();
    if (!ret) {
      return;
    }
    message.success('接收任务成功');
    await loadTasks(space!);
  }

  const contextMenu = (file?: IFile) => {
    if (tag == '待接收任务') {
      return {
        items: operatesToMenus(
          [
            {
              sort: 1,
              cmd: 'receiveTask',
              label: '接收任务',
              iconType: 'restore',
            },
          ],
          file as IAssignTask,
        ),
        onClick: ({ key }: { key: string }) => {
          if (key === 'receiveTask') {
            receiveTask(file as IAssignTask);
          }
        },
      };
    }
    return {
      items: cleanMenus(loadFileMenus(file)) || [],
      onClick: ({ key }: { key: string }) => {
        command.emitter('executor', key, file);
      },
    };
  };

  return (
    <div className="task-viewer" style={{ height: props.height || '100%' }}>
      <div className="task-tags">
        {tags.map((t) => (
          <Tag className={tag == t ? 'is-active' : ''} key={t} onClick={() => setTag(t)}>
            {t}
          </Tag>
        ))}
        <div style={{ flex: 'auto' }}></div>
        <div className="chat-leftBar-search_more">
          <div className="chat-leftBar-search_more">
            <OrgIcons
              type="/operate/reload"
              size={22}
              notAvatar
              title="重载任务"
              onClick={async () => {
                try {
                  setLoading(true);
                  setActiveKey('');
                  await Promise.all(spaces.map((s) => loadTasks(s, true)));
                } finally {
                  setLoading(false);
                }
              }}
            />
          </div>
        </div>
        {tag == '单位任务' && (
          <div className="chat-leftBar-search_more">
            <div className="chat-leftBar-search_more">
              <OrgIcons
                type="/operate/newWork"
                size={22}
                notAvatar
                title="新建任务"
                onClick={() => command.emitter('executor', 'newReportTask', {})}
              />
            </div>
          </div>
        )}
      </div>
      <div className="directory-viewer group-collapse">
        {loading && <Spin spinning className="loading-spin" />}
        <Collapse
          accordion
          activeKey={activeKey}
          destroyInactivePanel
          onChange={(key) => {
            setActiveKey(key as string);
            if (key) {
              const unit = spaces.find((g) => g.id == key);
              if (unit) {
                setSpace(unit);
                loadTasks(unit);
              } else {
                console.warn(`不应该发生的情况：找不到组织群 ${key}`);
              }
            } else {
              setSpace(undefined);
              setTasks([]);
            }
          }}>
          {spaces.map((g) => {
            return (
              <Panel header={<EntityIcon entity={g.metadata} showName />} key={g.id}>
                {space?.id == g.id &&
                  (tasks.length > 0 ? (
                    <ListMode
                      selectFiles={[]}
                      focusFile={focusFile}
                      isMenu
                      content={tasks}
                      directory={g.directory}
                      fileOpen={(f, d) => fileOpen(f as IAssignTask, d)}
                      contextMenu={(f) => {
                        if (!f) {
                          return {};
                        } else {
                          return contextMenu(f as IAssignTask);
                        }
                      }}
                    />
                  ) : (
                    <Empty />
                  ))}
              </Panel>
            );
          })}
        </Collapse>
      </div>
    </div>
  );
}
