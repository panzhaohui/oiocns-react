import React, { useEffect, useReducer, useState } from 'react';
import orgCtrl from '@/ts/controller';
import OfficeFolder from '@/ts/core/thing/folder/office';
import { useRefInit } from '@/hooks/useRefInit';
import { IDirectory, ISysFileInfo } from '@/ts/core';
import cls from './index.module.less';
import { Resizable } from 'devextreme-react';

const FileIndex: React.FC = () => {
  const folder = useRefInit(() => new OfficeFolder(orgCtrl.home.current.directory));
  const ctl = useRefInit(() => new AbortController());

  const [files, addFiles] = useReducer((state: ISysFileInfo[], newFiles: ISysFileInfo[]) => {
    return [...state, ...newFiles];
  }, []);
  const [finished, setFinished] = useState(false);
  const [nextDir, setNextDir] = useState<IDirectory | null>(null);

  useEffect(() => {
    init();
    return () => {
      ctl.current.abort();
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

  return (
    <div className={cls['root']}>
      <Resizable width="480px" style={{ height: '100%' }}>
        <div className={cls['left']}>
          <div className={cls['header']}>
            <span className={cls['title']}>
              文件列表
            </span>
            <span>
              {finished ? '加载完成' : ('正在查找 ' + nextDir?.name)}
            </span>
          </div>
          <div className={cls['file-list']}>
            {files.map((file) => (
              <div>{file.name}</div>
            ))}
          </div>
        </div>        
      </Resizable>
      <div className={cls['right']}></div>
    </div>
  );
};

export default FileIndex;
