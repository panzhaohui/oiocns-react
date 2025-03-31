import React, { useEffect, useMemo, useReducer, useState } from 'react';
import orgCtrl from '@/ts/controller';
import OfficeFolder from '@/ts/core/thing/folder/office';
import { useRefInit } from '@/hooks/useRefInit';
import { IDirectory, ISysFileInfo } from '@/ts/core';
import cls from './index.module.less';
import { Resizable } from 'devextreme-react';
import { OfficeView } from '@/executor/open/office';
import { Empty, Input, Tag } from 'antd';
import ListMode from '@/components/Directory/views/listMode';
import { WithPath } from '@/ts/core/thing/folder';

const FileIndex: React.FC = () => {
  const folder = useRefInit(() => new OfficeFolder(orgCtrl.home.current.directory));
  const ctl = useRefInit(() => new AbortController());

  const [files, addFiles] = useReducer(
    (state: WithPath<ISysFileInfo>[], newFiles: WithPath<ISysFileInfo>[]) => {
      return [...state, ...newFiles];
    },
    [],
  );
  const [finished, setFinished] = useState(false);
  const [nextDir, setNextDir] = useState<IDirectory | null>(null);

  const [currentFile, setCurrentFile] = useState<WithPath<ISysFileInfo> | undefined>(undefined);

  const [searchText, setSearchText] = useState('');
  const filtered = useMemo(() => {
    return files.filter((file) => {
      return searchText ? file.name.includes(searchText) : true;
    });
  }, [searchText, files]);

  useEffect(() => {
    init();
    return () => {
      ctl.current.abort('组件被销毁，这是预期的行为');
    };
  }, []);

  async function init() {
    folder.current.startLoadFiles({
      onFoundFiles: (files, finished) => {
        if (!finished) {
          addFiles(files);
        } else {
          setFinished(true);
          setNextDir(null);
        }
      },
      onNextDirectory(directory) {
        setNextDir(directory);
      },
      onError: (error) => {
        console.error(error);
      },
      cancelToken: ctl.current.signal,
    });
  }

  function fileOpen(file: ISysFileInfo) {
    setCurrentFile(file);
  }

  return (
    <div className={cls['root']}>
      <Resizable width="480px" style={{ height: '100%' }}>
        <div className={cls['left']}>
          <div className={cls['header']}>
            <span className={cls['title']}>文件列表</span>
            <Input
              placeholder="搜索文件"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
            />
          </div>
          <div className={cls['file-list']}>
            <ListMode
              selectFiles={[]}
              focusFile={currentFile}
              content={filtered}
              fileOpen={(file, _) => fileOpen(file as ISysFileInfo)}
              contextMenu={() => ({ items: [] })}
            />
          </div>
          <div className={cls['footer']}>
            <span>{finished ? '加载完成' : '正在查找 ' + nextDir?.name}</span>
          </div>
        </div>
      </Resizable>
      <div className={cls['right']}>
        {currentFile ? (
          <>
            <div className={cls['path']}>
              <Tag color="processing">{currentFile.directory.target.name}</Tag>
              <span>{currentFile.filePath}</span>
            </div>
            <div className={cls['preview']}>
              <OfficeView current={currentFile.directory} share={currentFile.filedata} />
            </div>
          </>
        ) : <Empty description="选择一个文件进行预览" />}
      </div>
    </div>
  );
};

export default FileIndex;
