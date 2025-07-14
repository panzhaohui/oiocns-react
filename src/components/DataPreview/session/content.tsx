import React from 'react';
import { IAgent, IBelong, ISession, TargetType } from '@/ts/core';
import TargetsActivity from '@/components/TargetActivity';
import ChatBody from './chat';
import Setting from './setting';
import WorkBench from './WorkBench';
import PortalPage from './portal';
import OnlineInfo from './online';
import Directory from '@/components/Directory';
import Data from './store';
import FileIndex from './File';
import { RenderMemberDirectory, RenderCustomerDirectory } from './member';
import SelectSetting from './selectSetting';

const SessionItem = ({
  session,
  bodyType,
  height,
}: {
  session: ISession;
  bodyType: string;
  height?: string;
}) => {
  switch (bodyType) {
    case 'online':
      return <OnlineInfo key={session.target.key} space={session.target.space} />;
    case 'chat':
      return <ChatBody key={session.target.key} chat={session} filter={''} />;
    case 'activity':
      return <TargetsActivity activity={session.activity} height={'100%'} />;
    case 'data':
      return (
        <Data key={session.target.key} session={session} height={'calc(100% - 52px)'} />
      );
    case 'store':
      return <Directory key={session.target.key} root={session.target.directory} />;
    case 'file':
      return <FileIndex key={session.target.key} target={session.target} />;
    case 'customer':
      if (session.target.typeName === TargetType.Agent) {
        return (
          <RenderCustomerDirectory agent={session.target as IAgent} height={height} />
        );
      }
    case 'relation':
      return <RenderMemberDirectory target={session.target} height={height} />;
    case 'setting':
      return <Setting target={session.target} session={session} />;
    case 'selectsetting':
      return <SelectSetting space={session.target.space} />;
    case 'bench':
      return <WorkBench space={session.target as IBelong} />;
    case 'home':
      return (
        <PortalPage
          key={session.target.key}
          target={session.target}
          activity={session.activity}
        />
      );
    default:
      return <></>;
  }
};
export default SessionItem;
