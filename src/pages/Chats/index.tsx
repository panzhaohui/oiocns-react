import ChatContentView from '@/components/DataPreview/session/ChatContentView';
import AppLayout from '@/components/MainLayout/appLayout';
import React from 'react';

/** 沟通-通讯录 */
const ChatContent: React.FC = () => {
  
  return (
    <AppLayout previewFlag={'chat'}>
        <ChatContentView />
    </AppLayout>
  )
};
export default ChatContent;
