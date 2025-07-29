import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import { kernel, model, schema } from '@/ts/base/';
import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
import React, { useEffect, useRef, useState } from 'react';
import CustomStore from 'devextreme/data/custom_store';
import GenerateThingTable from '@/components/Space/Form/GenerateThingTable';
import deepClone from 'lodash/cloneDeep';

interface FormProps {
  activeTabKey?: string;
  allowEdit: boolean;
  form: schema.XForm;
  info: model.FormInfo;
  service: WorkFormService;
  node: model.WorkNodeModel;
  index: number;
  wareHousing?: IWareHousing;
  dataChange?: (
    data: {
      id: string;
      field: Record<string, string>;
    }[],
  ) => void;
}

/**
 * 详情表格组件实现
 * 管理表格数据状态和处理业务逻辑
 */
const DetailTable: React.FC<FormProps> = (props) => {
  const form = props.form;
  const info = props.info;
  // 检查表单字段是否存在
  if (!props.service.model.fields[form.id]) return <></>;

  // 获取表单字段配置
  const fields = props.service.model.fields[form.id];
  const formData = useRef(props.service.getFormData(props.form, props.node.id, '子表'));
  const [differences, setDifferences] = useState<any[]>([]);
  // 状态管理当前数据
  const [data, setData] = useState(formData.current);

  // 数据变化时通知服务层
  useEffect(() => {
    // 更新表单名称（如果需要）
    var after = formData?.current.after.at(-1);
    if (after) {
      after.name = props.form.name;
    }
    // 更新服务模型中的数据
    const model = props.service.model;
    const formId = props.form.id;
    if (model.data[formId]) {
      const temp =
        model.data[formId]?.filter((a) => a.nodeId != formData?.current.nodeId) ?? [];
      model.data[formId] = [...temp, formData.current];
    } else {
      model.data[formId] = [formData.current];
    }
    props.service.onDetailDataChanged(props.form.id, 'all', model.data[formId][0].after);
    // 处理差异高亮显示
    if (info?.allowShowChangeData) {
      if (
        (formData.current.after as any[])?.length > 0 &&
        (formData.current.before as any[])?.length > 0
      ) {
        let arr: any[] = [
          ...differences,
          ...findDifferentValues(
            formData.current.after as any[],
            formData.current.before as any[],
          ),
        ];

        if (arr.length > 0) {
          let newArr = info.showChangeData?.map((item: any) => item.id) ?? [];
          newArr.filter((item) => !arr.includes(item));
          arr.push(...newArr);
        }
        setDifferences(arr);
      }
    }
  }, [data]);

  /**
   * 回滚单元格值到原始状态
   * @param id 数据行ID
   * @param field 字段名
   * @param value 要回滚的值
   */
  const handleRevertValue = (id: string, field: string, value: any) => {
    setData((prevData) => {
      const newAfter = [...prevData.after];
      const itemIndex = newAfter.findIndex((item) => item.id === id);
      if (itemIndex > -1) {
        // 更新特定字段的值
        newAfter[itemIndex] = {
          ...newAfter[itemIndex],
          [field]: value,
        };
        handleDataChange([newAfter[itemIndex]]);
      }
      // 更新ref
      formData.current = {
        ...formData.current,
        after: newAfter,
      };
      return {
        ...prevData,
        after: newAfter,
      };
    });
  };
  /**
   * 加载表单数据
   */
  const loadFormData = (things: schema.XThing[], tempId: string) => {
    return new CustomStore({
      key: 'id',
      async load(loadOptions: any) {
        // 如果有临时ID，尝试从远程加载
        if (tempId != undefined && tempId.length > 0) {
          // 设置查询参数
          loadOptions.userData = [];
          loadOptions.options = loadOptions.options || {};
          loadOptions.options.match = {
            ...loadOptions.options.match,
            tempId: tempId,
          };
          // 首先从当前组织加载数据
          let result = await kernel.collectionLoad<schema.XThing[]>(
            props.service.target.id,
            props.service.target.belongId,
            props.service.target.relations,
            '-work-temp-data',
            loadOptions,
          );
          // 如果当前组织没有数据，尝试从归属组织加载
          if (result.data.length > 0) {
            return result;
          } else {
            result = await kernel.collectionLoad<schema.XThing[]>(
              props.service.belong.id,
              props.service.belong.belongId,
              props.service.belong.relations,
              '-work-temp-data',
              loadOptions,
            );
            if (result) {
              return result;
            }
          }
          return result;
        } else {
          return { data: things ?? [], totalCount: things.length };
        }
      },
    });
  };

  const findDifferentValues = (arr1: any, arr2: any) => {
    const result: any[] = []; // 存储结果的数组
    arr1.forEach((obj1: any) => {
      arr2.forEach((obj2: any) => {
        if (obj1.id === obj2.id) {
          const allKeys = new Set(Object.keys(obj1).concat(Object.keys(obj2)));
          allKeys.forEach((key) => {
            if (obj1[key] !== obj2[key] && key != 'name') {
              if (!result.includes(key)) {
                result.push(key);
              }
            }
          });
        }
      });
    });
    return result;
  };
  /**
   * 处理库位变更数据
   * @param changedData 库位变更数据
   */
  const handleDataChange = (changedData: schema.XThing[]) => {
    const originalAfter = formData.current.after;
    if (formData.current.before.length === 0) {
      formData.current.before = deepClone(formData.current.after);
    }
    const newAfter = [...originalAfter];
    const changes: {
      id: string;
      field: Record<string, string>;
    }[] = [];
    changedData.forEach((changedItem) => {
      const index = newAfter.findIndex((item) => item.id === changedItem.id);
      if (index !== -1) {
        const originalItem = originalAfter[index];
        const field: Record<string, string> = {};
        Object.keys(changedItem).forEach((key) => {
          if (originalItem[key] !== changedItem[key]) {
            field[key] = changedItem[key];
          }
        });
        if (Object.keys(field).length > 0) {
          changes.push({
            id: changedItem.id,
            field,
          });
        }
        newAfter[index] = changedItem;
      }
    });
    formData.current.after = newAfter;
    if (props.dataChange) {
      props.dataChange(changes);
    }
    setData({ ...formData.current });
  };
  return (
    <GenerateThingTable
      form={props.form}
      fields={fields}
      height={500}
      dataIndex={'attribute'}
      select={true}
      differences={differences}
      dataSource={loadFormData(data.after, data.afterTempId)}
      beforeSource={data.before} // 原始数据用于对比
      onRevertValue={handleRevertValue} // 回滚回调
      wareHousing={props.wareHousing}
      onDataChange={handleDataChange}
    />
  );
};
export default DetailTable;
