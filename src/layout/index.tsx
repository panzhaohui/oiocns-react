import { Layout, Spin, Alert } from 'antd';
import React, { useEffect, useState } from 'react';
import { renderRoutes } from 'react-router-config';
import { IRouteConfig } from 'typings/globelType';
import { ErrorBoundary } from '@ant-design/pro-components';
import orgCtrl from '@/ts/controller';
import styles from './index.module.less';
import Navbar from './navbar';
import HeaderBar from './header';
import Executor from '@/executor';
import { command, kernel } from '@/ts/base';
import { useSessionStorage } from 'react-use';

type BasicLayoutProps = {
  route: IRouteConfig;
  history: any;
};

const BasicLayout: React.FC<BasicLayoutProps> = (props) => {
  const { route, history } = props;
  const [inited, setInited] = useState(false);
  const [connectStatus, setConnectStatus] = useState(false);
  const [toolBar,setToolBar] = useSessionStorage<string>('toolBar', 'top');
  useEffect(() => {
    if (!orgCtrl.logined) {
      setTimeout(() => {
        setInited(true);
        if (!orgCtrl.logined) {
          return history.push('/auth');
        }
      }, 500);
    } else {
      setInited(true);
    }
    command.subscribeByFlag('toolBarChanged', (flag: string) => {setToolBar(flag)});
    kernel.onConnectedChanged((res: boolean) => {
      setConnectStatus(res);
    });
  }, []);
  return (
    <Layout className={styles.main_body}>
      {inited ? (
        <>
          {toolBar === 'top' ? <HeaderBar /> : <Navbar />}
          {/* 连接掉线通知 */}
          {!connectStatus && (
            <Alert
              message="当前网络不可用，需检查你的网络设置"
              type="warning"
              showIcon
              closable
            />
          )}
          <Layout>
            {/** 命令执行器 */}
            <Executor />

            {/* 内容区域 */}
            <ErrorBoundary>{renderRoutes(route.routes)}</ErrorBoundary>
          </Layout>
        </>
      ) : (
        <Spin
          tip="加载中,请稍后..."
          size="large"
          style={{ marginTop: 'calc(50vh - 50px)' }}></Spin>
      )}
    </Layout>
  );
};

export default BasicLayout;
