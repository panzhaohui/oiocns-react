import PreviewLayout from '@/components/DataPreview/layout';

import React, { useEffect, useMemo, useState } from 'react';
import { IAssignTask } from '@/ts/core/work/assign';
import { AssignStatusType } from '@/ts/base/enum';
import Assign, { EmptyAssign } from '.';
import ApprovalHistory from './approvalHistory';

interface AssignLayoutType {
  current: IAssignTask;
}
const actions = [
  {
    key: 'workdetails',
    label: `办事详情`,
  },
  {
    key: 'flowdetails',
    label: `流程跟踪`,
  },
];

const AssignLayout: React.FC<AssignLayoutType> = ({ current }) => {
  const [selectItem, setSelectItem] = useState<any>({
    key: 'workdetails',
    label: `办事详情`,
  });
  const [selectTreeItem, setSelectTreeItem] = useState<IAssignTask>(current);
  useEffect(() => {
    onTreeSelected(current);
  }, []);
  const loadItems = (entity: IAssignTask) => {
    /** tab标签页 */
    const items = [
      {
        key: 'workdetails',
        label: `办事详情`,
      },
    ];
    if (entity.metadata.instanceId) {
      items.push({
        key: 'flowdetails',
        label: `流程跟踪`,
      });
    }

    return items;
  };
  const onTreeSelected = (entity: IAssignTask) => {
    setSelectTreeItem(entity);
    current.changCallback('action', current.typeName, loadItems(entity));
  };

  const renderChild = useMemo(() => {
    return selectItem.key === 'flowdetails' ? (
      <ApprovalHistory current={selectTreeItem} />
    ) : (
      <Assign key={current.key} assignTask={current} onTreeSelected={onTreeSelected} />
    );
  }, [selectTreeItem, selectItem.key]);
  const renderContent = () => {
    if (current.taskStatus == AssignStatusType.EMPTY) {
      return <EmptyAssign key={current.key} assignTask={current} />;
    }
    if (current.id) {
      return (
        <div style={{ height: '100%' }}>
          <PreviewLayout
            entity={current}
            actions={[]}
            selectKey={selectItem.key}
            onActionChanged={(key: React.Key) => {
              setSelectItem(actions.find((i) => i.key == key));
            }}>
            {renderChild}
            {/* {selectItem.children} */}
          </PreviewLayout>
        </div>
      );
    }
    return <>暂无数据</>;
  };

  return <>{renderContent()}</>;
};

export default AssignLayout;
