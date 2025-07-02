import Directory from '@/components/Directory';
import useTimeoutHanlder from '@/hooks/useTimeoutHanlder';
import orgCtrl from '@/ts/controller';
import { IFile, ISession, ITarget } from '@/ts/core';
import { Button, Layout } from 'antd';
import { Resizable } from 'devextreme-react';
import React, { useEffect, useState } from 'react';
import { ImUndo2 } from 'react-icons/im';

import DirectoryViewer from '@/components/Directory/views';
import useStorage from '@/hooks/useStorage';

const { Content, Sider } = Layout;

interface IProps {
  session: ISession;
  height:string
}
// 数据
const StoreDirectory: React.FC<IProps> = ({ session, height = '100%' }) => {
  const [mainWidth, setMainWidth] = useStorage<string | number>('mainWidth', '40%');
  const [current, setCurrent] = useState<ITarget | 'disk'>('disk');
  const [currentTag, setCurrentTag] = useState('全部');
  const [focusFile, setFocusFile] = useState<IFile>();
  const [content, setContent] = useState<IFile[]>([]);
  const [submitHanlder, clearHanlder] = useTimeoutHanlder();

  useEffect(() => {
    if (content.length > 0) {
      setFocusFile(content[0]);
    }
  }, [content]);

  useEffect(() => {
    setContent(getTargetContent(session.target.key));
  }, [session]);

  useEffect(() => {
    setCurrentTag('全部');
    if (current === 'disk') {
      setContent(getTargetContent(session.target.key));
    } else {
      const updateContent = () => {
        if (current.typeName === '单位') {
          return setContent(getTargetContent(current.key));
        }
        return setContent(current.content());
      };
      current.subscribe(updateContent);
    }
  }, [current]);

  const getTargetContent = (key: string) => {
    const res = [orgCtrl.user, ...orgCtrl.user.companys].filter(
      (item) => item?.key === key,
    );
    const target = res?.[0];
    const contentList = typeof target?.content === 'function' ? target.content() : [];
    return target ? [target, ...contentList] : [];
  };

  const focusHanlder = (file: IFile | undefined) => {
    if (file && file.key !== focusFile?.key) {
      setFocusFile(file);
    }
  };

  const clickHanlder = (file: ITarget | undefined, dblclick: boolean) => {
    if (dblclick) {
      clearHanlder();
      if (file) {
        setCurrent(file);
      }
    } else {
      submitHanlder(() => focusHanlder(file), 300);
    }
  };

  const renderHeader = () => {
    return (
      <div style={{ marginLeft: 10, padding: 2, fontSize: 18, height: 28 }}>
        {current != 'disk' && (
          <Button
            type="link"
            title="返回"
            icon={<ImUndo2 />}
            onClick={() => {
              setFocusFile(current);
              setCurrent(current.superior as ITarget);
            }}
          />
        )}
      </div>
    );
  };
  return (
    <Layout className={'main_layout'} style={{ height: height }}>
      <Layout className={'body'}>
        <Resizable
          handles={'right'}
          width={mainWidth}
          onResize={(e) => setMainWidth(e.width)}>
          <Sider className={'content'} width={'100%'}>
            {current != 'disk' && renderHeader()}
            <DirectoryViewer
              isMenu
              initTags={['全部']}
              selectFiles={[]}
              height={'calc(100vh - 148px)'}
              extraTags={true}
              focusFile={focusFile}
              content={content}
              currentTag={currentTag}
              tagChanged={(t) => setCurrentTag(t)}
              fileOpen={(entity, dblclick) => clickHanlder(entity as ITarget, dblclick)}
              contextMenu={() => {
                return {
                  items: [],
                };
              }}
            />
          </Sider>
        </Resizable>
        <Content className={'content'}>
          <Directory
            key={focusFile?.key ?? session.target.key}
            height={'calc(100vh - 148px)'}
            root={focusFile?.directory ?? session.target.directory}
          />
        </Content>
      </Layout>
    </Layout>
  );
};

export default StoreDirectory;
