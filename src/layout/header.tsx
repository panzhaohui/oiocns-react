import { useEffect, useState } from 'react';
import { Badge, Divider, Layout, Space } from 'antd';
import orgCtrl from '@/ts/controller';
import styles from './index.module.less';
import React from 'react';
import { useFlagCmdEmitter } from '@/hooks/useCtrlUpdate';
import { useHistory } from 'react-router-dom';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import OnlineInfo from './online';
import SpaceSwitch from './switch';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';

const HeaderBar: React.FC = () => {
  const history = useHistory();
  const [workCount, setWorkCount] = useState(0);
  const [msgCount, setMsgCount] = useState(0);
  const [onlineVisible, setOnlineVisible] = useState(false);
  const [switchVisible, setSwitchVisible] = useState(false);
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
      text: orgCtrl.user.name,
      count: 0,
      path: '/home',
      onClick: () => {
        // setOnlineVisible(!onlineVisible);
        history.push('/home');
        orgCtrl.home.switchSpace(orgCtrl.user);
        orgCtrl.currentKey = '';
        orgCtrl.changCallback();
      },
    },
    {
      text: '退出',
      count: 0,
      icon: <OrgIcons type={'homebar/Union'} />,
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
    <Layout.Header className={styles.Header}>
      <div className={styles.topHeader}>
        <div
          className={styles.budget}
          onClick={() => {
            history.push('/home');
            orgCtrl.currentKey = '';
            orgCtrl.changCallback();
          }}>
          {/* <img src="/img/assetcloud.png" width={28} height={28} /> */}
          <div
            style={{
              fontSize: 22,
              fontWeight: 'bold',
              lineHeight: '52px',
            }}>
            {/* {getPlatFormName()} */}
            <EntityIcon
              size={35}
              entity={orgCtrl.home.current.metadata as any}
              disableInfo
            />
            <span>{orgCtrl.home.current.name}</span>
            <OrgIcons
              size={22}
              type={'navbar/switch'}
              notAvatar
              onClick={() => setSwitchVisible(true)}
            />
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
      {switchVisible && <SpaceSwitch onClose={() => setSwitchVisible(false)} />}
    </Layout.Header>
  );
};

export default HeaderBar;
