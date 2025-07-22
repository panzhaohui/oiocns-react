import React, { useEffect, useState } from 'react';
import { ISession, TargetType } from '@/ts/core';
import PreviewLayout from '../layout';
import SessionItem from './content';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { Spin } from 'antd';
const SessionBody = ({
  session,
  relation,
  setting,
  height,
}: {
  height?: string;
  session: ISession;
  relation?: boolean;
  setting?: boolean;
}) => {
  const [actions, setActions] = useState<{ key: string; label: string }[]>([]);
  const [bodyType, setBodyType] = useState('');
  const [loaded] = useAsyncLoad(async () => {
    if (session.target.members.length < 30) {
      await session.target.loadMembers(false);
    }
  }, [session.target]);
  useEffect(() => {
    const newActions = [
      {
        key: 'activity',
        label: '动态',
      },
    ];
    if (session.id === session.target.id) {
      newActions.push({
        key: 'store',
        label: '数据',
      });
      if (
        session.target.hasRelationAuth() ||
        session.target.typeName !== TargetType.Storage
      ) {
        newActions.push({
          key: 'relation',
          label: '关系',
        });
        if (relation) {
          setBodyType('relation');
        }
      }
    }
    if (session.target.typeName === TargetType.Agent) {
      newActions.push({
        key: 'customer',
        label: '客户',
      });
    }
    if (
      session.isMyChat &&
      (session.target.typeName !== TargetType.Storage || session.target.hasRelationAuth())
    ) {
      newActions.unshift({
        key: 'chat',
        label: '沟通',
      });
      if (relation !== true) {
        setBodyType('chat');
      }
    }
    if (session.typeName !== TargetType.Agent) {
      newActions.push({
        key: 'setting',
        label: '设置',
      });
    }
    setBodyType((pre) => (pre === '' ? 'activity' : pre));
    if (setting) {
      setBodyType('setting');
    }
    setActions(newActions);
  }, [session]);

  return (
    <PreviewLayout
      height={height}
      entity={session}
      actions={actions}
      selectKey={bodyType}
      onActionChanged={(key) => {
        setBodyType(key as string);
      }}
      number={session.memberCount}>
      <Spin spinning={!loaded} tip="加载中...">
        {loaded && <SessionItem bodyType={bodyType} session={session} /> }
      </Spin>
    </PreviewLayout>
  );
};
export default SessionBody;
