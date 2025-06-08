import React, { useEffect, useRef, useState } from 'react';
import { IBelong, ICompany, IFile, IWorkTask } from '@/ts/core';
import { command } from '@/ts/base';
import orgCtrl from '@/ts/controller';
import { Spin, Tabs, Badge } from 'antd';
import DirectoryViewer from '@/components/Directory/views';
import useTimeoutHanlder from '@/hooks/useTimeoutHanlder';
import AppLayout from '@/components/MainLayout/appLayout';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import './index.less';
import TaskViewer from './TaskViewer';
import { OrderStatus, orderStatusMap } from '@/ts/base/enum';
/**
 * 办事-事项清单
 */
const WorkContent: React.FC<{ space: IBelong }> = ({ space }) => {
  const [tab, setTab] = useState<'任务' | '订单'>('任务');

  const currentTag = useRef<string>('任务');
  const [loaded, setLoaded] = useState(true);
  const [content, setContent] = useState<IFile[]>([]);
  const [focusFile, setFocusFile] = useState<IFile>();
  const [submitHanlder, clearHanlder] = useTimeoutHanlder();
  const [pendingOrderCount, setPendingOrderCount] = useState(0);
  useEffect(() => {
    setPendingOrderCount(orgCtrl.pendingOrderCount);

    const orderId = orgCtrl.subscribe((_, type, data) => {
      if (type === 'orderNumber') {
        setPendingOrderCount(data);
      }
    });

    return () => {
      orgCtrl.unsubscribe(orderId);
    };
  }, []);

  useEffect(() => {
    if (!focusFile) {
      command.emitter('preview', 'guidance', { empty: true, type: currentTag.current });
    }
    command.emitter('preview', 'work', focusFile, currentTag.current);
  }, [focusFile]);

  const focusHanlder = (file: IFile | undefined) => {
    if (file && file.key !== focusFile?.key) {
      setFocusFile(file);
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

  const loadContent = (tag: string) => {
    if (tag?.length < 2) return;
    if (tag === '任务') {
      loadReceptions();
    } else if (tag === OrderStatus.PROCESSING || tag === OrderStatus.COMPLETED) {
      loadOrder(tag, []);
    } else if (tag === '重载任务') {
      loadReceptions();
    } else if (tag === '草稿') {
      loadDrafts();
    } else {
      command.emitter('preview', 'guidance', {
        empty: content.length == 0,
        loading: true,
        type: tag,
      });
    }
  };

  const loadOrder = (tag: string, args: any[]) => {
    setLoaded(false);
    orgCtrl.loadOrder(orderStatusMap[tag], args.length).then((value) => {
      const newOrderItems = [...args, ...(value?.orderItems || [])].sort((a, b) => {
        return new Date(b.updateTime).getTime() - new Date(a.updateTime).getTime();
      });
      setContent(newOrderItems);
      tag === OrderStatus.PROCESSING && setPendingOrderCount(value?.totalCount || 0);
      setLoaded(true);
    });
  };

  const loadDrafts = () => {
    setLoaded(false);
    orgCtrl.work.loadDraft(true).then((value) => {
      setLoaded(true);
      setContent(value);
    });
  };

  const loadReceptions = () => {
    setLoaded(false);
    orgCtrl.loadAssignTasks().then((value) => {
      setContent(value);
      setLoaded(true);
    });
  };

  const renderMore = () => {
    switch (currentTag.current) {
      case '任务':
        return (
          <>
            <div className="chat-leftBar-search_more">
              <OrgIcons
                type="/operate/reload"
                size={22}
                notAvatar
                title="重载任务"
                onClick={() => loadContent('重载任务')}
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
    }
    return <></>;
  };
  return (
    <AppLayout previewFlag={'work'}>
      <Spin spinning={!loaded} tip={'加载中...'}>
        <div style={{ marginLeft: 10, fontSize: 18 }}>
          <Tabs
            className="work-switch-tab"
            activeKey={tab}
            onChange={(key) => {
              setTab(key as any);
              switch (key) {
                case '订单':
                  currentTag.current = OrderStatus.PROCESSING;
                  break;
                default:
                  currentTag.current = '任务';
              }
              loadContent(currentTag.current);
            }}
            size="small"
            items={[
              {
                key: '任务',
                label: '任务',
                children: <></>,
              },
              {
                key: '订单',
                label: (
                  <Badge
                    count={pendingOrderCount}
                    size="small"
                    offset={pendingOrderCount > 99 ? [18, 0] : [6, 0]}>
                    <span>订单</span>
                  </Badge>
                ),
                children: <></>,
              },
            ]}
          />
        </div>
        {tab == '任务' && (
          <TaskViewer
            company={space as ICompany}
            height="calc(100vh - 120px)"
            openTask={(reception) => {
              clickHanlder(reception, false);
            }}
          />
        )}
        {tab == '订单' && (
          <DirectoryViewer
            isMenu
            extraTags={false}
            currentTag={currentTag.current}
            height={'calc(100% - 120px)'}
            selectFiles={[]}
            focusFile={focusFile}
            content={content}
            tagChanged={(t) => {
              currentTag.current = t;
              loadContent(t);
            }}
            initTags={[OrderStatus.PROCESSING, OrderStatus.COMPLETED]}
            fileOpen={(entity, dblclick) => clickHanlder(entity as IWorkTask, dblclick)}
            contextMenu={() => ({ items: [], onClick: () => {} })}
            rightBars={renderMore()}
            onScrollEnd={() => {
              if (
                [OrderStatus.PROCESSING, OrderStatus.COMPLETED].includes(
                  currentTag.current as OrderStatus,
                )
              ) {
                loadOrder(currentTag.current, content);
              }
            }}
            onFocusFile={(file) => {
              setFocusFile(file as IFile);
            }}
          />
        )}
      </Spin>
    </AppLayout>
  );
};
export default WorkContent;
