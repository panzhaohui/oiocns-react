import React, { useMemo, useState } from 'react';
import './index.less';
import { IActivity, IBelong, ITarget } from '@/ts/core';
import Banner from '../WorkBench/components/Banner';
import { Empty, Space } from 'antd';
import Dynamic from './dynamic';
import Infomation from './infomation';

interface PortalPageProps {
  target: ITarget;
  activity: IActivity;
  space: IBelong;
}
enum TabType {
  Dynamic = '动态',
  Mall = '商城',
  Information = '资讯',
}
const tabs = [TabType.Dynamic, TabType.Mall, TabType.Information];

const PortalPage: React.FC<PortalPageProps> = ({ target, space, activity }) => {
  const [selected, setSelected] = useState<TabType>(TabType.Dynamic);

  const tabContent = useMemo(() => {
    switch (selected) {
      case TabType.Mall:
        return <Empty description={'商城暂无数据'} />;
      case TabType.Information:
        return <Infomation />;
      case TabType.Dynamic:
      default:
        return <Dynamic activity={activity} />;
    }
  }, [selected]);

  return (
    <div className="workbench-content portal-page">
      <Banner space={space}></Banner>
      <Space direction="horizontal" size={10}>
        {tabs.map((item, idx) => (
          <a
            key={idx}
            onClick={() => setSelected(item)}
            className={`navbar-item ${selected === item ? 'navbar-item_selected' : ''}`}>
            <span className="navbar-item-text">{item}</span>
          </a>
        ))}
      </Space>
      <div className="portal-page-body">{tabContent}</div>
    </div>
  );
};

export default PortalPage;
