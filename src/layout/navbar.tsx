import { useEffect, useState } from 'react';
import { Badge, Layout, Space, message } from 'antd';
import React from 'react';
import { useFlagCmdEmitter } from '@/hooks/useCtrlUpdate';
import orgCtrl from '@/ts/controller';
import styles from './index.module.less';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import { useHistory } from 'react-router-dom';
import { OrderStatus, orderStatusMap } from '@/ts/base/enum';
import { kernel } from '@/ts/base';
import { getResouces } from '@/config/location';
const Navbar: React.FC = () => {
  const history = useHistory();
  const resources = getResouces();
  const [workCount, setWorkCount] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [msgCount, setMsgCount] = useState(0);
  const [actions, setActions] = useState<any[]>([]);
  const [bodyType, setBodyType] = useState<any>('home');
  const [toolBar] = useState(orgCtrl.toolbarLayout);
  const [connectStatus, setConnectStatus] = useState(false);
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
    setActions([
      {
        text: '沟通',
        icon: 'navbar/chat',
        path: '/chat',
        count: msgCount,
        bodyType: 'chat',
      },
      {
        text: '待办',
        icon: 'navbar/work',
        path: '/work',
        count: workCount + orderCount,
        bodyType: 'work',
      },
      // { text: '数据', icon: 'navbar/store', path: '/store', count: 0, bodyType: 'store' },
      // {
      //   text: '关系',
      //   icon: 'navbar/relation',
      //   path: '/relation',
      //   count: 0,
      //   bodyType: 'relation',
      // },
      // {
      //   text: '绑定任务',
      //   icon: 'navbar/work',
      //   bodyType: 'task',
      //   onClick: async () => {
      //     const allCompanies = orgCtrl.user.companys;

      //     for (const company of allCompanies) {
      //       const tabs = await company.webSiteProvider.loadTabs();
      //       const publicTask = tabs.find(
      //         (tab) =>
      //           tab.renderType === '任务' && tab.isPublic && tab.groupName === 'platform',
      //       );
      //       if (publicTask) {
      //         history.push(`/task/${publicTask.taskId}`);
      //         setBodyType('task');
      //         return;
      //       }
      //     }
      //     message.warn('暂无公开任务');
      //   },
      // },
      { bodyType: 'splitLine' },
    ]);
  }, [msgCount, workCount, orderCount]);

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
    <Layout.Sider
      className={styles.navBar}
      width={70}
      style={
        connectStatus
          ? {}
          : { borderLeft: '#f00', borderWidth: 2, borderLeftStyle: 'dotted' }
      }>
      <Space direction="vertical" wrap align="center" size={6} className={styles.navbar}>
        <div style={{ padding: 3 }}>
          <img src={resources.favicon} width={32} height={32} />
        </div>
        {NavItem({
          text: '门户',
          icon: 'navbar/home',
          count: 0,
          path: '/home',
          bodyType: 'home',
          onClick: () => {
            history.push('/home');
            setBodyType('home');
            orgCtrl.home.switchSpace();
            orgCtrl.currentKey = '';
            orgCtrl.changCallback();
          },
        })}
        {actions.map((item) => NavItem(item))}
      </Space>
      <Space
        direction="vertical"
        wrap
        align="center"
        size={6}
        className={styles.navbarEnd}>
        <a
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
            <span style={{ color: '#F0F0F0', fontSize: 12 }}>退出</span>
          </div>
        </a>
        {NavItem({
          text: '我的',
          icon: orgCtrl.user.metadata,
          count: 0,
          path: '/user',
          bodyType: 'user',
          onClick: () => {
            setBodyType('user');
            history.push('/user');
            orgCtrl.home.switchSpace(orgCtrl.user, true);
            orgCtrl.currentKey = '';
            orgCtrl.changCallback();
          },
        })}
        <div
          onClick={() => {
            orgCtrl.toolbarLayout = toolBar === 'top' ? 'left' : 'top';
          }}>
          <OrgIcons size={30} type={'navbar/more'} notAvatar />
        </div>
      </Space>
    </Layout.Sider>
  );
};

export default Navbar;
