import React, { useState } from 'react';
import { ICompany, IFile } from '@/ts/core';
import { useEffectOnce } from 'react-use';
import { Empty, Spin } from 'antd';
import ListMode from '@/components/Directory/views/listMode';
import './index.less';
import { IAssignTask } from '@/ts/core/work/assign';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import { command } from '@/ts/base';
import { loadFileMenus } from '@/executor/fileOperate';
import { cleanMenus } from '@/utils/tools';
import { useFixedCallback } from '@/hooks/useFixedCallback';

interface IProps {
  height?: string;
  company: ICompany;
  openTask: (task: IAssignTask) => void;
}

export default function TaskViewer(props: IProps) {
  const [tasks, setTasks] = useState<IAssignTask[]>([]);
  const [focusFile, setFocusFile] = useState<IAssignTask>();
  const [loading, setLoading] = useState(false);

  const refresh = useFixedCallback(async () => {
    const tasks = await loadTasks(true);
    if (focusFile) {
      const newFile = tasks.find((t) => t.id == focusFile.id);
      if (newFile) {
        props.openTask(newFile);
        return;
      }
    }
    command.emitter('executor', 'close');
  });

  useEffectOnce(() => {
    loadTasks(true);
    const id = command.subscribe((type, flag, ...args: any[]) => {
      if (type == 'assign' && flag == 'refresh') {
        refresh();
      }
    });
    return () => {
      command.unsubscribe(id);
    };
  });

  async function loadTasks(reload = false) {
    setTasks([]);
    const tasks =await props.company.loadAssignTasks(reload);
    const uniqueTasks = tasks.sort((a, b) => {
      return (
        new Date(b.metadata.updateTime).getTime() -
        new Date(a.metadata.updateTime).getTime()
      );
    });
    console.warn(tasks);
    setTasks(uniqueTasks);
    return uniqueTasks;
  }
  async function fileOpen(entity: IAssignTask, dblclick: boolean) {
    if (dblclick) {
      return;
    } else {
      setFocusFile(entity);
      props.openTask(entity);
    }
  }

  const contextMenu = (file?: IFile) => {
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
                  await loadTasks(true);
                } finally {
                  setLoading(false);
                }
              }}
            />
          </div>
        </div>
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
      </div>
      <div className="directory-viewer group-collapse">
        {loading && <Spin spinning className="loading-spin" />}
        {tasks.length > 0 ? (
          <ListMode
            selectFiles={[]}
            focusFile={focusFile}
            isMenu
            content={tasks}
            directory={props.company.directory}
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
        )}
      </div>
    </div>
  );
}
