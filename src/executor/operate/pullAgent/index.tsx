/* eslint-disable no-unused-vars */
import React, { useState } from 'react';
import { XTarget } from '@/ts/base/schema';
import { IDirectory, ITarget, TargetType } from '@/ts/core';
import SearchTarget from '@/components/Common/SearchTarget';
import { Modal } from 'antd';
import SelectMember from '@/components/Common/SelectMember';

type IProps = {
  current: ITarget | IDirectory;
  finished: () => void;
};

/*
  弹出框表格查询
*/
const PullAgent: React.FC<IProps> = ({ current, finished }) => {
  const [selectMember, setSelectMember] = useState<XTarget[]>([]); // 选中的要拉的人
  const target = 'standard' in current ? current.target : current;

  return (
    <Modal
      title="申请智能体"
      width={900}
      destroyOnClose
      open={true}
      onCancel={() => finished()}
      okButtonProps={{ disabled: selectMember.length < 1 }}
      onOk={async () => {
        await target.pullMembers(selectMember);
        finished();
      }}>
      <SearchTarget
        autoSelect
        searchCallback={setSelectMember}
        searchType={TargetType.Agent}
      />
    </Modal>
  );
};

export default PullAgent;
