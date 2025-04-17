import React from 'react';
import RenderOperate from './components/RenderOperate';
import DataInfo from './components/DataInfo';
import Banner from './components/Banner';
import cls from './index.module.less';
import ContentCard from './components/card';
import orgCtrl from '@/ts/controller';
import MatterInfo from './components/MatterInfo';
import { IBelong, ICompany } from '@/ts/core';

// 工作台
const WorkBenchView: React.FC<{ space: IBelong }> = ({ space }) => {
  return (
    <div className="workbench-content">
      <Banner space={space}></Banner>
      <RenderOperate />
      {!orgCtrl.home.isUser && <MatterInfo company={space as ICompany} />}
      <ContentCard space={space} />
      {space.hasDataAuth() && <DataInfo space={space} />}
      <div className="cardGroup">
        <div className={cls['flex-space']}></div>
      </div>
    </div>
  );
};

export default WorkBenchView;
