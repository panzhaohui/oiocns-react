import React, { useEffect, useState } from 'react';
import { Card, Col, Divider, Radio } from 'antd';
import cls from './index.module.less';
import { loadParentApprovalNode, WorkNodeDisplayModel } from '@/utils/work';
import { SelectBox } from 'devextreme-react';
import { IWork } from '@/ts/core';

interface IProps {
  work: IWork;
  currentNode: WorkNodeDisplayModel;
  rootNode: WorkNodeDisplayModel;
}

const BackPolicy: React.FC<IProps> = (props) => {
  const [radioValue, setRadioValue] = useState<number>();
  const [backDestCode, setBackDestCode] = useState<string>();
  useEffect(() => {
    setRadioValue(
      props.currentNode.backPolicy?.destCode &&
        props.currentNode.backPolicy?.destCode != ''
        ? 2
        : 1,
    );
    setBackDestCode(props.currentNode.backPolicy.destCode);
  }, [props.currentNode]);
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
              props.currentNode.num = 0;
            } else {
              props.currentNode.num = 1;
            }
            setRadioValue(e.target.value);
          }}
          style={{ paddingBottom: '10px' }}
          value={radioValue}>
          <Radio
            value={1}
            style={{ width: '100%', fontSize: 15 }}
            onChange={() => {
              props.currentNode.backPolicy.destCode = '';
            }}>
            退回至上一级
          </Radio>
          <Radio value={2} style={{ width: '100%', fontSize: 15 }}>
            退回至指定审批节点
          </Radio>
        </Radio.Group>
        {radioValue === 2 && (
          <>
            <SelectBox
              label="选择审批节点*"
              labelMode="static"
              valueExpr={'value'}
              displayExpr={'text'}
              defaultValue={backDestCode}
              onValueChanged={(e) => {
                props.currentNode.backPolicy.destCode = e.value;
                setBackDestCode(e.value);
              }}
              dataSource={loadParentApprovalNode(props.currentNode.code, props.rootNode)
                .filter((a) => a.code !== props.currentNode.code)
                .map((a) => {
                  return {
                    text: a.name,
                    value: a.code,
                  };
                })}
            />
            <SelectBox
              label="重新修改后是否直接跳转至该节点"
              labelMode="static"
              valueExpr={'value'}
              defaultValue={props.currentNode.backPolicy?.skipBetween}
              displayExpr={'text'}
              dataSource={[
                { text: '是', value: true },
                { text: '否', value: false },
              ]}
              onValueChanged={(e) => {
                props.currentNode.backPolicy.skipBetween = e.value;
              }}
            />
          </>
        )}
      </div>
    </Card>
  );
};
export default BackPolicy;
