import orgCtrl from '@/ts/controller';
import { ISession, ITarget } from '@/ts/core';
import { orgAuth } from '@/ts/core/public/consts';
import { ProFormLayoutType } from '@ant-design/pro-components';
import { Button, Card, Modal, Space, message } from 'antd';
import React, { useCallback } from 'react';
import HomeSetting from '../common/homeSetting';
import PublicInfo from './publicInfo';
import OrderHandler from './orderHandler';
import ModelSetting from '../common/modelSetting';

interface IProps {
  target: ITarget;
  session: ISession;
  layoutType?: ProFormLayoutType;
}

const UnitSetting: React.FC<IProps> = ({ target, session, ...other }: IProps) => {
  const openConfirm = useCallback(() => {
    Modal.confirm({
      okText: '确认',
      cancelText: '取消',
      title: '删除询问框',
      content: (
        <div style={{ fontSize: 16 }}>
          确认要彻底删除{target.typeName}[{target.name}]吗?
        </div>
      ),
      onOk: async () => {
        try {
          const success = await target.hardDelete();
          if (success) {
            orgCtrl.changCallback();
          }
        } catch (error) {
          message.error(error instanceof Error ? error.message : String(error));
        }
      },
    });
  }, []);
  return (
    <div>
      <Space direction="vertical" size="middle" style={{ display: 'flex' }}>
        {/* 公开信息 */}
        <PublicInfo target={target} {...other} readonly={true} />
        {/** 模型设置 */}
        <ModelSetting target={target} />
        {/* 门户设置*/}
        <HomeSetting session={session} target={target.space} {...other} />
        {target.hasAuthoritys([orgAuth.SuperAuthId]) && (
          <>
            <OrderHandler target={target} />
            <Card title="注销信息">
              <Button danger onClick={openConfirm}>
                删除{target.typeName}
              </Button>
            </Card>
          </>
        )}
      </Space>
    </div>
  );
};

export default UnitSetting;
