import React, { useEffect, useState } from 'react';
import './index.less';
import { IActivity, IBelong, ITarget, IView } from '@/ts/core';
import Banner from '../WorkBench/components/Banner';
import { Space } from 'antd';
import { ViewerHost } from '@/executor/open/page/view/ViewerHost';
import ViewerManager from '@/executor/open/page/view/ViewerManager';
import { AuthApps } from '@/ts/core/public/consts';
import { schema } from '@/ts/base';
import { DashboardTemplateHomeView } from '@/executor/open/dashboardTemplate';
import LedgerForm from '@/executor/open/view/ledger/LedgerForm';
import { TotalView } from '@/ts/core/thing/standard/view/totalView';
import FormView from '@/executor/open/form';

interface PortalPageProps {
  target: ITarget;
  activity: IActivity;
  space: IBelong;
}
//首页网站
const PortalPage: React.FC<PortalPageProps> = ({ target, space }) => {
  const [selected, setSelected] = useState<any>();
  const publicTemplateColl = target.resource.genColl('-public-home-template');
  const [templates, setTemplates] = React.useState<schema.XCommon[]>([]);

  useEffect(() => {
    publicTemplateColl
      .loadSpace({
        options: {
          match: {
            isDeleted: false,
          },
        },
      })
      .then((res) => {
        if (res.length > 0) {
          loadTemps(res as unknown as schema.XCommon[]);
        }
      });
  }, [target]);

  const loadTemps = async (commons: schema.XCommon[]) => {
    let files: any[] = [];

    for (const item of commons) {
      const target2 = target.targets.find(
        (i) => i.id === item.targetId && i.spaceId === item.spaceId,
      );
      if (!target2) continue;
      const file: any = await target2.directory.searchComment(item);
      if (file) {
        const isShow = AuthApps.includes(file.typeName) ? file.isAuth : true;
        if (isShow) {
          if (!file.groupTags.includes('已删除')) {
            files.push({ ...item, template: file });
          }
        }
      }
    }

    console.log('files', files);

    setTemplates([...files]);
    setSelected(files[0]);
  };

  const renderEntity = (entity: any) => {
    switch (entity.typeName) {
      case '页面模板':
        return (
          <ViewerHost
            ctx={{
              view: new ViewerManager(selected.template),
            }}
          />
        );
      case '视图':
        if (entity.groupTags.includes('图表视图')) {
          return <DashboardTemplateHomeView current={entity as any} />;
        } else if (entity instanceof TotalView) {
          return (
            <LedgerForm
              isFull={false}
              current={entity as IView}
              form={entity.metadata as any}
              directory={entity.directory}
            />
          );
        } else {
          return (
            <FormView
              form={entity.metadata}
              directory={entity.directory}
              isMemberView={false}
            />
          );
        }
      default:
        return <>无</>;
    }
  };

  return (
    <div className="workbench-content portal-page">
      <Banner space={space} bannerkey="webSite" />
      <Space direction="horizontal" size={10}>
        {templates.map((item, idx) => (
          <a
            key={idx}
            onClick={() => setSelected(item)}
            className={`navbar-item ${
              selected.id === item.id ? 'navbar-item_selected' : ''
            }`}>
            <span className="navbar-item-text">{item.name}</span>
          </a>
        ))}
      </Space>
      <div className="portal-page-body">
        {selected?.id && renderEntity(selected.template as unknown as schema.XCommon)}
      </div>
    </div>
  );
};

export default PortalPage;
