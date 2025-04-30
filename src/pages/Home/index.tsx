import { Badge, Layout, Tabs, Tooltip } from 'antd';
import React, { useEffect, useMemo, useState } from 'react';
import orgCtrl from '@/ts/controller';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import SessionBody from '@/components/DataPreview/session/content';
import FormView from '@/executor/open/view/form/formView';
import AssetModule from '@/components/DataPreview/session/WorkBench/AssetModule';
import { MallTemplate } from '@/executor/open/mallTemplate/pages';
import { DashboardTemplateHomeView } from '@/executor/open/dashboardTemplate';
import { IMallTemplate } from '@/ts/core/thing/standard/page/mallTemplate';
import { TotalView } from '@/ts/core/thing/standard/view/totalView';
import LedgerForm from '@/executor/open/view/ledger/LedgerForm';
import { ISession, IView } from '@/ts/core';
import { command } from '@/ts/base';

import { Resizable } from 'devextreme-react';
import useStorage from '@/hooks/useStorage';
import ChatContentView from '@/components/DataPreview/session/ChatContentView';
import ChatBody from '@/components/DataPreview/session/chat';
import PreviewLayout from '@/components/DataPreview/layout';
import OnlineInfo from '@/layout/online';
import './index.less';
const { Content, Sider, Header } = Layout;

const defaultActions = [
  { text: '首页', icon: 'homebar/home', count: 0, bodyType: 'home' },
  { text: '工作台', icon: 'homebar/bench', count: 0, bodyType: 'bench' },
  { text: '消息', icon: 'homebar/chat', count: 0, bodyType: 'chat' },
  { text: '待办', icon: 'homebar/work', count: 0, bodyType: 'work' },
  { text: '动态', icon: 'homebar/activity', count: 0, bodyType: 'activity' },
  { text: '文件', icon: 'homebar/store', count: 0, bodyType: 'store' },
  { text: '成员', icon: 'homebar/relation', count: 0, bodyType: 'relation' },
  // { text: '设置', icon: 'homebar/setting', count: 0, bodyType: 'setting' },
  { text: '智能体', icon: 'homebar/smartAuto', count: 0, bodyType: 'smart' },
];
const Home: React.FC = () => {
  const [actions, setActions] = useState<any[]>([]);
  const [bodyType, setBodyType] = useState<any>('bench');
  const [onlineVisible, setOnlineVisible] = useState(false);
  const [toolBarPosition, setToolBarPosition] = useState('top');
  useEffect(() => {
    const id = command.subscribeByFlag('topChanged', async () => {
      const tops = await orgCtrl.home.getTops();
      const commonStatus = await orgCtrl.home.current.webSiteProvider.loadConfig();

      const _actionsMerged = defaultActions.map((v) => {
        const find = commonStatus.find((item: any) => item.bodyType === v.bodyType);
        return { ...v, status: find?.status ?? 0 };
      });

      setActions([
        ..._actionsMerged,
        { bodyType: 'splitLine' },
        ...tops.map((item) => {
          return {
            text: item.name,
            icon: item.metadata,
            count: 0,
            bodyType: item,
            key: item.id,
          };
        }),
      ]);
    });
    orgCtrl.user.getToolBarPosition().then((res) => {
      if (res) setToolBarPosition(res);
    });
    const id2 = orgCtrl.user?.subscribe((_id: string, cmd: string, data: any) => {
      if (cmd === 'toolBarChanged') setToolBarPosition(data);
    });
    return () => {
      command.unsubscribeByFlag(id);
      orgCtrl.user?.unsubscribe(id2);
    };
  }, []);
  const NavItem = (item: any) => {
    if (item.bodyType === 'splitLine') {
      return <div className={`splitLine  ${toolBarPosition}`}></div>;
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
          setBodyType(item.bodyType);
        }}
        className={`navbar-item ${selected ? 'navbar-item_selected' : ''}`}>
        {content}
        <span className={'navbar-item-text'}>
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

  const RenderHomeChat: React.FC = () => {
    const [session, setSession] = useState<ISession>(orgCtrl.home.current.session);
    const [mainWidth, setMainWidth] = useStorage<string | number>('mainWidth', '40%');
    return (
      <Layout className={'main_layout'}>
        <Layout className={'body'}>
          <Resizable
            handles={'right'}
            width={mainWidth}
            onResize={(e) => setMainWidth(e.width)}>
            <Sider className={'content'} width={'100%'}>
              <ChatContentView
                target={orgCtrl.home.current}
                open={(session: ISession) => {
                  setSession(session);
                }}
              />
            </Sider>
          </Resizable>
          <Content className={'content'}>
            <PreviewLayout entity={session}>
              <ChatBody key={session.target.key} chat={session} filter={''} />
            </PreviewLayout>
          </Content>
        </Layout>
      </Layout>
    );
  };
  const LayoutDiv = useMemo(() => {
    return toolBarPosition === 'top' ? Sider : Header;
  }, [toolBarPosition]);
  return (
    <div className={`homepage ${toolBarPosition}`}>
      <LayoutDiv>
        <Tabs
          defaultActiveKey="bench"
          size="small"
          tabPosition={toolBarPosition === 'top' ? 'left' : 'top'}
          tabBarExtraContent={
            <div style={{ display: 'flex', paddingBottom: 10 }}>
              <NavItem
                count={0}
                text="设置"
                icon="homebar/setting"
                bodyType="setting"
                path="settings"
              />
            </div>
          }
          spellCheck={false}
          items={actions
            .filter((v) => v.status !== 0)
            .map((item) => ({
              label: NavItem(item),
              key: item.key || item.bodyType,
            }))}
        />
      </LayoutDiv>
      <Layout.Content>
        {onlineVisible ? (
          <OnlineInfo onClose={() => setOnlineVisible(false)} />
        ) : bodyType === 'chat' ? (
          <RenderHomeChat />
        ) : typeof bodyType === 'string' ? (
          <SessionBody session={orgCtrl.home.current.session} bodyType={bodyType} />
        ) : (
          renderApp(bodyType)
        )}
      </Layout.Content>
    </div>
  );
};
export default Home;
