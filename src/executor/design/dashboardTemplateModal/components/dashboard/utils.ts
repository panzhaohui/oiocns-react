import _ from 'lodash';

/**
 * 1.	如果没有 conditions 字段，并且 formId 相同，则合并这些项。
 * 2.	如果有 conditions，且 formId 和 conditions 都相同，则合并这些项。
 * 3.	如果 conditions 不同，即使 formId 相同，也不合并。
 * @param data 
 * @returns 
 */
export function mergeData(data: any): any[] {
  if (!Array.isArray(data)) return data;
  const _newData = _.cloneDeep(data);
  const mergedData: any = [];
  _newData.forEach((item) => {
    const { formId, conditions } = item;
    // 查找是否已存在符合条件的项
    const matchIndex = mergedData.findIndex(
      (existingItem: any) =>
        existingItem.formId === formId &&
        ((!conditions && !existingItem.conditions) ||
          (conditions &&
            JSON.stringify(conditions) === JSON.stringify(existingItem.conditions))),
    );
    if (matchIndex === -1) {
      const newItem = {
        spaceId: item.spaceId,
        targetId: item.targetId,
        formId: item.formId,
        conditions: item.conditions,
        key: item.key,
        id: item.id,
      };
      mergedData.push(newItem);
    }
  });

  return mergedData;
}
