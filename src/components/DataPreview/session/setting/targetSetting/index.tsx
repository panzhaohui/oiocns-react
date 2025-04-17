import React from 'react';
import { ISession, ITarget } from '@/ts/core';
import './index.less';
import PublicInfo from '../unitSetting/publicInfo';
import WebSite from './webSite';
import { Empty } from 'antd';

interface IProps {
  target: ITarget;
  session: ISession;
}
const TargetSetting: React.FC<IProps> = ({ target, ...other }) => {
  const list = ['公开信息', '主题设置', '门户网页设置', '页面设置', '工作台设置'];
  const [selected, setSelected] = React.useState<string>('主页信息');

  const renderContent = () => {
    switch (selected) {
      case '公开信息':
        return <PublicInfo target={target} {...other} readonly={true} />;
      case '门户网页设置':
        return <WebSite target={target} {...other} />;
      default:
        return <Empty style={{ marginTop: 100 }} description={selected + '暂未启用'} />;
    }
  };
  //左右布局
  return (
    <div className="setting-container">
      <aside className="setting-aside">
        <ul className="setting-aside-list">
          {list.map((item) => (
            <li
              key={item}
              className={`setting-aside-list-item ${selected === item ? 'active' : ''}`}
              onClick={() => setSelected(item)}>
              {item}
            </li>
          ))}
        </ul>
      </aside>
      <main className="setting-content">{renderContent()}</main>
    </div>
  );
};
export default TargetSetting;
