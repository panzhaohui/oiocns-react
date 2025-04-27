import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import ScrollList from '@/components/Common/ScrollList';
import orgCtrl from '@/ts/controller';
import { IBelong } from '@/utils/excel';
import { Drawer, List } from 'antd';
import React, { useState } from 'react';

const SpaceSwitch: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [search, setSearch] = useState('');
  const UserOnlineItem: React.FC<{ space: IBelong }> = ({ space }) => {
    if (space.metadata.typeName == '人员') {
      return <></>;
    }
    return (
      <List.Item
        style={{
          cursor: 'pointer',
          padding: 6,
          backgroundColor: space.key === orgCtrl.home.current.key ? '#f2f3ff' : '',
        }}
        onClick={() => {
          orgCtrl.home.switchSpace(space);
          onClose();
        }}>
        <List.Item.Meta
          title={
            <div style={{ display: 'flex' }}>
              <span style={{ marginRight: 10 }}>{space.name}</span>
            </div>
          }
          avatar={<>{<EntityIcon entity={space.metadata} size={42} />}</>}
          description={<span>{space.remark}</span>}
        />
      </List.Item>
    );
  };
  return (
    <Drawer
      open
      width={650}
      height={'100vh'}
      closable={false}
      placement="left"
      style={{ marginLeft: 65 }}
      onClose={() => onClose()}>
      <ScrollList<IBelong>
        height="calc(100vh - 160px)"
        data={orgCtrl.home.spaces}
        loaded
        searchValue={search}
        setSearchValue={(v) => setSearch(v)}
        renderItem={(space: IBelong) => <UserOnlineItem key={space.key} space={space} />}
      />
    </Drawer>
  );
};

export default SpaceSwitch;
