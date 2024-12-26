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
import ValidateRule from './reportRule/modal/validateRule';

interface IRowInfoProps {
  current: IReport;
  cell: XCells;
  notifyEmitter: Emitter;
}

const CellConfig: React.FC<IRowInfoProps> = ({ current, cell, notifyEmitter }) => {
  const [key, forceUpdate] = useObjectUpdate(current);
  const [formData, setFormData] = useState<XCells>({
    ...cell,
    rule: cell.rule || {},
  });
  const [center, setCenter] = useState(<></>);
  const [select, setSelect] = useState<model.Rule>();
  const [openType, setOpenType] = useState(0);

  useEffect(() => {
    setFormData(cell);
    setSelect(JSON.parse(cell.rule?.ruleString ?? '{}'));
    forceUpdate();
  }, [cell]);

  const notityAttrChanged = () => {
    setFormData({ ...formData });
    notifyEmitter.changCallback('cell', formData);
  };

  const updatedataType = (e: ValueChangedEvent) => {
    setFormData((prevFormData) => {
      const newRule = {
        ...prevFormData.rule,
        type: e.value,
      };
      return {
        ...prevFormData,
        rule: newRule,
        valueType: '',
      };
    });
    forceUpdate();
  };

  const getcoords = () => {
    return excelCellRef({ row: cell.row, col: cell.col });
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
          <span>坐标：{getcoords()}</span>
        </SimpleItem>
        <SimpleItem
          dataField="rule.value.type"
          editorType="dxSelectBox"
          label={{ text: '数据类型' }}
          editorOptions={{
            items: [
              { key: '固定型', text: '固定型' },
              { key: '输入型', text: '输入型' },
              { key: '函数型', text: '函数型' },
              { key: '属性型', text: '属性型' },
              { key: '引用型', text: '取数型' },
            ],
            displayExpr: 'text',
            valueExpr: 'text',
            value: formData.rule.value?.type || '固定型',
            onValueChanged: (e: ValueChangedEvent) => updatedataType(e),
          }}
        />
        {formData?.rule.value?.type !== '属性型' &&
          formData?.rule.value?.type !== '输入型' &&
          formData?.rule.value?.type !== '' && (
            <SimpleItem
              editorType="dxTextArea"
              dataField="rule.value.valueString"
              label={{ text: '数据值' }}
              editorOptions={{
                height: 120,
              }}
            />
          )}
        {formData?.rule.value?.type === '属性型' && (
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
                      setFormData((prevFormData) => {
                        let newRuleValue = prevFormData.rule.value || {
                          type: '',
                          valueString: null,
                        };
                        (files as IProperty[]).forEach((item) => {
                          newRuleValue.valueString = {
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
                        newRuleValue.type = '属性型';
                        return {
                          ...prevFormData,
                          rule: {
                            ...prevFormData.rule,
                            value: newRuleValue,
                          },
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
            {formData.rule.value.valueString?.name}
          </SimpleItem>
        )}
        {formData?.rule.value?.type !== '属性型' && (
          <SimpleItem
            dataField="valueType"
            editorType="dxSelectBox"
            label={{ text: '数据格式' }}
            editorOptions={{
              items: [
                { key: '文本框', text: '文本框' },
                { key: '数字框', text: '数字框' },
                { key: '日期型', text: '日期型' },
              ],
              displayExpr: 'text',
              valueExpr: 'text',
              value: formData?.valueType,
            }}
          />
        )}
        {formData?.valueType === '数字框' && (
          <SimpleItem dataField="accuracy" label={{ text: '精度' }} />
        )}
        <SimpleItem
          dataField="readOnly"
          editorType="dxCheckBox"
          label={{ text: '是否只读' }}
        />
        {(formData?.rule.value?.type === '输入型' ||
          formData?.rule.value?.type === '属性型') && (
          <SimpleItem
            label={{ text: '校验规则', visible: true }}
            render={() =>
              select?.id ? (
                <span>
                  <Button
                    type="link"
                    icon={<EditOutlined />}
                    onClick={() => {
                      setSelect(JSON.parse(formData.rule?.ruleString ?? '{}'));
                      setOpenType(1);
                    }}>
                    编辑校验规则
                  </Button>
                  <Popconfirm
                    key={'delete'}
                    title="确定删除吗？"
                    onConfirm={() => {
                      setSelect(undefined);
                    }}>
                    <Button type="link" icon={<DeleteOutlined />} danger>
                      删除校验规则
                    </Button>
                  </Popconfirm>
                </span>
              ) : (
                <Button
                  type="link"
                  onClick={() => {
                    setOpenType(1);
                    setSelect(undefined);
                  }}>
                  添加校验规则
                </Button>
              )
            }
          />
        )}
        <SimpleItem
          dataField="rule.isRequired"
          editorType="dxCheckBox"
          label={{ text: '是否必填' }}
        />
        <SimpleItem
          dataField="rule.isSummary"
          editorType="dxCheckBox"
          label={{ text: '是否计算汇总' }}
        />
        {openType == 1 && (
          <ValidateRule
            report={current.metadata}
            onCancel={() => setOpenType(0)}
            current={select as model.NodeValidateRule}
            targetId={getcoords()}
            onOk={(rule) => {
              setSelect(rule);
              if (!formData.rule) {
                formData.rule = {};
              }
              formData.rule.ruleString = JSON.stringify(rule);
              notifyEmitter.changCallback('cell', formData);
              setOpenType(0);
            }}
          />
        )}
      </Form>
      {center}
    </>
  );
};

export default CellConfig;
