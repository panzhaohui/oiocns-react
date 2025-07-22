import { Badge, Select, Spin, Tabs, Tooltip, Typography } from 'antd';
import React, { useEffect, useState, useMemo } from 'react';
import cls from './index.module.less';
import orgCtrl from '@/ts/controller';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import SessionBody from '@/components/DataPreview/session/content';
import FormView from '@/executor/open/view/form/formView';
import AssetModule from '@/components/DataPreview/session/WorkBench/AssetModule';
import { MallTemplate } from '@/executor/open/mallTemplate/pages';
import { InstrumentTemplate } from '@/executor/open/instrumentTemplate/pages';
import { DashboardTemplateHomeView } from '@/executor/open/dashboardTemplate';
import { IMallTemplate } from '@/ts/core/thing/standard/page/mallTemplate';
import { TotalView } from '@/ts/core/thing/standard/view/totalView';
import LedgerForm from '@/executor/open/view/ledger/LedgerForm';
import { ICompany, IView } from '@/ts/core';
import { command, kernel } from '@/ts/base';
import ChatViewer from './components/ChatViewer';
import RelationBrowser from './components/RelationBrowser';
import TargetsActivity from './components/TargetsActivity';
import TaskViewer from './components/TaskViewer';
import SpaceBrowser from '@/pages/Home/components/SpaceBrowser';
import _ from 'lodash';

const defaultActions = [
  { text: '首页', icon: 'homebar/home', count: 0, bodyType: 'home' },
  { text: '工作台', icon: 'homebar/bench', count: 0, bodyType: 'bench' },
  { text: '消息', icon: 'homebar/chat', count: 0, bodyType: 'chat' },
  { text: '任务', icon: 'homebar/task', count: 0, bodyType: 'task' },
  { text: '动态', icon: 'homebar/activity', count: 0, bodyType: 'activity' },
  { text: '文档', icon: 'homebar/store', count: 0, bodyType: 'file' },
  { text: '应用', icon: 'homebar/store', count: 0, bodyType: 'data' },
  { text: '关系', icon: 'homebar/relation', count: 0, bodyType: 'relation' },
  { text: '空间', icon: 'homebar/relation', count: 0, bodyType: 'abstractSpace' },
];
const Home: React.FC = () => {
  const [bodyType, setBodyType] = useState<any>('bench');
  const [tabIndex, setTabIndex] = useState<number>(1);
  const [toolBar, setToolBar] = useState(orgCtrl.toolbarLayout);
  const [loading, setLoading] = useState(false);
  const [workCount, setWorkCount] = useState<number>(0);
  const [orderCount, setOrderCount] = useState<number>(0);
  const [tops, setTops] = useState<any[]>([]);
  const [commonStatus, setCommonStatus] = useState<any[]>([]);
  const fetchDependencies = async () => {
    setLoading(true);
    try {
      const [newTops, newCommonStatus, newWorkCount, newOrderCount] = await Promise.all([
        orgCtrl.home.getTops(),
        orgCtrl.home.current.webSiteProvider.loadConfig(),
        getWorkCount(),
        getOrderCount(),
      ]);
      setTops(newTops);
      setCommonStatus(newCommonStatus);
      setWorkCount(newWorkCount);
      setOrderCount(newOrderCount);
    } finally {
      setLoading(false);
    }
  };
  const actions = useMemo(() => {
    const _actionsMerged = defaultActions
      .map((v) => {
        const find = commonStatus.find((item: any) => item.bodyType === v.bodyType);
        const updatedCount = v.bodyType === 'work' ? workCount + orderCount : v.count;
        if (find) {
          return { ...v, status: find.status, count: updatedCount };
        }
        return { ...v, status: 1 };
      })
      .filter((v) => v.status !== 0 && (v.bodyType !== 'task' || !orgCtrl.home.isUser));

    return [
      ..._actionsMerged,
      { bodyType: 'splitLine' },
      ...tops.map((item) => ({
        text: item.name,
        icon: item.metadata,
        count: 0,
        bodyType: item,
        key: item.id,
      })),
    ];
  }, [commonStatus, workCount, orderCount, tops]);

  useEffect(() => {
    actionUpdate(actions, tabIndex);
  }, [actions, tabIndex]);

  /** 获取办事数量 */
  const getWorkCount = async (): Promise<number> => {
    const target = orgCtrl.home.current;
    const todos = await orgCtrl.work.loadTodos(true, target.id);
    return todos.length;
  };

  /** 获取订单数量 */
  const getOrderCount = async (): Promise<number> => {
    const target = orgCtrl.home.current;
    if (target.typeName === '单位') {
      return (target as ICompany).getOrderCount();
    }
    return 0;
  };

  const actionUpdate = useMemo(
    () =>
      _.debounce((actionsList: any[], index: number) => {
        const action = actionsList?.[index];
        if (action && action?.bodyType !== 'splitLine') {
          action.bodyType === 'chat' &&
            command.emitter('preview', 'chat', orgCtrl.home.current.session);
          setBodyType(action.bodyType);
        } else {
          setBodyType('bench');
          setTabIndex(1);
        }
      }, 800),
    [],
  );

  useEffect(() => {
    fetchDependencies();
    const id = command.subscribeByFlag('topChanged', async (flag: number) => {
      if (flag === 1) {
        setLoading(true);
        return;
      } else if (flag === 2) {
        setLoading(false);
      }
      await fetchDependencies();
    });

    const tid = command.subscribeByFlag('toolbarLayoutChanged', () => {
      setToolBar(orgCtrl.toolbarLayout);
    });

    kernel.subscribe(`mall-change`, ['mall-change'], (data: any) => {
      if (data?.operate === 'mall-change') {
        fetchDependencies();
      }
    });

    const workId = orgCtrl.work.notity.subscribe(() => fetchDependencies());

    return () => {
      orgCtrl.work.notity.unsubscribe(workId);
      command.unsubscribeByFlag(id);
      command.unsubscribeByFlag(tid);
      actionUpdate.cancel();
    };
  }, []);

  const NavItem = (item: any) => {
    if (item.bodyType === 'splitLine') {
      return <div className={cls.splitLine}></div>;
    }
    const selected = item.bodyType === bodyType;
    let content =
      typeof item.icon === 'string' ? (
        <OrgIcons size={20} type={item.icon} notAvatar />
      ) : (
        <EntityIcon disableInfo entity={item.icon} size={22} />
      );
    if (item.count > 0) {
      content = (
        <Badge count={item.count} size="small">
          {content}
        </Badge>
      );
    }
    return (
      <a
        key={item.key ?? item.bodyType}
        onClick={() => {
          if (item.bodyType === 'splitLine') return;
          const pos = actions.findIndex(
            (action) => (action.key || action.bodyType) == (item.key || item.bodyType),
          );
          if (pos >= 0) {
            setTabIndex(pos);
          }
          setBodyType(item.bodyType);
        }}
        className={`${cls['navbar-item']} ${
          selected ? cls['navbar-item_selected'] : ''
        }`}>
        {content}
        <span className={cls['navbar-item-text']}>
          {item.text.length < 5 ? (
            item.text
          ) : (
            <Tooltip placement="bottomLeft" title={item.text}>
              {item.text}
            </Tooltip>
          )}
        </span>
      </a>
    );
  };
  const renderApp = (entity: any) => {
    const typeName = entity.metadata?.typeName;
    let data = <></>;
    switch (typeName) {
      case '应用':
        data = <AssetModule key={entity.key} selectXApp={entity}></AssetModule>;
        break;
      case '商城模板':
        data = <MallTemplate current={entity as IMallTemplate} />;
        break;
      case '商城模板-大仪':
        data = <InstrumentTemplate current={entity as IMallTemplate} />;
        break;
      case '视图':
        if (entity.groupTags.includes('图表视图')) {
          data = <DashboardTemplateHomeView current={entity as any} />;
          break;
        } else if (entity instanceof TotalView) {
          data = (
            <LedgerForm
              isFull={false}
              current={entity as IView}
              form={entity.metadata as any}
              directory={entity.directory}
            />
          );
        } else {
          data = (
            <FormView
              form={entity.metadata}
              directory={entity.directory}
              isMemberView={false}
            />
          );
        }
        break;
    }
    return data;
  };

  const onChange = async (id: string) => {
    const space = orgCtrl.home.spaces.find((i) => i.id === id);
    if (space) {
      await orgCtrl.home.switchSpace(space);
    }
  };

  const loadBody = (bodyType: string) => {
    switch (bodyType) {
      case 'chat':
        return <ChatViewer space={orgCtrl.home.current} />;
      case 'task':
        return <TaskViewer space={orgCtrl.home.current as ICompany} />;
      case 'relation':
        return <RelationBrowser space={orgCtrl.home.current} />;
      case 'activity':
        return <TargetsActivity target={orgCtrl.home.current} />;
      case 'abstractSpace':
        console.log(orgCtrl.home.current.abstractSpace);
        return <SpaceBrowser root={orgCtrl.home.current.abstractSpace} />;
      default:
        if (typeof bodyType === 'string') {
          return (
            <SessionBody session={orgCtrl.home.current.session} bodyType={bodyType} />
          );
        }
        return renderApp(bodyType);
    }
  };

  if (!orgCtrl.data.inited) {
    return (
      <Spin spinning={true} size="large">
        <div style={{ width: '100%', height: '100%' }}></div>
      </Spin>
    );
  }

  return (
    <Spin spinning={loading} size="large" className={cls.loading}>
      <div
        className={cls.homepage}
        style={toolBar === 'top' ? { display: 'inline-flex' } : {}}>
        <div className={toolBar === 'top' ? cls.homeBarLeft : cls.homeBarTop}>
          <Select
            bordered={false}
            value={orgCtrl.home.current.id}
            style={{
              width: '200px',
              height: 40,
              background: 'transparent',
              position: 'absolute',
            }}
            size="large"
            onChange={onChange}
            options={orgCtrl.home.spaces.map((page) => {
              return {
                label: (
                  <Typography.Text
                    style={{ width: '160px' }}
                    ellipsis={{
                      tooltip: {
                        title: <EntityIcon entityId={page.id} size={26} showName />,
                        color: '#fff',
                      },
                    }}>
                    <EntityIcon entityId={page.id} size={26} />
                    &nbsp;
                    {page.name}
                  </Typography.Text>
                ),
                value: page.id,
              };
            })}
          />
          <Tabs
            activeKey={bodyType}
            className={cls.navbar}
            tabBarGutter={6}
            tabPosition={toolBar === 'top' ? 'left' : 'top'}
            spellCheck={false}
            items={actions.map((item: any) => {
              return {
                label: NavItem(item),
                key: item.key || item.bodyType,
              };
            })}
            tabBarExtraContent={
              <div
                style={{
                  display: 'flex',
                  flexDirection: toolBar === 'top' ? 'column' : 'row',
                }}>
                {[
                  {
                    text: '在线',
                    icon: 'homebar/line-chart-up-03',
                    count: 0,
                    visible: orgCtrl.home.isUser,
                    bodyType: 'online',
                  },
                  {
                    text: '设置',
                    icon: 'homebar/setting',
                    count: 0,
                    bodyType: 'setting',
                  },
                ]
                  .filter((i) => i.visible !== false)
                  .map((item) => (
                    <NavItem {...item} />
                  ))}
              </div>
            }
          />
        </div>
        <div className={cls.homeContent}>{loadBody(bodyType)}</div>
      </div>
    </Spin>
  );
};
export default Home;
