import React, { useEffect, useState } from 'react';
import DirectoryViewer from '@/components/Directory/views';
import useCtrlUpdate from '@/hooks/useCtrlUpdate';
import { IAbstractSpace } from '@/ts/core';
import { loadFileMenus } from '@/executor/fileOperate';
import { command } from '@/ts/base';
import orgCtrl from '@/ts/controller';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { Spin } from 'antd';
import { cleanMenus } from '@/utils/tools';
import { ISpace } from '@/ts/core/abstractSpace/abstractSpaceInfo';

interface IProps {
  accepts?: string[];
  selects?: ISpace[];
  excludeIds?: string[];
  current: IAbstractSpace | 'disk';
  spaceContents?: ISpace[];
  onFocused?: (file: ISpace | undefined) => void;
  onSelected?: (files: ISpace[]) => void;
  showFile?: boolean;
}
/**
 * 空间
 */
const Space: React.FC<IProps> = (props) => {
  if (!props.current) return <></>;
  const [space] = useState<ISpace>(
    props.current === 'disk' ? orgCtrl.user.abstractSpace : props.current,
  );
  const [key] = useCtrlUpdate(space);
  const [currentTag, setCurrentTag] = useState('全部');
  const [loaded] = useAsyncLoad(() => space.loadContent(false));
  const [focusFile, setFocusFile] = useState<ISpace>();
  useEffect(() => {
    command.emitter('preview', 'dialog', focusFile);
  }, [focusFile]);

  const contextMenu = (file?: ISpace) => {
    const entity = file ?? space;
    return {
      items: cleanMenus(loadFileMenus(entity)) || [],
      onClick: ({ key }: { key: string }) => {
        command.emitter('executor', key, entity, space.key);
      },
    };
  };

  const selectHanlder = (file: ISpace, selected: boolean) => {
    if (props.selects && props.onSelected) {
      if (selected) {
        props.onSelected([...props.selects, file]);
      } else {
        props.onSelected(props.selects.filter((i) => i.key !== file.key));
      }
    }
  };

  const fileFocused = (file: ISpace | undefined) => {
    if (file) {
      if (focusFile && file.key === focusFile.key) {
        return true;
      }
      return props.selects?.find((i) => i.key === file.key) !== undefined;
    }
    return false;
  };

  const clickHanlder = (file: ISpace | undefined) => {
    // if(file.tag)
    const focused = fileFocused(file);
    if (focused) {
      setFocusFile(undefined);
      props.onFocused?.apply(this, [undefined]);
    } else {
      setFocusFile(file);
      props.onFocused?.apply(this, [file]);
    }
    if (file && props.onSelected) {
      selectHanlder(file, !focused);
    }
  };

  const getContent = () => {
    const contents: ISpace[] = [];
    if (props.current === 'disk') {
      contents.push(
        orgCtrl.user.abstractSpace,
        ...orgCtrl.user.companys.map((i) => i.abstractSpace),
      );
    } else {
      contents.push(...props.current!.content(props.showFile));
    }
    return contents;
  };

  return (
    <Spin spinning={!loaded} tip={'加载中...'}>
      <DirectoryViewer
        key={key}
        extraTags
        initTags={['全部']}
        accepts={props.accepts}
        excludeIds={props.excludeIds}
        selectFiles={props.selects || []}
        focusFile={focusFile}
        content={props.spaceContents || getContent()}
        currentTag={currentTag}
        tagChanged={(t) => setCurrentTag(t)}
        fileOpen={(entity) => clickHanlder(entity as ISpace)}
        contextMenu={(entity) => contextMenu(entity as ISpace)}
      />
    </Spin>
  );
};
export default Space;
