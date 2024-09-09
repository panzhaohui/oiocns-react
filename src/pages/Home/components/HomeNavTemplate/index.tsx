import React, { useState, useEffect } from 'react';
import { Tag, Space } from 'antd';
import orgCtrl from '@/ts/controller';
import { getResouces } from '@/config/location';
import cls from './index.module.less';
import { NavigationItem } from '../types';
import { IMallTemplate } from '@/ts/core/thing/standard/page/mallTemplate';
import { MallTemplate } from '@/executor/open/mallTemplate/pages';
import AssetModule from '../Content/AssetModule/index';
import DictFormView from '@/executor/open/view/form';

const resource = getResouces();

const allPages: NavigationItem[] = [
  {
    key: 'workbench',
    name: '工作台',
    type: 'inner',
    backgroundImageUrl: `/img/${resource.location}/banner/workbench.png`,
    component: React.lazy(() => import('../Content/WorkBench/index')),
    readonly: true,
  },
  {
    key: 'activity',
    name: '动态',
    type: 'inner',
    backgroundImageUrl: `/img/${resource.location}/banner/groupactivity.png`,
    component: React.lazy(() => import('../Content/Activity/index')),
    readonly: true,
  },
];
const HomeNavTemplate: React.FC = () => {
  const [headData, setHeadData] = useState<any>([]);
  const [loading, setLoading] = useState(false);
  const [activeNav, setActiveNav] = useState<any>();
  useEffect(() => {
    initPage();
    orgCtrl.home.current.cacheObj.subscribe('homeConfig', async (res) => {
      setHeadData([...getTabItems(allPages), ...(await orgCtrl.home.getTops(res))]);
    });
  }, []);

  const initPage = async () => {
    let res = await orgCtrl.home.getTops();
    setHeadData([...getTabItems(allPages), ...res]);
    setLoading(true);
  };
  const getTabItems = (page: any = headData) => {
    return page.map((it: any) => {
      return {
        ...it,
        children:
          it.type == '5' || it.type == '6'
            ? it.component
            : React.createElement(it.component, {
                onChange: () => {
                  initPage();
                },
              }),
      };
    });
  };

  const onTagClick = (item: any, index: number) => {
    const typeName = item.metadata?.typeName;
    if (typeName) {
      let data = <></>
      switch (typeName) {
        case '应用':
          data = (
            <AssetModule
              key={item.key}
              onChange={initPage}
              selectXApp={item}></AssetModule>
          );
          break;
        case '商城模板':
          data = <MallTemplate current={item as IMallTemplate} />;
          break;
        case '视图':
          data = <DictFormView form={item.metadata} directory={item.directory} finished={()=>{}} />;
          break;
      }
      headData[index] = item;
      setHeadData(headData);
      setActiveNav({
        name: item.name,
        children: data,
        id: item.metadata.id,
      });
    } else {
      setActiveNav(item);
    }
  };
  const onClose = async (item: any) => {
    await orgCtrl.home.switchTops(item.id);
    if (activeNav?.id && activeNav?.id === item.metadata.id) {
      setActiveNav(headData[0]);
    }
  };

  return loading ? (
    <>
      <div className={cls.homeNavTemplate}>
        <Space size={8} className={cls.homeNavTag}>
          {headData.map((item: NavigationItem, index: number) => {
            const props =
              (!activeNav && index === 0) || item.name === activeNav?.name
                ? { color: '#366EF4' }
                : {};
            return (
              <Tag
                key={item.name}
                closable={
                  item.readonly ? !item.readonly : orgCtrl.home.current.hasSuperAuth()
                }
                {...props}
                onClick={onTagClick.bind(this, item, index)}
                onClose={onClose.bind(this, item)}>
                {item.name}
              </Tag>
            );
          })}
        </Space>
      </div>
      <div>{activeNav?.children || headData[0]?.children}</div>
    </>
  ) : (
    <></>
  );
};

export default HomeNavTemplate;
