import { FullEntityColumns } from '@/config/column';
import { FieldModel } from '@/ts/base/model';
import { IForm } from '@/ts/core';
import { fieldConvert } from '@/utils/tools';
import orgCtrl from '@/ts/controller';
import _ from 'lodash';

type DataItem = {
  [key: string]: any;
};
interface GroupDataParams {
  data: DataItem[];
  hashDimension: string;
  tileDimension?: string;
  summaryDimension: string;
  fieldType: string;
  timeUnit?: 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second';
  stepSize?: number;
  hashDimensionRaw?: any;
  tileDimensionRaw?: any;
  summaryDimensionRaw?: any;
}

/**
 * 获取过滤条件
 * @param valueType
 * @returns
 */
export const getFilterOperations = (valueType: string) => {
  if (['货币型', '时间型', '日期型', '数值型'].includes(valueType)) {
    return [
      {
        id: 1,
        name: '= 等于',
        value: '=',
      },
      {
        id: 2,
        name: '≠ 不等于',
        value: '<>',
      },
      {
        id: 3,
        name: '< 小于',
        value: '<',
      },
      {
        id: 4,
        name: '≤ 小于或等于',
        value: '<=',
      },
      {
        id: 5,
        name: '> 大于',
        value: '>',
      },
      {
        id: 6,
        name: '≥ 大于或等于',
        value: '>=',
      },

      {
        id: 10,
        name: '[a, b] 在...之间',
        value: 'between',
      },
    ];
  } else if (
    ['描述型', '选择型', '引用型', '对象型', '用户型', '办事流程'].includes(valueType)
  ) {
    return [
      {
        id: 7,
        name: '∋ 包含',
        value: 'contains',
      },
      {
        id: 8,
        name: '$ 以...结尾',
        value: 'endswith',
      },

      {
        id: 9,
        name: '^ 以...开头',
        value: 'startswith',
      },
      {
        id: 1,
        name: '= 等于',
        value: '=',
      },
      {
        id: 2,
        name: '≠ 不等于',
        value: '<>',
      },
    ];
  }
  return [
    {
      id: 1,
      name: '= 等于',
      value: '=',
    },
  ];
};

/**
 * 格式化日期
 * @param date
 * @param timeUnit
 * @returns
 */
export const formatDate = (date: any, timeUnit: string) => {
  let result: string = '';
  if (Object.prototype.toString.call(date) !== '[object Date]') return result;
  switch (timeUnit) {
    case 'year':
      result = date.getFullYear().toString();
      break;
    case 'month':
      result = `${date.getFullYear()}-${date.getMonth() + 1}`; // 月份从0开始
      break;
    case 'day':
      result = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
      break;
    case 'hour':
      result = `${date.getFullYear()}-${
        date.getMonth() + 1
      }-${date.getDate()} ${date.getHours()}`;
      break;
    case 'minute':
      result = `${date.getFullYear()}-${
        date.getMonth() + 1
      }-${date.getDate()} ${date.getHours()}:${date.getMinutes()}`;
      break;
    case 'second':
      result = `${date.getFullYear()}-${
        date.getMonth() + 1
      }-${date.getDate()} ${date.getHours()}:${date.getMinutes()}:${date.getSeconds()}`;
      break;
    default:
      throw new Error('不支持的时间单位');
  }
  return result;
};

/**
 * 转换条件
 * @param input
 * @param current
 * @returns
 */
export const transformConditions = async (input: any, current: IForm) => {
  if (!Array.isArray(input)) {
    throw new Error('输入必须是一个数组');
  }
  return await input.reduce(async (accPromise: Promise<any[]>, item, index) => {
    const acc = await accPromise; // 需要等待前面的异步结果
    if (
      typeof item !== 'object' ||
      !item.attribute ||
      !item.condition ||
      item.value === undefined
    ) {
      throw new Error("每个条件对象必须包含 'attribute', 'condition', 和 'value' 属性");
    }
    if (item.condition === 'between') {
      const resultFields = FullEntityColumns(await current.loadFields());
      const fields = fieldConvert(resultFields as FieldModel[]);
      const rows: any = fields.filter((v: any) => v.dataField === item.attribute);
      if (Array.isArray(rows) && rows.length > 0) {
        const row = rows[0];
        const fieldType = row.fieldType;
        if (fieldType === '数值型' || fieldType === '货币型') {
          if (Array.isArray(item.value)) {
            item.value.forEach((it: any, idx: number) => {
              if (it) {
                acc.push([item.attribute, idx ? '<=' : '>=', Number(it)]);
                if (idx < item.value.length - 1) {
                  acc.push('and');
                }
              }
            });
          }
        } else if (fieldType === '日期型' || fieldType === '时间型') {
          if (Array.isArray(item.value)) {
            item.value.forEach((it: any, idx: number) => {
              if (it) {
                acc.push([
                  item.attribute,
                  idx ? '<=' : '>=',
                  fieldType === '日期型'
                    ? it.format('YYYY-MM-DD')
                    : it.format('YYYY-MM-DD HH:mm:ss'),
                ]);
                if (idx < item.value.length - 1) {
                  acc.push('and');
                }
              }
            });
          }
        }
      }
    } else {
      const conditionArray = [item.attribute, item.condition, item.value];
      acc.push(conditionArray);
    }
    if (index < input.length - 1) {
      acc.push('and');
    }
    return acc;
  }, Promise.resolve([])); // 这里初始化为 Promise
};

/**
 * 合并条件
 * @param oldConditions
 * @param newConditions
 * @returns
 */
export const mergeConditions = (oldConditions: any, newConditions: any) => {
  let mergedData = _.cloneDeep(oldConditions);
  let data2Clone = _.cloneDeep(newConditions);
  if (Array.isArray(mergedData)) {
    if (mergedData.length && Array.isArray(mergedData[0])) {
      // 如果是二维数组（条件组合）
      mergedData.push('and', ...data2Clone);
    } else {
      // 如果是一维数组（单个条件）
      mergedData = [mergedData, 'and', ...data2Clone];
    }
  }
  return mergedData;
};

/**
 * 根据属性 ID 查找单位
 * @param current
 * @param id
 * @returns
 */
export const lookupsFieldUnitById = async (
  current: IForm,
  id: string,
): Promise<string> => {
  if (!!id) {
    const result = await current.directory.resource.propertyColl.find([id]);
    if (Array.isArray(result) && result.length > 0) {
      return result[0]['unit'];
    }
  }
  return '';
};

/**
 * 根据字段 ID 查找对应的值（名称）
 * @param id
 * @returns
 */
export const lookupsFieldNameById = async (id: string, data: any): Promise<string> => {
  const type1Regex = /^T\d{18}$/;
  const type2Regex = /^\d{18}$/;
  if (data) {
    try {
      const lookup = data?.lookup?.dataSource.find((item: any) => item.value === id);
      if (lookup) {
        return lookup.text;
      }
    } catch (error) {
      console.log('error in lookupsFieldValueById', error);
    }
  }
  // 以 "T" 开头，后面跟随 18 位数字 或仅由 18 位数字组成 才去查找
  if (type1Regex.test(id) || type2Regex.test(id)) {
    const result: any = await orgCtrl.user.findMetadata(id);
    if (result) {
      return result?.name;
    }
    const user = await orgCtrl.user.findEntityAsync(id);
    if (user) {
      return user?.name;
    }
  }
  return id;
};

/**
 * 按指定维度对数据进行分组和汇总
 * @param data - 待分组的数据集合
 * @param hashDimension - 用于分组的散列维度
 * @param tileDimension - 用于平铺显示的维度
 * @param summaryDimension - 用于汇总的维度
 * @param fieldType - 字段的类型（如数值型、描述型等）
 * @param timeUnit - 日期的单位（如年、月、日）
 * @param stepSize - 分组的步长
 * @returns 分组后的数据集合
 */
export const groupAndSummarizeData = async ({
  data,
  hashDimension,
  tileDimension,
  summaryDimension,
  fieldType,
  timeUnit = 'year',
  stepSize = 10,
  hashDimensionRaw,
  tileDimensionRaw,
}: GroupDataParams) => {
  try {
    const result: any = {};
    for (const item of data) {
      let hashKey: string;
      const newItem = item[`${hashDimension}`];
      if (newItem) {
        switch (fieldType) {
          case '日期型':
          case '时间型':
            const date = new Date(newItem);
            hashKey = formatDate(date, timeUnit);
            break;
          case '数值型':
          case '货币型': // 按步长进行分组
            const value = Number(newItem);
            const lowerBound = Math.floor(value / stepSize) * stepSize;
            const upperBound = lowerBound + stepSize;
            hashKey = `${lowerBound}-${upperBound}`;
            break;
          case '描述型': // 直接使用值作为键
            hashKey = newItem.toString();
            break;
          default:
            hashKey = await lookupsFieldNameById(newItem, hashDimensionRaw);
            break;
        }
        // 2D 如果平铺维度为空，直接在散列维度上汇总
        if (!tileDimension) {
          if (!result[hashKey]) {
            result[hashKey] = {
              sum: 0,
              avg: 0,
              max: -Infinity,
              min: Infinity,
              count: 0,
            };
          }
          // 更新统计结果
          const summaryValue = item[`${summaryDimension}`];
          const group = result[hashKey];
          group.count += 1;
          if (summaryValue) {
            group.sum += summaryValue;
            group.max = Math.max(group.max, summaryValue);
            group.min = Math.min(group.min, summaryValue);
            group.avg = group.sum / group.count;
          }
        } else {
          // 处理平铺维度
          const tileKey = await lookupsFieldNameById(
            item[`${tileDimension}`],
            tileDimensionRaw,
          );
          // 初始化分组
          if (!result[hashKey]) {
            result[hashKey] = {};
          }
          if (!result[hashKey][tileKey]) {
            result[hashKey][tileKey] = {
              sum: 0,
              avg: 0,
              max: -Infinity,
              min: Infinity,
              count: 0,
            };
          }
          // 更新统计结果
          const summaryValue = item[`${summaryDimension}`];
          const group = result[hashKey][tileKey];
          group.count += 1;
          if (summaryValue) {
            group.sum += summaryValue;
            group.max = Math.max(group.max, summaryValue);
            group.min = Math.min(group.min, summaryValue);
            group.avg = group.sum / group.count;
          }
        }
      }
    }
    return result;
  } catch (error) {
    console.log('error', error);
    return {};
  }
};

/**
 * 将数据转换为适合显示的格式
 * @param data 数据源
 * @param field 需转换的字段
 * @param index 指标
 * @param mode 模式
 * @returns
 */
export const transformDataForDisplay = ({
  data,
  field,
  index,
  mode,
  xName,
  yName,
  zName,
}: any) => {
  const resultArray = [];
  for (const range in data) {
    const items = data[range];
    if (mode === '2d') {
      // 所有分组数据的总和与总计数，用于计算全局的平均值等统计数据。
      const overallMetrics: any = Object.values(data).reduce(
        (acc: any, item: any) => {
          acc.totalSum += item.sum;
          acc.totalCount += item.count;
          return acc;
        },
        { totalSum: 0, totalCount: 0 },
      );
      let count = null;
      let percent = items.sum / overallMetrics.totalSum;
      if (field === 'count') {
        count = items.count;
        percent = items.count / overallMetrics.totalCount;
      } else {
        switch (index) {
          case 'totalValue':
            count = items.sum;
            break;
          case 'averageValue':
            count = items.avg;
            break;
          case 'maxValue':
            count = items.max;
            break;
          case 'minValue':
            count = items.min;
            break;
          default:
            break;
        }
      }
      resultArray.push({
        item: range,
        count,
        percent: isNaN(percent) ? 0 : percent,
      });
    } else {
      // 遍历散列范围内的每个项
      for (const name in items) {
        const item = items[name];
        const obj: any = {
          [xName ?? 'letter']: range,
          [yName ?? 'name']: name,
        };
        if (field === 'count') {
          obj[zName ?? 'count'] = item.count;
        } else {
          switch (index) {
            case 'totalValue':
              obj[zName ?? 'count'] = item.sum;
              break;
            case 'averageValue':
              obj[zName ?? 'count'] = item.avg;
              break;
            case 'maxValue':
              obj[zName ?? 'count'] = item.max;
              break;
            case 'minValue':
              obj[zName ?? 'count'] = item.min;
              break;
            default:
              break;
          }
        }
        resultArray.push(obj);
      }
    }
  }
  return resultArray;
};

export const isArrayWithMinLength = (data: any, size: number = 30) => {
  if (Array.isArray(data) && data.length > size) {
    return true;
  }
  return false;
};

/**
 * 将 Base64 编码的图像下载为文件
 * @param {string} base64 - Base64 编码的图像字符串
 * @param {string} filename - 保存文件时的名称
 */
export function downloadBase64Image(base64: string, filename: string) {
  // 移除Base64字符串前缀（例如 data:image/png;base64,）
  const byteCharacters = atob(base64.replace(/^data:image\/(png|jpeg|jpg);base64,/, ''));

  // 创建一个与Base64字符串等长的数组
  const byteNumbers = new Array(byteCharacters.length);

  // 将Base64解码的字符串转换为字节数组
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }

  // 创建一个新的Uint8Array（无符号8位整数数组）
  const byteArray = new Uint8Array(byteNumbers);

  // 创建一个Blob对象，文件类型设置为`undefined`
  const blob = new Blob([byteArray], { type: undefined });

  // 创建一个下载链接
  const aLink = document.createElement('a');
  aLink.download = `${filename}.jpg`; // 设置下载的文件名
  aLink.href = URL.createObjectURL(blob); // 为Blob创建一个对象URL
  aLink.click(); // 触发下载动作

  // 清除对象URL，防止内存泄漏
  URL.revokeObjectURL(aLink.href);
}

/**
 * 格式化数字
 * @param number
 * @returns
 */
export function simplifyNum(
  number: number,
  decimalPlaces: number = 2,
): { num: string; unit: string } | number {
  if (number === undefined || number === null) return number;

  const formatNumber = (
    num: number,
    divisor: number,
    unit: string,
  ): { num: string; unit: string } => {
    return {
      num: (num / divisor).toFixed(decimalPlaces),
      unit: unit,
    };
  };

  if (number >= 1e4 && number < 1e6) {
    return formatNumber(number, 1e4, '万');
  } else if (number >= 1e6 && number < 1e7) {
    return formatNumber(number, 1e6, '百万');
  } else if (number >= 1e7 && number < 1e8) {
    return formatNumber(number, 1e7, '千万');
  } else if (number >= 1e8 && number < 1e10) {
    return formatNumber(number, 1e8, '亿');
  } else if (number >= 1e10 && number < 1e11) {
    return formatNumber(number, 1e10, '百亿');
  } else if (number >= 1e11 && number < 1e12) {
    return formatNumber(number, 1e11, '千亿');
  } else if (number >= 1e12) {
    return formatNumber(number, 1e12, '万亿');
  } else {
    return number; // 一万以下
  }
}

export const isObject = (value: any) => {
  return value instanceof Object && value !== null;
};
