import { Tabs } from 'antd';
import React, { useState } from 'react';
import HomeNavTemplate from './components/HomeNavTemplate/index';
import cls from './index.module.less';
import orgCtrl from '@/ts/controller';
import { useEffectOnce } from 'react-use';
import { useFlagCmdEmitter } from '@/hooks/useCtrlUpdate';

const Home: React.FC = () => {
  const [loaded, key, refresh] = useFlagCmdEmitter('');
  const allPages = [
    {
      key: orgCtrl.user.id,
      label: '个人空间',
      type: 'inner',
      children: <HomeNavTemplate key={key} />,
      belong: orgCtrl.user,
    },
  ];
  const [pages, setPages] = useState<any[]>([...allPages]);
  useEffectOnce(() => {
    if (pages.length > 1) return; 
    orgCtrl.user.loadTeams().then(() => {
      const companys = orgCtrl.user.companys.map((company) => {
        return {
          key: company.id,
          label: company.name,
          belong: company,
          type: 'inner',
          children: <HomeNavTemplate key={key} />,
        };
      });
      setPages([...pages, ...companys]);
    });
  });
  const onChange = (key: string) => {
    const belong = pages.find((item) => item.key === key).belong;
    orgCtrl.home.switchSpace(belong);
    refresh()
  };
  return (
    <div className={cls.homepage}>
      <Tabs type="card" items={pages} activeKey={orgCtrl.home.current.id} onChange={onChange} />
    </div>
  );
};
export default Home;
