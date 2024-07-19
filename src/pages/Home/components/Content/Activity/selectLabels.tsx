import React, { useEffect, useState } from 'react';
import { Input, Badge, Button } from 'antd';
import DirectoryViewer from '@/components/Directory/views';
import FullScreenModal from '@/components/Common/fullScreen';
import { SearchOutlined, FilterOutlined } from '@ant-design/icons';
import { IActivity } from '@/ts/core';
import './index.less';

interface IProps {
  activityList: IActivity[];
  onChange: Function;
}

const SelectLabels: React.FC<IProps> = (props) => {
    const [isOpen, setIsOpen] = useState(false);
    const [selectFiles, setselectFiles] = useState<IActivity[]>([]);
    const [currentTag, setCurrentTag] = useState('全部');
    const [customTags, setCustomTags] = useState<{tag: string, count: number}[]>([]);

    const FileOpen = (app: IActivity) => {
      var arr: IActivity[] = [...selectFiles];
      const inx = arr.findIndex((it: IActivity) => it.id === app.id);
      if(inx !== -1){
        arr = arr.filter((it: IActivity) => it.id !== app.id)
      } else {
        arr.push(app);
      }
      setselectFiles(arr ?? []);
      if(arr.length == 0){
        setCurrentTag('全部');
      }
    };

    const getContent = () => {
      const result = props.activityList.filter(it => it.name !== '全部');
      if(currentTag === '全部'){ 
        return result;
      }
      if(currentTag == '已选中'){
        return result.filter(item => selectFiles.map(it => it.name).includes(item.name) );
      } else {
        return result.filter(it => it.typeName === currentTag)
      }
    }

    const contextMenu = (_app: IActivity | undefined) => {
      return {};
    };

    useEffect(() => {
      var tags: {tag: string, count: number}[] = [];
      props.activityList.filter(it => it.name !== '全部').forEach( (entity) => {
        const index = tags.findIndex((i) => i.tag === entity.typeName);
        if (index > -1) {
          tags[index].count += 1;
        } else {
          tags.push({ tag: entity.typeName, count: 1 });
        }
      })
      setCustomTags(tags)
    }, [props.activityList])

    return (
      <div className='searchView'>
        <div className='searchContainer' onClick={() => { setIsOpen(true); }} >
          <Input size="large" autoFocus={false} onClick={() => { setIsOpen(true)}} placeholder="搜索人员/单位/群组" prefix={<SearchOutlined />} 
             suffix={<Badge count={selectFiles.length}> <Button type='primary'icon={<FilterOutlined />}></Button></Badge>}
             onFocus={() => {}}
          />
        </div>
        <FullScreenModal
          open={isOpen}
          modal={true}
          title={'筛选'}
          width={'80vw'}
          bodyHeight={'70vh'}
          onSave={() => {}}
          onSaveModal={() => {
            props.onChange(selectFiles.map(it => it.name));
            setIsOpen(false);
          }}
          onCancel={() => { setIsOpen(false)}}>
          <DirectoryViewer
            extraTags={false}
            initTags={['全部']}
            selectFiles={selectFiles}
            content={getContent()}
            excludeTags={['已删除']}
            currentTag={currentTag}
            isDynamic
            customTags={customTags}
            tagChanged={(t) => setCurrentTag(t)}
            fileOpen={(entity) => FileOpen(entity as IActivity)}
            contextMenu={(entity) => contextMenu(entity as IActivity)}
          />
        </FullScreenModal>
      </div>
    )
}

export default SelectLabels;