import React from 'react';
import RenderOperate from './components/RenderOperate';
import DataInfo from './components/DataInfo';
import Banner from './components/Banner';
import cls from './index.module.less';
import ContentCard from './components/card';
import { IBelong, ICompany, TargetType } from '@/ts/core';
import TodoTable from './components/toDoList/TodoTable';
import TargetActivityNew from './components/dynamics/Dynamics';
import { Card, Space } from 'antd';
import MatterInfo from './components/MatterInfo/newMatterinfo';
import MemberStatsCard from './components/Member/MemberStats';

// 工作台
const WorkBenchView: React.FC<{ space: IBelong }> = ({ space }) => {
  console.log(space);
  return (
    space.typeName == '人员' ? (
      <div className={cls['workbench-content']}>
        <Banner space={space}></Banner>
        <div className={cls['content-module-1']}>
          <div style={{ flex: '0 0 66%', minHeight: '400px', maxHeight: '30%', display: 'flex', flexDirection: 'column', marginTop: '20px' }}>
            <RenderOperate />
            <div style={{marginTop: '20px'}}>
              <MemberStatsCard space={space}></MemberStatsCard>
            </div>
          </div>
          {(
            <div style={{ flex: '0 0 33%', minHeight: '400px', maxHeight: '30%', display: 'flex', marginTop: '20px' }}>
              <TodoTable target={space.targets[0]}></TodoTable>
            </div>
          )}
        </div>
        <ContentCard space={space} />
        <div className="cardGroup">
          <div className={cls['flex-space']}></div>
        </div>
      </div>
    ) : (
      <div className="workbench-content">
      <Banner space={space}></Banner>
      {space.typeName != TargetType.Person && <MatterInfo company={space as ICompany} />}

      <div className={cls['content-module-1']}>
        {(
          <div style={{ flex: '0 0 66%', minHeight: '390px', maxHeight: '30%', display: 'flex', marginBottom: '10px' }}> 
            {/* <MatterInfo company={space as ICompany} /> */}
            <TodoTable target={space.targets[0]}></TodoTable>
          </div>
        )}
        <div style={{ flex: '0 0 33%', minHeight: '380px', maxHeight: '30%', display: 'flex' }}> 
          <RenderOperate />
        </div>
      </div>
      <div className={cls['content-module-2']}>
        <div style={{ flex: '0 0 66%', minHeight: '350px',height: '100%', display: 'flex', flexDirection: 'column' }}> 
          <TargetActivityNew height={'300px'} activity={space.targets[0].session.activity} ></TargetActivityNew>
          <div style={{marginTop: '10px'}}>
            <MemberStatsCard space={space}></MemberStatsCard>
          </div>
          
        </div>
        <div style={{ flex: '0 0 33%', minHeight: '350px', display: 'flex' }}> 
          { <DataInfo space={space} />}
        </div>
      </div>
      <ContentCard space={space} />
      <div className="cardGroup">
        <div className={cls['flex-space']}></div>
      </div>
    </div>)
  )
};

export default WorkBenchView;
