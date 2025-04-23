import React from 'react';
import { ISession, ITarget } from '@/ts/core';
import './index.less';
import PublicInfo from '../unitSetting/publicInfo';
import WebSite from './webSite';
import PageInfo from './page';
import ModelSetting from '../common/modelSetting';

interface IProps {
  target: ITarget;
  session: ISession;
}
const TargetSetting: React.FC<IProps> = ({ target, ...other }) => {
  const list = ['公开信息', '主题设置', '页面设置', '首页网站', '工作台设置', '模型设置'];
  const [selected, setSelected] = React.useState<string>('公开信息');

  const renderContent = (name: string) => {
    switch (name) {
      case '公开信息':
        return <PublicInfo target={target} {...other} readonly={true} />;
      case '首页网站':
        return <WebSite target={target} {...other} />;
      case '页面设置':
        return <PageInfo target={target} {...other} />;
      case '模型设置':
        return <ModelSetting target={target} />;
      default:
        return <></>;
      // return <Empty style={{ marginTop: 100 }} description={name + '暂未启用'} />;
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
      <main className="setting-content">{list.map((item) => renderContent(item))}</main>
    </div>
  );
};
export default TargetSetting;
