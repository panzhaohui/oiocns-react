import { useEffect, useState } from 'react';
import { Badge, Divider, Layout, Space } from 'antd';
import orgCtrl from '@/ts/controller';
import styles from './index.module.less';
import React from 'react';
import { useFlagCmdEmitter } from '@/hooks/useCtrlUpdate';
import { useHistory } from 'react-router-dom';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import OnlineInfo from './online';

const Navbar: React.FC = () => {
  const history = useHistory();
  const [workCount, setWorkCount] = useState(0);
  const [msgCount, setMsgCount] = useState(0);
  const [onlineVisible, setOnlineVisible] = useState(false);
  useFlagCmdEmitter('session', () => {
    setMsgCount(
      orgCtrl.chats
        .filter((i) => i.isMyChat)
        .reduce((sum, i) => sum + i.chatdata.noReadCount, 0),
    );
  });
  useEffect(() => {
    const workId = orgCtrl.work.notity.subscribe(async () => {
      setWorkCount(orgCtrl.work.todos.length);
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
      onClick: () => {
        history.push('/home');
        orgCtrl.currentKey = '';
        orgCtrl.changCallback();
      },
    },
    {
      text: '沟通',
      path: '/chat',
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
      count: workCount,
      onClick: () => {
        history.push('/work');
        orgCtrl.currentKey = '';
        orgCtrl.changCallback();
      },
    },
    {
      text: '数据',
      path: '/store',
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
      path: '/a',
      onClick: () => {
        setOnlineVisible(!onlineVisible);
      },
    },
    {
      text: '退出',
      count: 0,
      icon: <OrgIcons type={'navbar/exit'} />,
      onClick: () => {
        orgCtrl.exit();
        window.location.reload();
      },
    },
  ];

  const NavItem = (item: any) => {
    const titleClass = location.hash.startsWith('#' + item.path)
      ? styles.title_selected
      : styles.title;
    let content = <div className={titleClass}>{item.text}</div>;
    if (item.icon) {
      content = item.icon;
    }
    if (item.count > 0) {
      content = (
        <Badge count={item.count} size="small" offset={[2, -5]}>
          <div className={titleClass}>{item.text}</div>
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
      style={{
        padding: 6,
        background: 'linear-gradient(45deg, #506cfa, #358bff)',
        color: 'white',
        height: 52,
      }}>
      <div className={styles.header}>
        <div
          className={styles.budget}
          onClick={() => {
            history.push('/home');
            orgCtrl.currentKey = '';
            orgCtrl.changCallback();
          }}>
          <img src="/img/budget.png" width={28} height={28} />
          <div style={{ fontSize: 22, marginLeft: 10, fontWeight: 'bold' }}>
            预算管理一体化系统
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
          {onlineVisible && <OnlineInfo onClose={() => setOnlineVisible(false)} />}
        </Space>
      </div>
    </Layout.Header>
  );
};

export default Navbar;