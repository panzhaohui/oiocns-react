import ChatContentView from '@/components/DataPreview/session/ChatContentView';
import AppLayout from '@/components/MainLayout/appLayout';
import { IBelong } from '@/utils/excel';
import React, { useEffect } from 'react';

/** 沟通-通讯录 */
const ChatContent: React.FC<{ space: IBelong }> = ({ space }) => {
  const [target, setTarget] = React.useState<IBelong>(space);
  useEffect(() => {
    setTarget(space);
  }, [space]);
  return (
    <AppLayout previewFlag={'chat'} previewHeight={'calc(100vh - 80px)'}>
      <div className="task-viewer" style={{ height: 'calc(100vh - 80px)' }}>
        <ChatContentView target={target} />
      </div>
    </AppLayout>
  );
};
export default ChatContent;
