import { FullEntityColumns } from '@/config/column';
import GenerateThingTable from '@/executor/tools/generate/thingTable';
import { kernel, schema } from '@/ts/base';
import orgCtrl from '@/ts/controller';
import { IForm, TargetType } from '@/ts/core';
import { Directory } from '@/ts/core/thing/directory';
import { Form } from '@/ts/core/thing/standard/form';
import { exportToExcel } from '@/utils/export';
import _ from 'lodash';
import React, { useEffect, useState } from 'react';

/**
 * 订单视图
 * @returns
 */
const OrderView: React.FC<{
  form: IForm;
  thingData: schema.XOrder;
}> = (props) => {
  const [resultFields, setResultFields] = useState([]);

  // 如果没有商品信息，显示提示
  if (!props.thingData?.itemList) {
    return <p>暂无商品信息</p>;
  }

  // 加载目标数据
  const loadTargetData = async (productItem: any, target: any) => {
    try {
      const resource = JSON.parse(productItem.resource);
      // 2. 查找商城模板
      const mallTemplate = await kernel.collectionLoad(
        target.id,
        target.belongId,
        target.relations,
        'standard-page-template',
        {
          options: {
            match: {
              id: {
                _in_: [resource?.mallId],
              },
            },
          },
        },
      );

      if (
        mallTemplate.success &&
        Array.isArray(mallTemplate.data) &&
        mallTemplate.data.length > 0
      ) {
        const mallConfig = mallTemplate.data[0];
        return mallConfig.params; // 返回表单和热门商品配置
      }
      return {};
    } catch (error) {
      console.error('加载商城模板失败', error);
      return {};
    }
  };

  // 加载表单字段
  const loadFormFields = async (formId: string, directoryId: string, target: any) => {
    try {
      const formInfo = await kernel.collectionLoad(
        target.id,
        target.belongId,
        target.relations,
        'standard-form',
        {
          options: {
            match: {
              id: {
                _in_: [formId],
              },
            },
          },
        },
      );

      const dirInfo = await kernel.collectionLoad(
        target.id,
        target.belongId,
        target.relations,
        'resource-directory',
        {
          options: {
            match: {
              id: {
                _in_: [directoryId],
              },
            },
          },
        },
      );

      if (
        dirInfo.success &&
        formInfo.success &&
        Array.isArray(formInfo.data) &&
        formInfo.data.length > 0 &&
        Array.isArray(dirInfo.data) &&
        dirInfo.data.length > 0
      ) {
        const dirItem = new Directory(
          dirInfo.data[0] as unknown as schema.XDirectory,
          target,
        );
        const newForm = new Form(formInfo.data[0], dirItem);
        return newForm.loadFields();
      }
      return [];
    } catch (error) {
      console.error('加载表单字段失败', error);
      return [];
    }
  };
  useEffect(() => {
    const fetchData = async () => {
      const targets = orgCtrl.targets.filter((item: any) =>
        [TargetType.Group, TargetType.Department, TargetType.Company].includes(
          item.typeName,
        ),
      );
      // 1. 找到对应的目标（平台或卖方）
      const target = targets.find(
        (item) =>
          item.metadata.belongId === (props.thingData.platform || props.thingData.seller),
      );
      if (!target) return; // 如果没有找到目标，直接返回
      let resultFields: any = [];
      const productItem = props.thingData?.itemList.find((item) => {
        const resource = JSON.parse(item.resource);
        return resource.mallId;
      });
      if (productItem) {
        const { form, hot } = await loadTargetData(productItem, target);
        // 3. 如果有常规商品表单，加载表单字段
        if (form?.id) {
          const ordinaryFormFields = await loadFormFields(
            form.id,
            form.directoryId,
            target,
          );
          resultFields = [...resultFields, ...ordinaryFormFields];
        }

        // 4. 如果有热门商品表单，加载表单字段
        if (hot?.id) {
          const hotFormFields = await loadFormFields(hot.id, hot.directoryId, target);
          resultFields = [...resultFields, ...hotFormFields];
        }
      }
      // 5. 处理字段数据，去重，并筛选掉'id'字段
      resultFields = FullEntityColumns(resultFields);
      resultFields = resultFields.filter((item: any) => item.id !== 'id');
      resultFields = _.uniqBy(resultFields, 'id');
      setResultFields(resultFields); // 更新字段数据
    };

    fetchData();
  }, [props.thingData, props.form]);

  return (
    <GenerateThingTable
      height={'50vh'}
      fields={resultFields}
      dataSource={props.thingData.itemList}
      remoteOperations={true}
      onExporting={(e) => exportToExcel(e, props.form)}
    />
  );
};

export default OrderView;
