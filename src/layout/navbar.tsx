import { useEffect, useState } from 'react';
import { Badge, Layout, Space } from 'antd';
import React from 'react';
import { useFlagCmdEmitter } from '@/hooks/useCtrlUpdate';
import orgCtrl from '@/ts/controller';
import styles from './index.module.less';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import { useHistory, useLocation } from 'react-router-dom';
import OnlineInfo from './online';
import SpaceSwitch from './switch';
import { OrderStatus, orderStatusMap } from '@/ts/base/enum';
import { command, kernel, model } from '@/ts/base';
const Navbar: React.FC = () => {
  const history = useHistory();
  const location = useLocation();
  const [workCount, setWorkCount] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [msgCount, setMsgCount] = useState(0);
  const [onlineVisible, setOnlineVisible] = useState(false);
  const [switchVisible, setSwitchVisible] = useState(false);
  const [actions, setActions] = useState<any[]>([]);
  const [bodyType, setBodyType] = useState<any>('home');
  useFlagCmdEmitter('session', () => {
    setMsgCount(
      orgCtrl.chats
        .filter((i) => i.isMyChat)
        .reduce((sum, i) => sum + i.chatdata.noReadCount, 0),
    );
  });
  useEffect(() => {
    const workId = orgCtrl.work.notity.subscribe(async () => {
      var todos = await orgCtrl.work.loadTodos();
      setWorkCount(todos.length);
      const orderResult = await orgCtrl.loadOrder(orderStatusMap[OrderStatus.PROCESSING]);
      if (orderResult) {
        setOrderCount(orderResult.totalCount);
      }
    });
    return () => {
      orgCtrl.work.notity.unsubscribe(workId);
    };
  }, []);

  useEffect(() => {
    kernel.subscribe(`mall-change`, ['mall-change'], async (data: any) => {
      if (data?.operate === 'mall-change') {
        await orgCtrl.loadOrder(orderStatusMap[OrderStatus.PROCESSING]);
      }
    });

    const id = orgCtrl.subscribe(async (_, type, data) => {
      if (type === 'orderNumber') {
        setOrderCount(data);
      }
    });
    return () => {
      orgCtrl.unsubscribe(id);
    };
  }, []);

  useEffect(() => {
    updateActions([]);
    const id = command.subscribeByFlag('topChanged', async () => {
      const userConfig = await orgCtrl.user.cacheObj.get<model.HomeConfig>('homeConfig');
      const tops = ((await orgCtrl.home.loadCommons(orgCtrl.user)) ?? []).filter((item) =>
        (userConfig?.tops ?? []).includes(item.id),
      );
      updateActions(
        tops.map((item) => {
          return {
            text: item.name,
            icon: item.metadata,
            count: 0,
            bodyType: item,
            path: 'view',
          };
        }),
      );
    });
    return () => {
      command.unsubscribeByFlag(id);
    };
  }, [msgCount, workCount, orderCount]);

  const updateActions = (actions: any[]) => {
    setActions([
      {
        text: '沟通',
        icon: 'navbar/chat',
        path: '/chat',
        count: msgCount,
        bodyType: 'chat',
      },
      {
        text: '办事',
        icon: 'navbar/work',
        path: '/work',
        count: workCount + orderCount,
        bodyType: 'work',
      },
      { text: '数据', icon: 'navbar/store', path: '/store', count: 0, bodyType: 'store' },
      {
        text: '关系',
        icon: 'navbar/relation',
        path: '/relation',
        count: 0,
        bodyType: 'relation',
      },
      { bodyType: 'splitLine' },
      ...actions,
    ]);
  };

  const NavItem = (item: any) => {
    if (item.bodyType === 'splitLine') {
      return <div className={styles.splitLine}></div>;
    }
    const selected = item.bodyType == bodyType;
    let content =
      typeof item.icon === 'string' ? (
        <OrgIcons size={28} type={item.icon} notAvatar selected={selected} />
      ) : (
        <EntityIcon disableInfo entity={item.icon} size={28} />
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
        key={item.path}
        className={`${styles['navbar-item']} ${
          selected ? styles['navbar-item_selected'] : ''
        }`}
        onClick={() => {
          if (item.onClick) {
            item.onClick();
            return;
          }
          if (typeof item.bodyType !== 'string') {
            orgCtrl.viewEntity = item.bodyType;
          }
          if (item.path) {
            history.push(item.path);
            orgCtrl.currentKey = '';
            orgCtrl.changCallback();
          }
          setBodyType(item.bodyType);
        }}>
        {content}
        <div className={`${styles.title} ${selected ? styles.title_selected : ''}`}>
          {item.text}
        </div>
      </a>
    );
  };
  return (
    <Layout.Sider className={styles.header} width={65}>
      <Space direction="vertical" wrap align="center" size={6} className={styles.navbar}>
        {location.pathname != '/homeUser' &&
          orgCtrl.home.current.typeName != '人员' &&
          NavItem({
            text: '门户',
            icon: orgCtrl.home.current.metadata,
            count: 0,
            path: '/home',
            bodyType: 'home',
            onClick: () => {
              setBodyType('home');
              history.push('./home');
            },
          })}
        <div
          style={{ paddingBottom: 2, marginTop: -2 }}
          onClick={() => {
            setSwitchVisible(!switchVisible);
            setBodyType('home');
            history.push('home');
          }}>
          <OrgIcons size={26} type={'navbar/switch'} notAvatar />
        </div>
        {actions.map((item) => NavItem(item))}
      </Space>
      <Space
        direction="vertical"
        wrap
        align="center"
        size={6}
        className={styles.navbarEnd}>
        {/* {NavItem({
          text: '贡献',
          icon: 'navbar/developers',
          path: '/developers',
          count: 0,
          bodyType: 'developers',
        })} */}
        {/* <a
          onClick={() => {
            orgCtrl.exit();
            window.location.reload();
          }}>
          <OrgIcons size={26} type="navbar/exit" />
          <div
            className={styles['navbar-exit']}
            onClick={() => {
              //@ts-ignore
              sensors_sw.logout();
              localStorage.removeItem('assetmoduleId');
            }}>
            <span style={{ color: '#888', fontSize: 12 }}>退出</span>
          </div>
        </a> */}
        <div style={{ marginBottom: -6 }}>
          <OrgIcons size={26} type={'navbar/more'} notAvatar />
        </div>
        {NavItem({
          text: '我的',
          icon: orgCtrl.user.metadata,
          count: 0,
          onClick: async () => {
            await orgCtrl.home.switchSpace(orgCtrl.user);
            setBodyType('user');
            history.push('./homeUser');
            console.log(location.pathname);
          },
        })}
      </Space>
      {switchVisible && <SpaceSwitch onClose={() => setSwitchVisible(false)} />}
      {/* {onlineVisible && <OnlineInfo onClose={() => setOnlineVisible(false)} />} */}
    </Layout.Sider>
  );
};

export default Navbar;
