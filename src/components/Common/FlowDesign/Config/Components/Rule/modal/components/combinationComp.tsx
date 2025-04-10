import React, { useState, useEffect } from 'react';
import { Space, Select, Button } from 'antd';
import { TextArea, TextBox } from 'devextreme-react';
import _ from 'lodash';
import { model, schema } from '@/ts/base';
import { FieldSelect } from '@/components/Common/FlowDesign/Config/Components/Rule/modal/FieldSelect';
import OpenFileDialog from '@/components/OpenFileDialog';
import { IForm, IWork } from '@/ts/core';

interface Iprops {
  targetSource: model.MappingData[];
  detailForms: schema.XForm[];
  combination: model.CombinationType;
  applyType: string;
  work: IWork;
  onValueChange: (combinations: model.CombinationType) => void;
}

const CombinationComp: React.FC<Iprops> = ({
  targetSource,
  detailForms,
  combination,
  applyType,
  work,
  onValueChange,
}) => {
  const [combinations, setCombinations] = useState<model.CombinationType>(combination);
  const [formModel, setFormModel] = useState<boolean>(false);
  const [files, setFiles] = useState<schema.XForm[]>([]);
  useEffect(() => {
    onValueChange({ ...combinations });
    if (Array.isArray(combination?.bizSource)) {
      setFiles(combination.bizSource);
    }
  }, [combinations]);

  const onFieldChange = (fieldObj: {
    [field: string]: model.MappingData | model.MappingData[] | string;
  }) => {
    setCombinations({
      ...combinations,
      ...fieldObj,
    });
  };

  return (
    <Space
      direction="vertical"
      size={15}
      style={{
        width: '100%',
        display: 'flex',
        flexWrap: 'wrap',
        alignContent: 'center',
      }}>
      <TextBox
        label="名称"
        labelMode="floating"
        value={combinations?.name}
        onValueChange={(e) => {
          onFieldChange({
            name: e,
          });
        }}
      />
      <div className="flex items-center">
        <div style={{ marginRight: '16px' }}>
          {applyType === '拆分' ? '拆分前' : '合并后'}资产的选择字段：
        </div>
        <FieldSelect
          style={{ flex: 'auto' }}
          value={combinations?.assetSource}
          onChange={(e: model.MappingData) => {
            onFieldChange({
              assetSource: e,
            });
          }}
          data={targetSource.filter(
            (i) => i.widget === '引用选择框' || i.valueType === '引用型',
          )}
        />
      </div>
      {applyType === '合并' && (
        <div className="flex items-center">
          <div style={{ marginRight: '16px' }}>被合并的资产的关联核销/处置表单：</div>
          <Select
            style={{ width: '180px' }}
            placeholder="请选择表单"
            value={combinations?.verificationFormId}
            onChange={(e) => {
              onFieldChange({
                verificationFormId: e,
              });
            }}
            options={detailForms.map((item) => {
              return {
                label: item.name,
                value: item.id,
              };
            })}></Select>
        </div>
      )}
      {applyType === '拆分' && (
        <React.Fragment>
          <div className="flex items-center">
            <div style={{ marginRight: '16px' }}>拆分的字段：</div>
            <FieldSelect
              style={{ flex: 'auto' }}
              value={combinations?.splitTarget}
              onChange={(e: model.MappingData) => {
                onFieldChange({
                  splitTarget: e,
                });
              }}
              data={targetSource.filter(
                (i) =>
                  i.widget === '数字框' ||
                  i.valueType === '数值型' ||
                  i.valueType === '货币型',
              )}
            />
          </div>
          <div className="flex items-center">
            <div style={{ marginRight: '16px' }}>触发拆分的字段：</div>
            <FieldSelect
              style={{ flex: 'auto' }}
              value={combinations?.splitType}
              onChange={(e: model.MappingData) => {
                onFieldChange({
                  splitType: e,
                });
              }}
              data={targetSource.filter((i) => i.valueType === '选择型')}
            />
          </div>
          <div className="flex items-center">
            <div style={{ marginRight: '16px' }}>拆分后条数的选择字段：</div>
            <FieldSelect
              style={{ flex: 'auto' }}
              value={combinations?.splitNumber}
              onChange={(e: model.MappingData) => {
                onFieldChange({
                  splitNumber: e,
                });
              }}
              data={targetSource.filter(
                (i) =>
                  i.widget === '数字框' ||
                  i.valueType === '数值型' ||
                  i.valueType === '货币型',
              )}
            />
          </div>
          <div className="flex items-center">
            <div style={{ marginRight: '16px' }}>业务依据：</div>
            <span style={{ marginRight: 16 }}>
              {files.length > 0 && files.map((item) => item.name)}
            </span>
            <Button
              type="primary"
              onClick={() => {
                setFormModel(true);
              }}>
              选择
            </Button>
          </div>
        </React.Fragment>
      )}
      {formModel && (
        <OpenFileDialog
          title={`选择表单`}
          rootKey={work.application.key}
          accepts={['表单']}
          excludeIds={files.map((i) => i.id)}
          onCancel={() => setFormModel(false)}
          onOk={(files) => {
            if (files.length > 0) {
              const forms = (files as unknown[] as IForm[]).map((i) => i.metadata);
              console.log('forms', forms);
              setCombinations({
                ...combinations,
                bizSource: forms,
              });
              setFiles(forms);
            }
            setFormModel(false);
          }}
        />
      )}
      <TextArea
        label="备注"
        labelMode="floating"
        onValueChanged={(e) => {
          onFieldChange({
            remark: e.value,
          });
        }}
        value={combinations?.remark}
      />
    </Space>
  );
};
export default CombinationComp;
