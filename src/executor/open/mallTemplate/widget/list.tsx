import React, { memo, useEffect, useState } from 'react';
import { IMallTemplate } from '@/ts/core/thing/standard/page/mallTemplate';
import { schema } from '@/ts/base';
import { DataGrid } from 'devextreme-react';
import { Button, Space } from 'antd';
import cls from '../index.module.less';
import { GenerateColumn } from '@/executor/tools/generate/columns';
import { FullThingColumns } from '@/config/column';
import DataDetails from '../components/dataDetails';
import { IForm, IWork } from '@/ts/core';
import { FieldModel } from '@/ts/base/model';

interface IMallList {
  current: IMallTemplate;
  product: schema.XProduct[];
  fields: FieldModel[];
  form: IForm
  onBatchAddCar: (products: schema.XProduct[], staging?: boolean) => void;
  onPurchase: (selectedRows: schema.XProduct[], work: IWork) => void;
}

const MallList = ({ product, current, onBatchAddCar, onPurchase, fields, form }: IMallList) => {
  const _fields = FullThingColumns(fields);
  const [selectedRows, setSelectedRows] = useState([]);
  const [center, setCenter] = useState(<></>);
  const [works, setWorks] = useState<IWork[]>();

  const loadWork = async () => {
    setWorks(await current.findWork());
  };
  useEffect(() => {
    loadWork();
  }, []);
  const onSelectionChanged = (e) => {
    setSelectedRows(e.selectedRowsData);
  };
  return (
    <div className={cls.mallList}>
      {selectedRows.length ? (
        <div className={cls.extraButton}>
          <Space>
            <Button type="primary" onClick={() => onBatchAddCar(selectedRows)}>
              批量加入购物车
            </Button>
            <Button type="primary" onClick={() => onBatchAddCar(selectedRows, true)}>
              批量移除购物车
            </Button>
            {works ? (
              works.map((work) => {
                return (
                  <Button key={work.id} type="primary" onClick={() => onPurchase(selectedRows, work)}>
                    {work.name}
                  </Button>
                );
              })
            ) : (
              <></>
            )}
          </Space>
        </div>
      ) : (
        <></>
      )}
      <DataGrid<schema.XProduct, string>
        keyExpr="id"
        width="100%"
        height="100%"
        showRowLines
        allowColumnReordering
        allowColumnResizing
        columnResizingMode={'widget'}
        showBorders={true}
        dataSource={product}
        scrolling={{
          showScrollbar: 'onHover',
          mode: 'standard',
        }}
        paging={{ enabled: false }}
        selection={{
          mode: 'multiple',
          allowSelectAll: true,
          selectAllMode: 'page',
          showCheckBoxesMode: 'always',
        }}
        rowAlternationEnabled
        hoverStateEnabled
        columnFixing={{ enabled: true }}
        columnChooser={{
          enabled: true,
          mode: 'select',
          height: 500,
          search: {
            enabled: true,
          },
        }}
        onSelectionChanged={onSelectionChanged}
        onRowDblClick={(e) => {
          setCenter(
            <DataDetails
              data={e.data}
              current={current}
              form={form}
              onAddCar={onBatchAddCar.bind(this, [e.data], false)}
              onPurchase={onPurchase}
              onCancel={() => setCenter(<></>)}
            />,
          );
        }}>
        {_fields.map((field) => {
          return GenerateColumn(field, product, 'property');
        })}
      </DataGrid>
      {center}
    </div>
  );
};

export default memo(MallList);
