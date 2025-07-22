import React, { ReactNode, useRef, useState } from 'react';
import { model, schema } from '@/ts/base/';
import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
import { FullThingColumns } from '@/config/column';
import { DataGrid, IDataGridOptions, Summary } from 'devextreme-react/data-grid';
import { GenerateColumn } from '@/executor/tools/generate/columns';
import { Button, Modal, Select } from 'antd';
/**
 * 数据表格组件的属性扩展
 * 继承自IDataGridOptions并添加了自定义业务属性
 */
interface DataGridProps extends IDataGridOptions {
  form?: schema.XForm | schema.XView; // 关联的表单或视图元数据
  beforeSource?: schema.XThing[]; // 原始数据（用于数据对比）
  fields: model.FieldModel[]; // 表格列定义
  dataIndex?: 'attribute' | 'property'; // 数据存储位置（属性/特性）
  select?: boolean; // 是否启用行选择
  differences?: any[]; // 差异字段列表（用于高亮显示变更）
  onLockCell?: (params: any) => ReactNode; // 单元格锁定渲染回调
  onRevertValue?: (id: string, field: string, value: any) => void; // 值回滚回调函数
  orderNumber?: string;
  localization?: schema.XThing[];
  onDataChange?: (data: schema.XThing[]) => void;
  wareHousing?: IWareHousing; // 入库服务接口
}

/**
 * 动态生成表格组件
 * 基于字段配置生成可编辑的数据表格
 * @param props 表格配置属性
 */
const GenerateThingTable: React.FC<DataGridProps> = (props) => {
  // 生成完整表格列配置
  const fields = FullThingColumns(props.fields, props.form?.typeName);
  let ref = useRef<DataGrid<schema.XThing, string>>(null);
  const [open, setOpen] = useState<boolean>(false);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [currentEdit, setCurrentEdit] = useState<{
    rowKey: string;
    columnName: string;
    originalValue: any;
  } | null>(null);
  const handleEditingStart = (e: any) => {
    // 确保所有必要字段都存在
    if (!e.key || !e.column?.dataField) return;
    const editInfo = {
      rowKey: e.key as string,
      columnName: e.column.dataField as string,
      originalValue: e.data[e.column.dataField],
    };
    setCurrentEdit(editInfo);
    // 替换为实际字段名
    setOpen(true);
  };
  // 清空单元格值
  const clearCellValue = () => {
    if (!currentEdit || !props.onDataChange) return;
    const instance = ref.current?.instance;
    if (!instance) return;

    try {
      // 获取当前数据源中的所有数据
      const dataSource = instance.getDataSource();
      const allData = [...(dataSource.items() as schema.XThing[])];
      // 找到当前编辑的行
      const rowIndex = allData.findIndex((item) => item.id === currentEdit.rowKey);
      if (rowIndex === -1) return;
      const updatedRow = {
        ...allData[rowIndex],
        [currentEdit.columnName]: null,
      };
      // 更新数据源
      const updatedData = [...allData];
      updatedData[rowIndex] = updatedRow;
      // 直接调用 onDataChange 传递更新后的数据
      props.onDataChange([updatedRow]);
    } catch (error) {
      console.error('出库失败:', error);
    } finally {
      // 关闭模态框
      setOpen(false);
      setSelectedLocation(null);
      setCurrentEdit(null);
    }
  };
  //onOk
  const handleModalOk = () => {
    if (!selectedLocation || !currentEdit || !props.onDataChange) {
      return;
    }
    try {
      // 获取 DataGrid 实例
      const grid = ref.current?.instance;
      if (!grid) return;
      // 获取当前数据源
      const dataSource = grid.getDataSource();
      // 获取所有数据
      const allData = [...(dataSource.items() as schema.XThing[])];
      // 找到当前编辑的行
      const rowIndex = allData.findIndex((item) => item.id === currentEdit.rowKey);
      if (rowIndex === -1) return;
      // 创建新的行数据
      const updatedRow = {
        ...allData[rowIndex],
        [currentEdit.columnName]: selectedLocation,
      };
      // 更新数据源
      const updatedData = [...allData];
      updatedData[rowIndex] = updatedRow;
      // 直接调用 onDataChange 传递更新后的数据
      props.onDataChange([updatedRow]);
    } catch (error) {
      console.error('保存库位失败:', error);
      // 保持模态框打开以便用户重试
    } finally {
      // 关闭模态框
      setOpen(false);
      setSelectedLocation(null);
      setCurrentEdit(null);
    }
  };
  return (
    <div>
      <DataGrid<schema.XThing, string>
        keyExpr="id" // 设置行的唯一标识字段
        width="100%"
        ref={ref}
        height={props.height ?? '100%'}
        columnMinWidth={props.columnMinWidth ?? 80}
        focusedRowEnabled // 启用聚焦行
        allowColumnReordering // 允许列重新排序
        allowColumnResizing // 允许调整列宽
        columnAutoWidth // 自动调整列宽
        showColumnLines // 显示列线
        showRowLines // 显示行线
        rowAlternationEnabled // 启用行交替背景色
        hoverStateEnabled // 启用悬停状态
        columnResizingMode={'widget'} // 列调整模式
        headerFilter={{ visible: true }} // 启用表头筛选
        filterRow={{
          // 根据数据源是否为空决定是否显示筛选行
          visible: Array.isArray(props.dataSource) ? !!props.dataSource?.length : true,
        }}
        columnFixing={{ enabled: true }} // 启用列固定
        scrolling={{
          showScrollbar: 'onHover', // 滚动条显示方式
          mode: 'standard',
        }}
        columnChooser={{
          // 列选择器配置
          enabled: true,
          mode: 'select',
          height: 500,
          search: { enabled: true },
          selection: { allowSelectAll: true },
        }}
        paging={{ enabled: true }} // 启用分页
        pager={{
          // 分页器配置
          visible: true,
          showInfo: true,
          showNavigationButtons: true,
          showPageSizeSelector: true,
          allowedPageSizes: [20, 50, 100, 200, 500],
        }}
        searchPanel={{ width: 300, highlightCaseSensitive: true, visible: true }} // 搜索面板
        showBorders={true} // 显示边框
        editing={{
          // 编辑配置
          mode: 'cell', // 单元格编辑模式
          allowUpdating: true, // 允许更新
          refreshMode: 'reshape',
          selectTextOnEditStart: true,
        }}
        onEditingStart={handleEditingStart}
        //onCellClick={handleCellClick}
        //onCellClick={handleEditingStart}
        // onSaving={(e) => {
        //   e.cancel = true; // 阻止默认保存行为
        //   if (props.onDataChange) {
        //     const changes = e.changes;
        //     const changedData: schema.XThing[] = [];
        //     if (props.dataSource instanceof CustomStore) {
        //       // 获取当前数据源中的所有数据
        //       const currentDataSource = e.component.getDataSource();
        //       const allData = [...(currentDataSource.items() as schema.XThing[])];
        //       changes.forEach((change) => {
        //         if (change.type === 'update') {
        //           const index = allData.findIndex((item) => item.id === change.key);
        //           if (index !== -1) {
        //             // 创建变更数据的副本
        //             const changedItem = {
        //               ...allData[index],
        //               ...change.data,
        //             } as schema.XThing;
        //             // 添加到变更数据列表
        //             changedData.push(changedItem);
        //           }
        //         }
        //       });
        //       // 触发数据变更回调 - 只返回发生变化的数据
        //       props.onDataChange(changedData);
        //     }
        //   }
        // }}
        // 设置行样式
        onRowPrepared={(e) => {
          // 标记为红色的行（如错误数据）
          if (e.data?.redRowFlag) {
            e.rowElement.style.color = 'red';
          }
          // 锁定行（如被他人编辑的行）
          if (e.data?.locks?.exclusion) {
            e.rowElement.style.backgroundColor = '#FFFFE0'; // 浅黄色背景
          }
        }}
        {...props}>
        {fields.map((field) => {
          // 如果有差异字段配置，只渲染差异列
          if (props.differences && props.differences.length > 0) {
            if (props.differences.includes(field.id) || field.id === 'id') {
              return GenerateColumn(
                field,
                props.beforeSource,
                props.dataIndex,
                props.orderNumber,
                props.onRevertValue,
                props.localization,
              );
            }
          } else {
            // 无差异配置时渲染所有列
            return GenerateColumn(
              field,
              props.beforeSource,
              props.dataIndex,
              props.orderNumber,
              props.onRevertValue,
              props.localization,
            );
          }
        })}
        <Summary {...props.summary} /> {/* 汇总行 */}
      </DataGrid>
      <Modal
        destroyOnClose
        title={'选择库位'}
        open={open}
        onCancel={() => {
          setCurrentEdit(null);
          setOpen(false);
        }}
        onOk={handleModalOk}
        width={'40vw'}>
        <div>
          <></>
          <Select
            allowClear
            showSearch
            placeholder="请选择库位"
            defaultValue={currentEdit?.originalValue}
            onChange={(value, option) => {
              if (value && 'label' in option) {
                setSelectedLocation(option.label);
              }
            }}
            filterOption={(input, option) => {
              const inputValue = input.toLowerCase();
              const label = String(option?.label ?? '').toLowerCase();
              const value = String(option?.value ?? '').toLowerCase();
              return label.includes(inputValue) || value.includes(inputValue);
            }}
            style={{ width: '75%' }}
            options={props.wareHousing?.selectOpt()}></Select>
          <Button type="primary" style={{ width: '25%' }} onClick={clearCellValue}>
            出库
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default GenerateThingTable;
