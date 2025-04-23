import React, { useEffect, useState } from 'react';
import './index.less';
import { IActivity, IBelong, ITarget } from '@/ts/core';
import Banner from '../WorkBench/components/Banner';
import { Space } from 'antd';

import { ViewerHost } from '@/executor/open/page/view/ViewerHost';
import ViewerManager from '@/executor/open/page/view/ViewerManager';
import { AuthApps } from '@/ts/core/public/consts';
import { schema } from '@/ts/base';

interface PortalPageProps {
  target: ITarget;
  activity: IActivity;
  space: IBelong;
}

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
      const file: any = await target.directory.searchComment(item);
      if (file) {
        const isShow = AuthApps.includes(file.typeName) ? file.isAuth : true;
        if (isShow) {
          if (!file.groupTags.includes('已删除')) {
            files.push({ ...item, template: file });
          }
        }
      }
    }
    setTemplates([...files]);
    setSelected(files[0]);
  };

  return (
    <div className="workbench-content portal-page">
      <Banner space={space}></Banner>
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
        {selected?.id && (
          <ViewerHost
            ctx={{
              view: new ViewerManager(selected.template),
            }}
          />
        )}
      </div>
    </div>
  );
};

export default PortalPage;
