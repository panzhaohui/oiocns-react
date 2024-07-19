import React, { useRef, useState } from 'react';
import orgCtrl from '@/ts/controller';
import { IPageTemplate } from '@/ts/core/thing/standard/page';
import { message, Button, Menu } from 'antd';
import { ViewerHost } from '@/executor/open/page/view/ViewerHost';
import ViewerManager from '@/executor/open/page/view/ViewerManager';
import { getResouces } from '@/config/location';
import { generateUuid } from '@/utils/excel';
import { useFlagCmdEmitter } from '@/hooks/useCtrlUpdate';
import HeadNav from './headNav';

const resource = getResouces();
const hostname = window.location.hostname;

interface NavigationItem {
  key: string;
  label: string;
  backgroundImageUrl: string;
  type: string;
  component: any;
}
const allPages: NavigationItem[] = [
  {
    key: 'workbench',
    label: '工作台',
    type: 'inner',
    backgroundImageUrl: `/img/${resource.location}/banner/workbench.png`,
    component: React.lazy(() => import('../Content/WorkBench/index')),
  },
  {
    key: 'activity',
    label: '动态',
    type: 'inner',
    backgroundImageUrl: `/img/${resource.location}/banner/groupactivity.png`,
    component: React.lazy(() => import('../Content/Activity/index')),
  },
];
if (
  hostname.startsWith('asset') ||
  hostname.startsWith('assetcloud') ||
  hostname.startsWith('localhost')
) {
  allPages.push({
    key: 'assetmodule',
    label: '资产管理',
    type: 'inner',
    backgroundImageUrl: `/img/${resource.location}/banner/assetmodule.png`,
    component: React.lazy(() => import('../Content/AssetModule/index')),
  });
}
const NavigationBar: React.FC = () => {
  const [configOpen, setConfigOpen] = useState(false);
  const [selectFiles, setselectFiles] = useState<IPageTemplate[]>([]);
  const [currentTag, setCurrentTag] = useState('全部');
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [pages, setPages] = useState<any[]>([...allPages]);

  const mapping = (item: any) => {
    const navigation: NavigationItem = {
      key: generateUuid(),
      label: item.name,
      backgroundImageUrl: '',
      type: 'page',
      component: <ViewerHost ctx={{ view: new ViewerManager(item) }} />,
    };
    return navigation;
  };
  const getPages = async () => {
    let res: any[] = (await orgCtrl.user.cacheObj.get('publicpage', true)) || [];
    let showList = res.filter((item: any) => item.isShow === true);
    showList.forEach((item) => {
      item.backgroundImageUrl = `/img/${resource.location}/banner/assetmodule.png`;
      item.component = React.lazy(() => import('../Content/AssetModule/index'));
    });
    return showList;
  };
  useFlagCmdEmitter('pages', async () => {
    const arr = await orgCtrl.loadPages();
    setPages([
      ...allPages,
      ...arr.filter((item) => item.cache.tags?.includes('常用')).map(mapping),
      ...(await getPages()),
    ]);
  });

  const navRef = useRef(null);
  const setIsShowNav = (bol: boolean) => {
    navRef.current && navRef.current.showHideModal(true);
  };
  const changePage = async () => {
    const arr = await orgCtrl.loadPages();
    setPages([
      ...allPages,
      ...arr.filter((item) => item.cache.tags?.includes('常用')).map(mapping),
      ...(await getPages()),
    ]);
  };
  const getTabItems = () => {
    return pages.map((it) => {
      return {
        ...it,
        children:
          it.type == 'page'
            ? it.component
            : React.createElement(it.component, {
                onChange: () => {
                  changePage();
                },
              }),
      };
    });
  };
  const pagesMap = pages.reduce((acc, page) => {
    acc[page.key] = page.label;
    return acc;
  }, {});

  const menuItems = Object.keys(pagesMap).map((key) => ({
    key,
    label: pagesMap[key],
    onClick: () => changePage(),
  }));
  const menu = (
    <Menu
      mode="vertical"
      triggerSubMenuAction="hover"
      selectedKeys={selectedKeys}
      items={menuItems}
    />
  );
  const regularNavigation = (
    <>
      <div className="nav-content">{menu}</div>
      <Button
        block
        style={{ marginTop: '8px' }}
        onClick={() => {
          setConfigOpen(true);
        }}>
        更多菜单
      </Button>
    </>
  );

  return (
    <div className={`budget-navigationBar`}>
      {regularNavigation}
      <HeadNav
        ref={navRef}
        list={allPages}
        onChange={() => {
          changePage();
        }}
      />
    </div>
  );
};

export default NavigationBar;
