import React, { useState } from 'react';
import { Card, Col, Divider, Form, Radio } from 'antd';
import cls from './index.module.less';
import { WorkNodeDisplayModel } from '@/utils/work';
import { SelectBox } from 'devextreme-react';

interface IProps {
  current: WorkNodeDisplayModel;
}

const BackPolicy: React.FC<IProps> = (props) => {
  const [radioValue, setRadioValue] = useState<number>(1);
  return (
    <Card
      type="inner"
      title={
        <div>
          <Divider type="vertical" className={cls['divider']} />
          <span>退回策略</span>
        </div>
      }
      className={cls[`card-info`]}
      bodyStyle={{ padding: '12px' }}>
      <div className={cls['roval-node-select']}>
        <Col className={cls['roval-node-select-col']}></Col>
        <Radio.Group
          onChange={(e) => {
            if (e.target.value == 1) {
              props.current.num = 0;
            } else {
              props.current.num = 1;
            }
            setRadioValue(e.target.value);
          }}
          style={{ paddingBottom: '10px' }}
          value={radioValue}>
          <Radio value={1} style={{ width: '100%' }}>
            退回至上一级
          </Radio>
          <Radio value={2}>退回至指定审批节点</Radio>
        </Radio.Group>
        {radioValue === 2 && (
          <Form.Item label="选择审批节点">
            <SelectBox />
          </Form.Item>
        )}
      </div>
    </Card>
  );
};
export default BackPolicy;
