import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import { model } from '@/ts/base/';
import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
import React, { useState } from 'react';
import { Tabs } from 'antd';
import DetailTable from '@/components/Space/Form/DetailTable';

interface IProps {
  service: WorkFormService;
  node: model.WorkNodeModel;
  splitDetailFormId?: string;
  wareHousing?: IWareHousing;
  dataChange?: (
    data: {
      id: string;
      field: Record<string, string>;
    }[],
  ) => void;
}
/**
 * 详情表单容器组件
 * 以标签页形式展示多个详情表格
 */
const DetailForms: React.FC<IProps> = (props) => {
  // 如果没有详情表单则不渲染
  if (props.node.detailForms.length < 1) return <></>;

  // 状态管理当前激活的标签页
  const [activeTabKey, setActiveTabKey] = useState(
    props.splitDetailFormId || props.node.detailForms[0].id,
  );
  /**
   * 加载标签页项
   * 根据配置过滤并生成标签页
   */
  const loadItems = () => {
    return (
      props.node.detailForms
        // 过滤表单（如果有独立展示ID则只保留该表单）
        .filter((form) => {
          if (props.splitDetailFormId) return form.id === props.splitDetailFormId;
          return true;
        })
        // 根据业务规则过滤不可见表单
        .filter(
          (form) =>
            !props.service.model.rules?.find(
              (a) => a.destId == form.id && a.typeName == 'visible' && !a.value,
            ),
        )
        // 生成标签页配置
        .map((form, index) => ({
          key: form.id,
          forceRender: true, // 强制渲染以确保状态保持
          label: form.name, // 标签页标题
          // 标签页内容
          children: (
            <DetailTable
              index={index}
              activeTabKey={activeTabKey}
              allowEdit={props.service.allowEdit}
              info={
                props.node.forms.find((item) => item.id == form.id) ??
                ({} as model.FormInfo)
              }
              form={form}
              node={props.node}
              service={props.service}
              wareHousing={props.wareHousing}
              dataChange={props.dataChange}
            />
          ),
        }))
    );
  };

  return (
    <Tabs
      items={loadItems()} // 标签页项
      activeKey={activeTabKey} // 当前激活的标签
      onChange={(key) => setActiveTabKey(key)} // 切换标签回调
    />
  );
};

export default DetailForms;
