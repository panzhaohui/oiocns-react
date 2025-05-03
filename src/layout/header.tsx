import { useEffect, useState } from 'react';
import { Badge, Divider, Layout, Space } from 'antd';
import orgCtrl from '@/ts/controller';
import styles from './index.module.less';
import React from 'react';
import { useFlagCmdEmitter } from '@/hooks/useCtrlUpdate';
import { useHistory } from 'react-router-dom';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import { getResouces } from '@/config/location';
import { kernel } from '@/ts/base';
import { OrderStatus, orderStatusMap } from '@/ts/base/enum';

const HeaderBar: React.FC = () => {
  const history = useHistory();
  const resources = getResouces();
  const [workCount, setWorkCount] = useState(0);
  const [msgCount, setMsgCount] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [connectStatus, setConnectStatus] = useState(false);
  const [toolBar] = useState(orgCtrl.toolbarLayout);
  useFlagCmdEmitter('session', () => {
    setMsgCount(
      orgCtrl.chats
        .filter((i) => i.isMyChat)
        .reduce((sum, i) => sum + i.chatdata.noReadCount, 0),
    );
  });
  useEffect(() => {
    kernel.onConnectedChanged((res: boolean) => {
      setConnectStatus(res);
    });
    const workId = orgCtrl.work.notity.subscribe(async () => {
      setWorkCount(orgCtrl.work.todos.length);
      const orderResult = await orgCtrl.loadOrder(orderStatusMap[OrderStatus.PROCESSING]);
      if (orderResult) {
        setOrderCount(orderResult.totalCount);
      }
    });
    return () => {
      orgCtrl.work.notity.unsubscribe(workId);
    };
  }, []);
  const actions = [
    {
      text: '门户',
      count: 0,
      path: '/home',
      icon: <OrgIcons type={'navbar/home'} />,
      onClick: () => {
        history.push('/home');
        orgCtrl.home.switchSpace();
        orgCtrl.currentKey = '';
        orgCtrl.changCallback();
      },
    },
    {
      text: '沟通',
      path: '/chat',
      icon: <OrgIcons type={'navbar/chat'} />,
      count: msgCount,
      onClick: () => {
        history.push('/chat');
        orgCtrl.currentKey = '';
        orgCtrl.changCallback();
      },
    },
    {
      text: '办事',
      path: '/work',
      icon: <OrgIcons type={'navbar/work'} />,
      count: workCount + orderCount,
      onClick: () => {
        history.push('/work');
        orgCtrl.currentKey = '';
        orgCtrl.changCallback();
      },
    },
    {
      text: '数据',
      path: '/store',
      icon: <OrgIcons type={'navbar/store'} />,
      count: 0,
      onClick: () => {
        history.push('/store');
        orgCtrl.currentKey = '';
        orgCtrl.changCallback();
      },
    },
    {
      text: '关系',
      path: '/relation',
      icon: <OrgIcons type={'navbar/relation'} />,
      count: 0,
      onClick: () => {
        history.push('/relation');
        orgCtrl.currentKey = '';
        orgCtrl.changCallback();
      },
    },
    {
      text: '年度：' + new Date().getFullYear(),
      count: 0,
      path: '/x',
      onClick: () => {},
    },
    {
      text: orgCtrl.user.name,
      count: 0,
      path: '/user',
      icon: <EntityIcon entity={orgCtrl.user.metadata} disableInfo />,
      onClick: () => {
        history.push('/user');
        orgCtrl.home.switchSpace(orgCtrl.user, true);
        orgCtrl.currentKey = '';
        orgCtrl.changCallback();
      },
    },
    {
      text: '',
      count: 0,
      icon: <OrgIcons type={'navbar/exit'} />,
      onClick: () => {
        orgCtrl.exit();
        window.location.reload();
      },
    },
    {
      text: '',
      count: 0,
      icon: <OrgIcons size={28} type={'navbar/more'} />,
      onClick: () => {
        orgCtrl.toolbarLayout = toolBar === 'top' ? 'left' : 'top';
      },
    },
  ];

  const NavItem = (item: any) => {
    const titleClass = location.hash.startsWith('#' + item.path)
      ? styles.title_selected
      : styles.title;
    let content = (
      <div className={titleClass}>
        <span style={{ padding: 2 }}>{item.icon}</span>
        {item.text}
      </div>
    );
    if (item.count > 0) {
      content = (
        <Badge count={item.count} size="small" offset={[2, -5]}>
          <div className={titleClass}>
            <span style={{ padding: 2 }}>{item.icon}</span>
            {item.text}
          </div>
        </Badge>
      );
    }
    return (
      <div className={styles.barItem} key={item.text} onClick={item.onClick}>
        {content}
      </div>
    );
  };

  return (
    <Layout.Header
      className={styles.Header}
      style={
        connectStatus
          ? {}
          : { borderTop: '#f00', borderWidth: 2, borderTopStyle: 'dotted' }
      }>
      <div className={styles.topHeader}>
        <div
          className={styles.budget}
          onClick={() => {
            history.push('/home');
            orgCtrl.currentKey = '';
            orgCtrl.changCallback();
          }}>
          <img src={resources.favicon} width={28} height={28} />
          <div style={{ fontSize: 22, marginLeft: 10, fontWeight: 'bold' }}>
            {resources.platName}
          </div>
        </div>
        <Space
          direction="horizontal"
          size={6}
          className={styles.navbar}
          split={
            <Divider type="vertical" style={{ backgroundColor: '#999', height: 30 }} />
          }>
          {actions.map((item) => NavItem(item))}
        </Space>
      </div>
    </Layout.Header>
  );
};

export default HeaderBar;
