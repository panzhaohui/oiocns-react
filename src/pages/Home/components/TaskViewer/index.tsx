import React, { useEffect, useState } from 'react';
import { ICompany, IFile } from '@/ts/core';
import { command } from '@/ts/base';
import useTimeoutHanlder from '@/hooks/useTimeoutHanlder';
import AppLayout from '@/components/MainLayout/appLayout';
import './index.less';
import DirectoryViewer from '@/components/Directory/views';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import { IAssignTask } from '@/ts/core/work/assign';
import { useFixedCallback } from '@/hooks/useFixedCallback';
import { useEffectOnce } from 'react-use';
import { cleanMenus } from '@/utils/tools';
import { loadFileMenus } from '@/executor/fileOperate';
import { Spin } from 'antd';
import { statusMap } from '@/ts/core/work/assign/assignTask/status';
/**
 * 办事-事项清单
 */
const WorkContent: React.FC<{ space: ICompany }> = ({ space }) => {
  const [content, setContent] = useState<IAssignTask[]>([]);
  const [focusFile, setFocusFile] = useState<IAssignTask>();
  const [loading, setLoading] = useState(false);
  const [currentTag, setCurrentTag] = useState('全部');
  const [currentDropTag, setCurrentDropTag] = useState('全部');
  const [submitHanlder, clearHanlder] = useTimeoutHanlder();

  useEffect(() => {
    refresh();
  }, [space, currentTag]);

  useEffect(() => {
    if (!focusFile) {
      command.emitter('preview', 'guidance', { empty: true, type: '任务' });
    }
    command.emitter('preview', 'work', focusFile, '任务');
  }, [focusFile]);

  const refresh = useFixedCallback(async () => {
    const content = await loadTasks(true);
    if (focusFile) {
      const newFile = content.find((t) => t.id == focusFile.id);
      if (newFile) {
        clickHanlder(newFile, false);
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
    setLoading(true);
    setContent([]);
    const tasks =
      currentTag === '集群任务'
        ? await space.loadPaddingTasks()
        : await space.loadAssignTasks(reload);
    const uniqueTasks = tasks.sort((a, b) => {
      return (
        new Date(b.metadata.updateTime).getTime() -
        new Date(a.metadata.updateTime).getTime()
      );
    });
    setContent(uniqueTasks);
    setLoading(false);
    return uniqueTasks;
  }
  const focusHanlder = (file: IFile | undefined) => {
    if (file && file.key !== focusFile?.key) {
      setFocusFile(file as IAssignTask);
    }
  };

  const clickHanlder = (file: IFile | undefined, dblclick: boolean) => {
    if (dblclick) {
      clearHanlder();
      if (file) {
        command.emitter('executor', 'open', file);
      }
    } else {
      submitHanlder(() => focusHanlder(file), 200);
    }
  };

  const contextMenu = (file?: IFile) => {
    return {
      items: cleanMenus(loadFileMenus(file)) || [],
      onClick: ({ key }: { key: string }) => {
        command.emitter('executor', key, file);
      },
    };
  };

  const renderMore = () => {
    return (
      <>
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
        <div className="chat-leftBar-search_more">
          <OrgIcons
            type="/operate/newWork"
            size={22}
            notAvatar
            title="新建任务"
            onClick={() => command.emitter('executor', 'newReportTask', {})}
          />
        </div>
      </>
    );
  };
  return (
    <AppLayout previewFlag={'work'}>
      <div className="task-viewer" style={{ height: 'calc(100vh - 75px)' }}>
        <Spin spinning={loading} className="loading-spin">
          <DirectoryViewer
            extraTags
            height={'calc(100% - 80px)'}
            initTags={['全部', '集群任务']}
            dropTags={[
              '全部',
              '未接收',
              '已分发',
              '已接收',
              '已上报',
              '已变更',
              '已退回',
              '已完结',
            ]}
            selectFiles={[]}
            content={content.filter(
              (task) =>
                currentDropTag === '全部' ||
                statusMap[task.taskStatus]?.label === currentDropTag,
            )}
            currentTag={currentTag}
            currentDropTag={currentDropTag}
            dropTagChanged={(t) => setCurrentDropTag(t)}
            tagChanged={(t) => setCurrentTag(t)}
            rightBars={renderMore()}
            fileOpen={(entity) => clickHanlder(entity as IAssignTask, false)}
            contextMenu={(entity) => contextMenu(entity as IAssignTask)}
          />
        </Spin>
      </div>
    </AppLayout>
  );
};
export default WorkContent;
