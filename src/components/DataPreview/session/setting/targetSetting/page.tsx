import React, { useEffect } from 'react';
import { Card, Switch } from 'antd';
import { ISession, ITarget } from '@/ts/core';
import orgCtrl from '@/ts/controller';
import './index.less';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
interface IProps {
  target: ITarget;
  session: ISession;
}
const WebPage: React.FC<IProps> = ({ target, session }) => {
  const [commons, setCommons] = React.useState<any[]>([]);
  useEffect(() => {
    orgCtrl.home.loadCommons(target as any).then((res) => {
      setCommons([...res]);
    });
  }, [target]);
  // 序号 栏目名称 展示模板 页面模板 备注
  const defaultPage = [
    { text: '首页', icon: 'homebar/home', count: 0, bodyType: 'home' },
    { text: '工作台', icon: 'homebar/bench', count: 0, bodyType: 'bench' },
    { text: '消息', icon: 'homebar/chat', count: 0, bodyType: 'chat' },
    { text: '动态', icon: 'homebar/activity', count: 0, bodyType: 'activity' },
    { text: '文件', icon: 'homebar/store', count: 0, bodyType: 'store' },
    { text: '成员', icon: 'homebar/relation', count: 0, bodyType: 'relation' },
    { text: '智能体', icon: 'homebar/smartAuto', count: 0, bodyType: 'smart' },
  ];

  const renderPageItem = (item: any) => {
    return (
      <div className="page-item">
        <OrgIcons size={18} type={item.icon} notAvatar />
        <span className="page-item-text">{item.text}</span>
        <Switch className="page-item-switch" size="small" defaultChecked />
      </div>
    );
  };
  const renderSystemItem = (item: any) => {
    return (
      <div className="page-item">
        <EntityIcon entity={item.metadata} size={20} disableInfo showName />
      </div>
    );
  };
  return (
    <>
      <Card
        title="页面设置"
        className="setting-card"
        size="small"
        extra={<span>可在下方编辑是否展示</span>}>
        <ul className="page-card">
          <li className="card-title">默认页面</li>
          <li className="card-content">
            {defaultPage.map((item) => renderPageItem(item))}
          </li>
        </ul>
        <ul className="page-card">
          <li className="card-title">常用页面</li>
          <li className="card-content">
            {commons.map((item) => renderSystemItem(item))}
          </li>
        </ul>
      </Card>
    </>
  );
};

export default WebPage;
