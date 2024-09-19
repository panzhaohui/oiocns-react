import { Spin, Tabs } from 'antd';
import React, { useState } from 'react';
import HomeNavTemplate from './components/HomeNavTemplate/index';
import cls from './index.module.less';
import orgCtrl from '@/ts/controller';
import { useFlagCmdEmitter } from '@/hooks/useCtrlUpdate';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';

const Home: React.FC = () => {
  const [pages, setPages] = useState<any[]>([]);
  const [loaded, key, forceRefresh] = useFlagCmdEmitter('', () => {
    setPages([
      ...orgCtrl.home.spaces.map((item) => {
        return {
          key: item.id,
          label: item.name,
          belong: item,
          type: 'inner',
        };
      }),
    ]);
  });
  const onChange = (key: string) => {
    const belong = pages.find((item) => item.key === key).belong;
    orgCtrl.home.switchSpace(belong);
    forceRefresh();
  };
  return (
    <div className={cls.homepage}>
      <Spin spinning={!loaded}>
        {loaded && (
          <>
            <Tabs
              type="card"
              items={pages.map((item) => {
                return {
                  label: (
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      {orgCtrl.home.current.id === item.key && (
                        <>
                          <EntityIcon entityId={orgCtrl.home.current.id} size={20} />
                          &nbsp;&nbsp;
                        </>
                      )}
                      <div
                        style={{
                          color:
                            orgCtrl.home.current.id === item.key ? '#15181D' : '#424A57',
                        }}>
                        {item.label}
                      </div>
                    </div>
                  ),
                  key: item.key
                };
              })}
              activeKey={orgCtrl.home.current.id}
              onChange={onChange}
            />
            <HomeNavTemplate key={key} />
          </>
        )}
      </Spin>
    </div>
  );
};
export default Home;
