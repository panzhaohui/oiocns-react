import React, { useEffect, useState } from 'react';
import { command } from '@/ts/base';
import DirectoryViewer from '@/components/Directory/views';
import { loadFileMenus } from '@/executor/fileOperate';
import { Spin } from 'antd';
import { cleanMenus } from '@/utils/tools';
import { ISpace, IStandardSpaceInfo } from '@/ts/core/abstractSpace/abstractSpaceInfo';
import AppLayout from '@/components/MainLayout/appLayout';
import useTimeoutHanlder from '@/hooks/useTimeoutHanlder';

interface IProps {
  root: IStandardSpaceInfo;
}

/**
 * @description: 默认目录
 * @return {*}
 */
const SpaceBrowser: React.FC<IProps> = ({ root }) => {
  const [currentTag, setCurrentTag] = useState('全部');
  const [preDirectory, setPreDirectory] = useState<ISpace>();
  const [directory, setDirectory] = useState<IStandardSpaceInfo>(root);
  const [content, setContent] = useState(directory.content());
  const [loaded, setLoaded] = useState(false);
  const [focusFile, setFocusFile] = useState<ISpace>();
  const [submitHanlder] = useTimeoutHanlder();
  useEffect(() => {
    if (loaded) {
      command.emitter('preview', 'space', focusFile);
    }
  }, [focusFile, loaded]);
  useEffect(() => {
    setDirectory(root);
  }, [root]);
  useEffect(() => {
    if (content.length > 0) {
      setFocusFile(content[0]);
    }
  }, [content]);
  useEffect(() => {
    setCurrentTag('全部');
    const id = directory.subscribe(() => {
      loadContent(directory, directory, false);
    });
    if (directory != root) {
      setPreDirectory(directory.superior);
    } else {
      setPreDirectory(undefined);
    }
    return () => {
      directory.unsubscribe(id);
    };
  }, [directory]);
  /** 加载目录内容 */
  const loadContent = (file: ISpace, directory: ISpace, reload: boolean) => {
    setLoaded(false);
    file.loadContent(reload).then(async () => {
      const data = directory.content();
      if (file.key === directory.key) {
        setLoaded(true);
        setContent(data);
      }
    });
  };
  const focusHanlder = (file: ISpace | undefined) => {
    if (file && file.key !== focusFile?.key) {
      setFocusFile(file);
    }
  };
  const contextMenu = (file?: ISpace) => {
    const entity = file ?? directory;
    return {
      items: cleanMenus(loadFileMenus(entity)) || [],
      onClick: ({ key }: { key: string }) => {
        command.emitter('executor', key, entity);
      },
    };
  };

  return (
    <AppLayout previewFlag={'space'}>
      <Spin spinning={!loaded} tip={'加载中...'}>
        <DirectoryViewer
          extraTags
          initTags={['全部']}
          selectFiles={[]}
          content={content}
          currentTag={currentTag}
          // directory={directory}
          tagChanged={(t) => setCurrentTag(t)}
          fileOpen={(file) => {
            if (file && 'isContainer' in file && file.isContainer) {
              setDirectory(file as IStandardSpaceInfo);
            } else {
              submitHanlder(() => focusHanlder(file as ISpace), 300);
            }
          }}
          preDirectory={preDirectory}
          contextMenu={(entity) => contextMenu(entity as ISpace)}
        />
      </Spin>
    </AppLayout>
  );
};
export default SpaceBrowser;
