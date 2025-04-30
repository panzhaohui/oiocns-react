//工具栏设置

import { ITarget } from '@/ts/core';
import { Card, Radio } from 'antd';
import React, { useEffect, useState } from 'react';
interface IProps {
  target: ITarget;
  id: string;
}
const Toolbar: React.FC<IProps> = ({ target, id }) => {
  const [toolBarPosition, setToolBarPosition] = useState<'left' | 'top'>('left');
  const hasRelationAuth = target.hasRelationAuth();
  useEffect(() => {
    target.user.getToolBarPosition().then((position: any) => {
      setToolBarPosition(position);
    });
  }, [target]);
  return (
    <Card
      title="工具栏设置"
      id={id}
      className="setting-card"
      size="small"
      extra={<span>可在下方编辑展示形式</span>}>
      <ul className="page-card">
        <li className="card-title">主题色</li>
      </ul>
      <ul className="page-card">
        <li className="card-title">布局设置</li>
        <Radio.Group
          disabled={!hasRelationAuth}
          onChange={(e) => {
            setToolBarPosition(e.target.value);
            target.user.changeToolBarPosition(e.target.value);
          }}
          value={toolBarPosition}>
          <Radio value={'left'}>侧边</Radio>
          <Radio value={'top'}>顶部</Radio>
        </Radio.Group>
      </ul>
    </Card>
  );
};

export default Toolbar;
