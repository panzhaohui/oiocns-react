import React, { useState } from 'react';
import MainLayout from '../MainLayout';
import Content from './content';
import useMenuUpdate from '@/hooks/useMenuUpdate';
import FullScreenModal from '../Common/fullScreen';
import { Button, Divider, Space } from 'antd';
import orgCtrl, { Controller } from '@/ts/controller';
import { MenuItemType } from 'typings/globelType';
import { ISpace } from '@/ts/core/abstractSpace/abstractSpaceInfo';
import { IDirectory } from '@/ts/core';
import { loadSettingMenu } from './config';

export interface ISpaceDialogProps {
  directory: IDirectory;
  typeNames?: string[];
  title?: string;
  accepts: string[];
  spaceContents?: ISpace[];
  onOk: (files: ISpace[]) => void;
  onCancel: () => void;
  leftShow?: boolean;
  rightShow?: boolean;
  showFile?: boolean;
  multiple?: boolean;
  maxCount?: number;
  excludeIds?: string[];
  onSelectMenuChanged?: (menu: MenuItemType) => void;
}

const OpenSpaceDialog: React.FC<ISpaceDialogProps> = (props) => {
  const [selectedSpaces, setSelectedSpaces] = useState<ISpace[]>([]);
  const [key, rootMenu, selectMenu, setSelectMenu] = useMenuUpdate(() => {
    return loadSettingMenu(props.directory);
  }, new Controller(orgCtrl.currentKey));
  if (!selectMenu || !rootMenu) return <></>;
  return (
    <FullScreenModal
      open
      title={props.title}
      onCancel={() => {
        props.onCancel();
        setSelectedSpaces([]);
      }}
      destroyOnClose
      width={'80vw'}
      bodyHeight={'70vh'}
      footer={
        <Space split={<Divider type="vertical" />} wrap size={2}>
          <Button
            type="primary"
            onClick={() => {
              props.onOk(selectedSpaces);
              setSelectedSpaces([]);
            }}>
            确认
          </Button>
        </Space>
      }>
      <MainLayout
        leftShow={props.leftShow !== false}
        rightShow={props.rightShow !== false}
        previewFlag={'dialog'}
        selectMenu={selectMenu}
        onSelect={(data) => {
          setSelectMenu(data);
          props.onSelectMenuChanged?.apply(this, [data]);
        }}
        siderMenuData={rootMenu}>
        <Content
          key={key}
          showFile={props.showFile}
          accepts={props.accepts}
          selects={selectedSpaces}
          current={selectMenu.item}
          excludeIds={props.excludeIds}
          spaceContents={props.spaceContents}
          onFocused={(space) => {
            if (!props.multiple) {
              if (space) {
                setSelectedSpaces([space]);
              } else {
                setSelectedSpaces([]);
              }
            }
          }}
          onSelected={(spaces) => {
            if (props.multiple) {
              if (props.maxCount && spaces.length > props.maxCount) {
                setSelectedSpaces(spaces.slice(-props.maxCount));
              } else {
                setSelectedSpaces(spaces);
              }
            }
          }}
        />
      </MainLayout>
    </FullScreenModal>
  );
};

export default OpenSpaceDialog;
