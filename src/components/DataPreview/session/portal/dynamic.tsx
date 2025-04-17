import TargetActivity from '@/components/TargetActivity';
import { IActivity } from '@/ts/core';
import React, { useState } from 'react';
import { Empty, Tabs } from 'antd';
import './index.less';

interface DynamicProps {
  activity: IActivity;
}

const Dynamic: React.FC<DynamicProps> = ({ activity }) => {
  const [selected, setSelected] = useState<string>('关注');
  return (
    <div className="full-page dynamic-page">
      <div className="page-left">
        <TargetActivity height={500} showTitle={false} activity={activity} />
      </div>
      <div className="page-right">
        <Tabs
          defaultActiveKey={selected}
          size="large"
          type="card"
          onChange={(key) => setSelected(key)}
          items={[
            {
              label: `推荐`,
              key: '1',
              children: <Empty style={{ height: '100%' }} description={'暂无推荐'} />,
            },
            {
              label: `关注`,
              key: '2',
              children: <Empty style={{ height: '100%' }} description={'暂无关注'} />,
            },
          ]}
        />
      </div>
    </div>
  );
};

export default Dynamic;
