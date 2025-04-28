import React, { useEffect } from 'react';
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
  const list = [
    { label: '公开信息', id: 'publicInfo' },
    { label: '主题设置', id: 'themeSetting' },
    { label: '页面设置', id: 'pageSetting' },
    { label: '首页网站', id: 'webSite' },
    { label: '工作台设置', id: 'workbench' },
    { label: '模型设置', id: 'modalSetting' },
  ];
  const [selected, setSelected] = React.useState<{ id: string; label: string }>({
    label: '公开信息',
    id: 'publicInfo',
  });

  const renderContent = (item: { id: string; label: string }) => {
    switch (item.label) {
      case '公开信息':
        return <PublicInfo id={item.id} target={target} {...other} readonly={true} />;
      case '首页网站':
        return <WebSite id={item.id} target={target} {...other} />;
      case '页面设置':
        return <PageInfo id={item.id} target={target} {...other} />;
      case '模型设置':
        return <ModelSetting id={item.id} target={target} />;
      default:
        return <></>;
      // return <Empty style={{ marginTop: 100 }} description={name + '暂未启用'} />;
    }
  };
  function scrollToElement(elementId: string): void {
    const element = document.getElementById(elementId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    } else {
      console.warn(`Element with ID "${elementId}" not found.`);
    }
  }
  useEffect(() => {
    //ModalSetting
    scrollToElement(selected.id);
  }, [selected]);
  //左右布局
  return (
    <div className="setting-container">
      <aside className="setting-aside">
        <ul className="setting-aside-list">
          {list.map((item) => (
            <li
              key={item.id}
              className={`setting-aside-list-item ${
                selected.id === item.id ? 'active' : ''
              }`}
              onClick={() => setSelected(item)}>
              {item.label}
            </li>
          ))}
        </ul>
      </aside>
      <main className="setting-content">{list.map((item) => renderContent(item))}</main>
    </div>
  );
};
export default TargetSetting;
