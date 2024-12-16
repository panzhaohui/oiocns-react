import { Emitter } from '@/ts/base/common';
import { IReport, IProperty, orgAuth } from '@/ts/core';
import { Form } from 'devextreme-react';
import { SimpleItem } from 'devextreme-react/form';
import React, { useState, useEffect } from 'react';
import { ValueChangedEvent } from 'devextreme/ui/text_box';
import useObjectUpdate from '@/hooks/useObjectUpdate';
import { Button, Popconfirm } from 'antd';
import OpenFileDialog from '@/components/OpenFileDialog';
import { XCells } from '@/ts/base/schema';
import { excelCellRef } from '../Utils';
import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { model } from '@/ts/base';

interface IRowInfoProps {
  current: IReport;
  cell: XCells;
  notifyEmitter: Emitter;
}

const CellConfig: React.FC<IRowInfoProps> = ({ current, cell, notifyEmitter }) => {
  const [key, forceUpdate] = useObjectUpdate(current);
  const [formData, setFormData] = useState(cell);
  const [center, setCenter] = useState(<></>);
  const [select, setSelect] = useState<model.Rule>();
  const [coords, setCoords] = useState<string>();

  useEffect(() => {
    const coords = excelCellRef({ row: cell.row, col: cell.col });
    setCoords(coords);
    setFormData(cell);
  }, [cell]);

  const notityAttrChanged = () => {
    setFormData({ ...formData });
    notifyEmitter.changCallback('cell', formData);
  };

  const updateRow = (e: ValueChangedEvent) => {
    setFormData((prevFormData) => ({
      ...prevFormData,
      type: e.value,
    }));
    forceUpdate();
  };

  return (
    <>
      <Form
        key={key}
        height={'calc(100vh - 130px)'}
        scrollingEnabled
        formData={formData}
        onFieldDataChanged={notityAttrChanged}>
        <SimpleItem>
          <span>坐标：{coords}</span>
        </SimpleItem>
        <SimpleItem
          dataField="type"
          editorType="dxSelectBox"
          label={{ text: '字段类型' }}
          editorOptions={{
            items: [
              { key: '文本框', text: '文本框' },
              { key: '数字框', text: '数字框' },
              { key: '引用型', text: '引用型' },
            ],
            displayExpr: 'text',
            valueExpr: 'text',
            value: formData?.type || '文本框',
            onValueChanged: (e: ValueChangedEvent) => updateRow(e),
          }}
        />
        {formData?.type === '数字框' && (
          <SimpleItem dataField="accuracy" label={{ text: '精度' }} />
        )}
        {formData?.type === '引用型' && (
          <SimpleItem label={{ text: '引用其他属性' }}>
            <Button
              size="small"
              style={{ marginRight: '5px' }}
              onClick={() =>
                setCenter(
                  <OpenFileDialog
                    title={`选择属性`}
                    accepts={['属性']}
                    rootKey={current.spaceKey}
                    excludeIds={[]}
                    onCancel={() => setCenter(<></>)}
                    onOk={(files) => {
                      (files as IProperty[]).forEach((item) => {
                        formData.attribute = {
                          propId: item.id,
                          property: item.metadata,
                          ...item.metadata,
                          id: 'snowId()',
                          rule: '{}',
                          queryRule: '',
                          options: {
                            visible: true,
                            isRequired: false,
                          },
                          formId: current.id,
                          authId: orgAuth.SuperAuthId,
                        };
                      });
                      notifyEmitter.changCallback('cell', formData);
                      setCenter(<></>);
                    }}
                  />,
                )
              }>
              配置
            </Button>
            {formData.attribute?.name}
          </SimpleItem>
        )}
        <SimpleItem
          dataField="readOnly"
          editorType="dxCheckBox"
          label={{ text: '是否只读' }}
        />
        <SimpleItem
          dataField="isRequired"
          editorType="dxCheckBox"
          label={{ text: '是否必填' }}
        />
        <SimpleItem
          label={{ text: '计算规则', visible: true }}
          render={() =>
            select?.id ? (
              <span>
                <Button type="link" icon={<EditOutlined />} onClick={() => {}}>
                  编辑计算规则
                </Button>
                <Popconfirm
                  key={'delete'}
                  title="确定删除吗？"
                  onConfirm={() => {
                    setSelect(undefined);
                  }}>
                  <Button type="link" icon={<DeleteOutlined />} danger>
                    删除计算规则
                  </Button>
                </Popconfirm>
              </span>
            ) : (
              <Button
                type="link"
                onClick={() => {
                  setSelect(undefined);
                }}>
                添加计算规则
              </Button>
            )
          }
        />
        <SimpleItem
          dataField="isSummary"
          editorType="dxCheckBox"
          label={{ text: '是否汇总计算' }}
        />
        <SimpleItem
          dataField="isComputed"
          editorType="dxCheckBox"
          label={{ text: '标记为受代码规则影响' }}
        />
      </Form>
      {center}
    </>
  );
};

export default CellConfig;
