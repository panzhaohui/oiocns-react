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
import _ from 'lodash';
import { XThing } from '@/ts/base/schema';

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
const InventoryFrom: React.FC<IProps> = (props: IProps) => {
  const { Search } = Input;
  const [task, setTask] = useState<IWorkTask | undefined>(undefined);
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
        />
      </Card>
    );
  };
  /**
   * 获取两个对象之间的差异
   * @param before 原始对象
   * @param after 修改后的对象
   * @returns 差异对象（只包含变化的属性）
   */
  const getObjectDiff = <T extends Record<string, any>>(
    before: T,
    after: T,
  ): Partial<T> => {
    const diff: Partial<T> = {};
    // 检查所有属性（包含 before 和 after 的所有键）
    const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);
    for (const key of allKeys) {
      const beforeVal = before[key];
      const afterVal = after[key];
      // 处理数组或对象
      if (_.isObject(beforeVal) || _.isObject(afterVal)) {
        // 深度比较对象/数组
        if (!_.isEqual(beforeVal, afterVal)) {
          diff[key as keyof T] = afterVal;
        }
      }
      // 处理基础类型
      else if (beforeVal !== afterVal) {
        diff[key as keyof T] = afterVal;
      }
    }
    return diff;
  };

  /**
   * 获取变化的数据
   */
  const getChangedData = (formId: string) => {
    const changedItems: schema.XThing[] = [];
    if (task && task.instanceData) {
      const form = task.instanceData.forms.find((form) => form.id === formId);
      console.log('form', form);
      if (form) {
        const fields = task.instanceData.fields[form.id];
        const formDatas = task.instanceData.data[form.id];
        formDatas.map((formData) => {
          if (!formData.before || !formData.after) {
            return [];
          }
          const beforeMap = new Map(formData.before.map((item) => [item.id, item]));
          for (const afterItem of formData.after) {
            const beforeItem = beforeMap.get(afterItem.id);
            if (beforeItem && !_.isEqual(afterItem, beforeItem)) {
              const diff = getObjectDiff(beforeItem, afterItem);
              const code = fields.find((field) => field.id === Object.keys(diff)[0]);
              changedItems.push({
                ...afterItem,
                __formId: form.id,
                __changeKey: code?.code,
                __changeValue: Object.values(diff)[0],
              });
            }
          }
        });
      }
    }
    return changedItems;
  };
  const groupByChangeValue = (items: XThing[], operationType: string): GroupDara[] => {
    const groupedMap = new Map<string, XThing[]>();
    for (const item of items) {
      const changeKey = item.__changeKey;
      if (!changeKey || typeof changeKey !== 'string') continue;
      // 根据操作类型确定使用的值
      let valueToUse;
      if (operationType === 'addToInventory') {
        // 添加操作：使用变更后的值 (__changeValue)
        valueToUse = item.__changeValue ?? '';
      } else if (operationType === 'removeFromInventory') {
        // 移除操作：使用变更前的值 (原始字段值)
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
            props.current.AddToInventory(slot.value, groupData.items);
            break;
          case 'removeFromInventory':
            props.current.RemoveFromInventory(slot.value, groupData.items);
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
