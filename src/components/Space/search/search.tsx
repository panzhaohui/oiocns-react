import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
import React, { useState } from 'react';
import { Button, Card, Input } from 'antd';
import { IWorkTask } from '@/ts/core';
import orgCtrl from '@/ts/controller';
import { useRefInit } from '@/hooks/useRefInit';
import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import FullScreenModal from '@/components/Common/fullScreen';
import cls from '@/executor/tools/task/index.module.less';
import WorkForm from '@/components/Space/Form/WorkForm';
import { schema } from '@/ts/base/';
import { XThing } from '@/ts/base/schema';
import { logger } from '@/ts/base/common';

interface IProps {
  formType: string;
  current: IWareHousing;
  finished: () => void;
}
interface GroupDara {
  [key: string]: any;
  groupKey: string;
  fieldId: string;
  value: string;
  items: XThing[];
}
interface ChangeItem {
  id: string;
  field: Record<string, string>; // 变更数据键值
}
const InventoryFrom: React.FC<IProps> = (props: IProps) => {
  const { Search } = Input;
  const [task, setTask] = useState<IWorkTask | undefined>(undefined);
  const [changedItems, setChangedItems] = useState<ChangeItem[]>([]);
  let modalTitle = '';
  switch (props.formType) {
    case 'addToInventory':
      modalTitle = '入库';
      break;
    case 'removeFromInventory':
      modalTitle = '出库';
      break;
    default:
      return <></>;
  }
  const onSearch = async (value: string) => {
    setTask(undefined);
    let res = await orgCtrl.work.getTask(value);
    if (res) {
      await res.loadInstance();
      setTask(res);
    }
  };
  const service = useRefInit(() => {
    if (task) {
      if (!task.instanceData || !task.instance) {
        return null;
      }
      var target = orgCtrl.targets.find(
        (item) => item.id == task.instance!.defineShareId,
      );
      const svc = new WorkFormService(target ?? task.belong, task.instanceData, false);
      svc.init();
      svc.isCreate = false;
      svc.showSelecteButton = true;
      return svc;
    }
  });
  console.log(props.current.selectOpt());
  // 渲染函数
  const renderContent = () => {
    if (!task || !task.instanceData || !service.current) {
      return (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100%',
            width: '100%',
          }}>
          <p>未查询到单据</p>
        </div>
      );
    }
    return (
      <Card className={cls.workForm} style={{ margin: 20, flex: 1 }}>
        <WorkForm
          key={props.current.metadata.formId}
          belong={task.belong}
          nodeId={task.instanceData.node.id}
          data={task.instanceData}
          service={service.current}
          splitDetailFormId={props.current.metadata.formId}
          wareHousing={props.current}
          dataChange={dataChange}
        />
      </Card>
    );
  };
  /**
   * 处理库位变更数据
   * @param items 库位变更数据
   */
  const dataChange = (items: ChangeItem[]) => {
    const mergedChanges = [...changedItems];
    items.forEach((newItem) => {
      const existingIndex = mergedChanges.findIndex((item) => item.id === newItem.id);
      if (existingIndex !== -1) {
        mergedChanges[existingIndex] = {
          ...mergedChanges[existingIndex],
          field: {
            ...mergedChanges[existingIndex].field,
            ...newItem.field,
          },
        };
      } else {
        mergedChanges.push(newItem);
      }
    });

    setChangedItems(mergedChanges);
  };
  /**
   * 获取变化的数据
   */
  const getChangedData = (formId: string) => {
    const res: schema.XThing[] = [];
    if (task && task.instanceData) {
      const form = task.instanceData.forms.find((form) => form.id === formId);
      if (form) {
        const fields = task.instanceData.fields[form.id];
        const formDatas = task.instanceData.data[form.id];
        formDatas.map((formData) => {
          for (const afterItem of formData.after) {
            const changedItem = changedItems.find((item) => item.id === afterItem.id);
            if (changedItem) {
              const code = fields.find(
                (field) => field.id === Object.keys(changedItem.field)[0],
              );
              res.push({
                ...afterItem,
                __formId: form.id,
                __changeKey: code?.code,
                __changeValue: Object.values(changedItem.field)[0],
              });
            }
          }
        });
      }
    }
    return res;
  };

  /**
   * 物资库位分组
   * @param items 物资
   * @param operationType 操作
   */
  const groupByChangeValue = (items: XThing[], operationType: string): GroupDara[] => {
    const groupedMap = new Map<string, XThing[]>();
    for (const item of items) {
      const changeKey = item.__changeKey;
      if (!changeKey || typeof changeKey !== 'string') continue;
      let valueToUse;
      if (operationType === 'addToInventory') {
        valueToUse = item.__changeValue ?? '';
      } else if (operationType === 'removeFromInventory') {
        valueToUse = item[changeKey] ?? '';
      }
      const groupKey = `${changeKey}::${valueToUse}`;
      if (!groupedMap.has(groupKey)) {
        groupedMap.set(groupKey, []);
      }
      groupedMap.get(groupKey)!.push(item);
    }
    return Array.from(groupedMap, ([groupKey, items]) => {
      const [fieldId, ...valueParts] = groupKey.split('::');
      const value = valueParts.join('::');
      return {
        groupKey,
        fieldId,
        value,
        items,
      };
    });
  };

  /**
   * 提交
   */
  const handleClick = async () => {
    const accumulatedData = getChangedData(props.current.metadata.formId);
    const groupDatas = groupByChangeValue(accumulatedData, props.formType);
    groupDatas.forEach((groupData) => {
      const slot = props.current
        .selectOpt()
        .find((opt) => opt.label === groupData.value ?? groupData);
      if (slot) {
        switch (props.formType) {
          case 'addToInventory':
            props.current.AddToInventory(slot.value, groupData.items).then((res) => {
              if (res) {
                logger.info(`${slot.label}入库成功`);
              }
            });
            break;
          case 'removeFromInventory':
            props.current.RemoveFromInventory(slot.value, groupData.items).then((res) => {
              if (res) {
                logger.info(`${slot.label}出库成功`);
              }
            });
            break;
        }
      }
    });
  };
  return (
    <FullScreenModal
      centered
      open={true}
      width={'80vw'}
      title={modalTitle}
      bodyHeight={'80vh'}
      destroyOnClose
      onCancel={() => props.finished()}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
        }}>
        <div style={{ padding: '8px 24px' }}>
          <Search
            placeholder="请输入需要查询的单据"
            onSearch={onSearch}
            style={{ width: '25%' }}
            allowClear
          />
        </div>
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
          }}>
          {renderContent()}
        </div>
        <div
          style={{
            position: 'sticky',
            bottom: 0,
            zIndex: 10,
            textAlign: 'right',
          }}>
          <Button style={{ marginRight: 8 }} onClick={props.finished}>
            取消
          </Button>
          <Button type="primary" onClick={handleClick}>
            确认
          </Button>
        </div>
      </div>
    </FullScreenModal>
  );
};
export default InventoryFrom;
