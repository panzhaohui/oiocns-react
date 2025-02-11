import orgCtrl from '@/ts/controller';
import { schema } from '@/ts/base';

export const formatNumber = (num: number) => {
  return Number(Number(num).toFixed(2));
};
const dynamicPrecisionAdd = (a: any, b: any) => {
  const numbers = [a, b];
  let maxPrecision = 0;
  numbers.forEach((num) => {
    const numStr = num.toString();
    const decimalIndex = numStr.indexOf('.');
    const precision = decimalIndex === -1 ? 0 : numStr.length - decimalIndex - 1;
    maxPrecision = Math.max(maxPrecision, precision);
  });

  const multiplier = Math.pow(10, maxPrecision);
  let sum = 0;
  numbers.forEach((num) => {
    sum += num * multiplier;
  });

  return sum / multiplier;
};
export const mergeData = (data: any[][]): any[] => {
  const mergedData = data.reduce((acc: any, item: any) => {
    const id = item[0].mainKey.id;
    if (!acc[id]) {
      acc[id] = {
        ...item[0], // mainKey 对象
        values: {},
      };
    }

    for (let i = 1; i < item.length; i++) {
      const key = Object.keys(item[i])[0];
      if (!acc[id].values[key]) {
        acc[id].values[key] = 0;
      }
      acc[id].values[key] = dynamicPrecisionAdd(
        item[i][key] === undefined ? 0 : Number.isNaN(item[i][key]) ? 0 : item[i][key],
        acc[id].values[key],
      );
    }

    return acc;
  }, {});
  return Object.values(mergedData).map((item: any) => {
    const { values, ...rest } = item;
    return {
      ...rest,
      ...values,
    };
  });
};

export const buildTree = (items: any[], parentId: any, level: number): any[] => {
  const tree: any[] = [];
  items.forEach((item) => {
    if (item.parentId === parentId) {
      const children = buildTree(items, item.id, level + 1);
      const node = { ...item, level, children };
      tree.push(node);
    }
  });
  return tree;
};
const treeFind = (tree: { children: any }, targetId: any, result = null) => {
  if (!tree.children) return result;
  for (const child of tree.children) {
    if (child.value === targetId) {
      return child;
    } else {
      result = treeFind(child, targetId, result);
    }
  }
  return result;
};

export const findParentNodeByIdAndLevel = (
  tree: any[],
  selectedId: any,
  targetLevel: number,
  currentLevel = 1,
) => {
  for (let node of tree) {
    if (node.value == selectedId) {
      return node;
    } else {
      if (currentLevel === targetLevel && node.children && treeFind(node, selectedId)) {
        return node;
      }
      if (node.children.length > 0) {
        const parentNode: any = findParentNodeByIdAndLevel(
          node.children,
          selectedId,
          targetLevel,
          currentLevel + 1,
        );
        if (parentNode) {
          return parentNode;
        }
      }
    }
  }
  return null;
};
export const getUserDetail = async (
  value: string,
  setUserDetail: (detail: { [key: string]: string }) => void,
) => {
  const res = await orgCtrl.user.findMetadata<schema.XEntity>(value);
  setUserDetail({ ...{}, [value]: res?.name });
};
