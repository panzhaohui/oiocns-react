import { Layout, Spin } from 'antd';
import React, { useEffect, useState } from 'react';
import { renderRoutes } from 'react-router-config';
import { IRouteConfig } from 'typings/globelType';
import { ErrorBoundary } from '@ant-design/pro-components';
import orgCtrl from '@/ts/controller';
import styles from './index.module.less';
import Navbar from './navbar';
import HeaderBar from './header';
import Executor from '@/executor';
import { command } from '@/ts/base';
import { sleep } from '@/ts/base/common';

type BasicLayoutProps = {
  route: IRouteConfig;
  history: any;
};

const BasicLayout: React.FC<BasicLayoutProps> = (props) => {
  const { route, history } = props;
  const [inited, setInited] = useState(orgCtrl.user !== undefined);
  const [toolBar, setToolBar] = useState(orgCtrl.toolbarLayout);
  useEffect(() => {
    if (!inited) {
      const waitInit = async () => {
        while (orgCtrl.data.autoLogging) {
          await sleep(100);
        }
        setInited(orgCtrl.user !== undefined);
        if (orgCtrl.user === undefined) {
          history.push('/auth');
        } else {
          history.push('/home');
        }
      };
      waitInit();
    }
    command.subscribeByFlag('toolbarLayoutChanged', () => {
      setToolBar(orgCtrl.toolbarLayout);
    });
  }, []);
  return (
    <Layout className={styles.main_body}>
      {inited ? (
        <>
          {toolBar === 'top' ? <HeaderBar /> : <Navbar />}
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
