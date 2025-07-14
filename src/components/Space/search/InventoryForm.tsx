import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
import React, { useEffect, useRef, useState } from 'react';
import { Cascader, Input, Modal, Select } from 'antd';
import { logger } from '@/ts/base/common';
import GenerateThingTable from '@/executor/tools/generate/thingTable';
import CustomStore from 'devextreme/data/custom_store';
import { userFormatFilter } from '@/utils/tools';
import { model, schema } from '@/ts/base';
import { DataGrid } from 'devextreme-react';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { IGoodsShelvesSlot } from '@/ts/core/abstractSpace/standard/goodsShelvesSlot';

interface IProps {
  formType: string;
  current: IWareHousing;
  finished: () => void;
}
const InventoryFrom: React.FC<IProps> = (props: IProps) => {
  const tableProps: IProps = props;
  const [searchKey, setSearchKey] = useState<string>();
  const [searchCode, setSearchCode] = useState<string>();
  const [slot, setSlot] = useState<IGoodsShelvesSlot | undefined>(undefined);
  const [fields, setFields] = useState<model.FieldModel[]>([]);
  const [dataSource, setDataSource] = useState<any>();
  let ref = useRef<DataGrid<schema.XThing, string>>(null);
  const editData: { rows: schema.XThing[] } = { rows: [] };
  useEffect(() => {
    if (tableProps.formType === 'removeFromInventory') {
      loadThings().then((res) => {
        setDataSource(res);
      });
    }
  }, [slot]);
  useEffect(() => {
    if (tableProps.formType === 'addToInventory') {
      loadThings().then((res) => {
        setDataSource(res);
      });
    }
  }, [searchKey, searchCode]);
  useAsyncLoad(async () => {
    setFields((await props.current.form?.loadFields()) || []);
  });
  let modalTitle = '';
  switch (tableProps.formType) {
    case 'addToInventory':
      modalTitle = '上架';
      break;
    case 'removeFromInventory':
      modalTitle = '下架';
      break;
    default:
      return <></>;
  }

  const loadThings = async () => {
    return new CustomStore({
      key: 'id',
      async load(loadOptions: any) {
        loadOptions.filter = await userFormatFilter(
          loadOptions.filter,
          props.current.form,
        );
        const filter = loadOptions.filter;
        loadOptions.filter = props.current.form?.parseFilter(filter);
        const classify = props.current.form?.parseClassify();
        if (loadOptions.filter.length == 0 && Object.keys(classify).length == 0) {
          return { data: [], totalCount: 0 };
        }
        loadOptions.userData = [];
        loadOptions.options = loadOptions.options || {};
        loadOptions.options.match = loadOptions.options.match || {};
        if (props.formType === 'removeFromInventory' && slot) {
          console.log(slot.metadata.inventory)
          loadOptions.options.match['id'] = { _in_: slot.metadata.inventory };
          return props.current.form?.loadThing(loadOptions);
        } else if (props.formType === 'addToInventory' && searchCode && searchKey) {
          loadOptions.options.match[searchCode] = searchKey;
          console.log(loadOptions);
          return props.current.form?.loadThing(loadOptions);
        }
        return {
          // 数据体
          data: [],
          // 分组数量
          groupCount: 0,
          // 聚合运算结果
          summary: [],
          // 总数
          totalCount: 0,
          // 消息
          msg: '',
          // 结果
          success: false,
          // http代码
          code: 0,
        };
      },
    });
  };
  const infoList = () => {
    return (
      <GenerateThingTable
        key={props.current.form?.key}
        reference={ref}
        height={'100%'}
        selection={{
          mode: 'multiple',
          allowSelectAll: true,
          selectAllMode: 'page',
          showCheckBoxesMode: 'always',
        }}
        form={props.current.form?.metadata}
        fields={fields}
        onSelectionChanged={(e) => {
          editData.rows = e.selectedRowsData;
        }}
        dataSource={dataSource}
        remoteOperations={true}
      />
    );
  };
  return (
    <Modal
      destroyOnClose
      title={modalTitle}
      open={true}
      onOk={async () => {
        if (slot && editData.rows.length > 0) {
          let result: boolean = false;
          switch (tableProps.formType) {
            case 'addToInventory':
              result = await tableProps.current.AddToInventory(slot.id, editData.rows);
              break;
            case 'removeFromInventory':
              modalTitle = '下架';
              result = await tableProps.current.RemoveFromInventory(
                slot.id,
                editData.rows.map((item) => item.id),
              );
              break;
            default:
              return;
          }
          if (result) {
            logger.info(`${modalTitle}成功`);
            if (tableProps.formType === 'removeFromInventory') {
              const res = await loadThings();
              setDataSource(res);
            }
          } else {
            //logger.error(`${modalTitle}失败`);
          }
        }
      }}
      onCancel={props.finished}
      okButtonProps={{ disabled: editData.rows.length > 0 }}
      width={'80vw'}>
      <div>
        <Cascader
          style={{ width: '25%', marginBottom: '24px' }}
          placeholder="请选择库位"
          options={tableProps.current.selectOpt}
          onChange={(value) => {
            if (!value || !Array.isArray(value) || !value[1]) {
              setSlot(undefined);
              return;
            }
            try {
              const slot = tableProps.current.shelvesSlots.find(
                (item) => item.id === value[1],
              );
              if (!slot) {
                setSlot(undefined);
                return;
              }
              setSlot(slot);
            } catch (error) {
              setSlot(undefined);
            }
          }}
        />
        {modalTitle === '上架' ? (
          <div
            style={{
              marginBottom: '24px',
              display: 'flex',
              flexDirection: 'row',
            }}>
            <Select
              style={{ width: '25%' }}
              placeholder="请选择查询关键字"
              optionFilterProp="label"
              options={fields.map((item) => {
                return { value: item.code, label: item.name };
              })}
              onChange={(value) => {
                setSearchCode(value);
              }}
            />
            <Input
              style={{ width: '25%', marginLeft: '24px' }}
              placeholder="请输入查询数据"
              allowClear
              onChange={(value) => {
                setSearchKey(value.target.value);
              }}
            />
          </div>
        ) : (
          <></>
        )}
        {infoList()}
      </div>
    </Modal>
  );
};

export default InventoryFrom;
