import SchemaForm from '@/components/SchemaForm';
import UploadItem from '@/executor/tools/uploadItem';
import { schema } from '@/ts/base';
import { Input, Select } from 'antd';
import { IDashboardTemplate } from '@/ts/core/thing/standard/page/dashboardTemplate';
import { IDirectory } from '@/ts/core';
import { ProFormColumnsType } from '@ant-design/pro-components';
import { ProFormInstance } from '@ant-design/pro-form';
import React, { useEffect, useRef, useState } from 'react';

const { Option } = Select;
interface Iprops {
  current: IDashboardTemplate;
  currentCard: any;
  finished: (values?: any) => void;
}

/**
 * 数据看板卡片配置
 * @param props
 * @returns
 */
const DashboardCardConfig: React.FC<Iprops> = ({ current, currentCard, finished }) => {
  const [styleType, setStyleType] = useState(currentCard?.cardConfig?.style || 'default');
  const formRef = useRef<ProFormInstance>();
  let initialValue = currentCard?.cardConfig || {
    icon: undefined,
    name: currentCard?.name,
    indexName: currentCard?.cardConfig?.indexName,
    style: 'default',
    size: 'large',
    widthUnit: '%',
    heightUnit: '%',
  };

  useEffect(() => {
    if (currentCard?.cardConfig) {
      formRef.current?.setFieldsValue({
        name: currentCard.cardConfig.name,
      });
    }
  }, [currentCard]);

  const columns: ProFormColumnsType<schema.XForm>[] = [
    {
      title: '卡片图标',
      dataIndex: 'icon',
      colProps: { span: 24 },
      renderFormItem: (_, __, form) => {
        return (
          <UploadItem
            readonly={false}
            typeName={`模块`}
            icon={initialValue.icon}
            onChanged={(values: any) => {
              form.setFieldValue('icon', values);
            }}
            directory={current?.directory as IDirectory}
          />
        );
      },
    },
    {
      title: '卡片名称',
      dataIndex: 'name',
      tooltip: '仅在卡片大小为大时显示',
      readonly: false,
      formItemProps: {
        rules: [{ required: false, message: '名称为必填项' }],
      },
    },
    {
      title: '指标名称',
      dataIndex: 'indexName',
      tooltip: '仅在卡片大小为小时显示',
      readonly: false,
      formItemProps: {
        rules: [{ required: false }],
      },
    },
    {
      title: '卡片样式',
      dataIndex: 'style',
      valueType: 'radio',
      fieldProps: {
        options: [
          {
            label: '系统内置',
            value: 'default',
          },
          {
            label: '自定义',
            value: 'custom',
          },
        ],
      },
    },
    {
      title: '卡片大小',
      dataIndex: 'size',
      valueType: 'radio',
      tooltip: '选择卡片的大小以适应您的布局需求',
      hideInForm: styleType !== 'default',
      fieldProps: {
        options: [
          {
            label: '大',
            value: 'large',
          },
          {
            label: '中',
            value: 'medium',
          },
          {
            label: '小',
            value: 'small',
          },
        ],
      },
    },
    {
      title: '宽度',
      dataIndex: 'widthValue',
      hideInForm: styleType !== 'custom',
      colProps: { span: 12 },
      renderFormItem: (_, __, form) => {
        return (
          <Input.Group compact>
            <Input
              defaultValue={initialValue.widthValue || undefined}
              style={{ width: '60%' }}
              placeholder="请输入数值"
              onInput={(event: any) => {
                form.setFieldValue('widthValue', event.target.value);
              }}
            />
            <Select
              defaultValue={initialValue.widthUnit || '%'}
              style={{ width: '40%' }}
              onChange={(value: any) => {
                initialValue['widthUnit'] = value;
              }}>
              <Option value="%">百分比</Option>
              <Option value="px">绝对值</Option>
            </Select>
          </Input.Group>
        );
      },
    },
    {
      title: '高度',
      dataIndex: 'heightValue',
      hideInForm: styleType !== 'custom',
      colProps: { span: 12 },
      renderFormItem: (_, __, form) => {
        return (
          <Input.Group compact>
            <Input
              defaultValue={initialValue.heightValue || undefined}
              style={{ width: '60%' }}
              placeholder="请输入数值"
              onInput={(event: any) => {
                form.setFieldValue('heightValue', event.target.value);
              }}
            />
            <Select
              defaultValue={initialValue.heightUnit || '%'}
              style={{ width: '40%' }}
              onChange={(value: any) => {
                initialValue['heightUnit'] = value;
              }}>
              <Option value="%">百分比</Option>
              <Option value="px">绝对值</Option>
            </Select>
          </Input.Group>
        );
      },
    },
  ];
  return (
    <>
      <SchemaForm<schema.XForm>
        formRef={formRef}
        open
        title={'卡片配置'}
        width={640}
        columns={columns}
        initialValues={initialValue}
        rowProps={{
          gutter: [24, 0],
        }}
        layoutType="ModalForm"
        onOpenChange={(open: boolean) => {
          if (!open) {
            finished && finished();
          }
        }}
        onValuesChange={async (values: any) => {
          if (Object.keys(values)[0] === 'style') {
            setStyleType(values['style']);
          }
        }}
        onFinish={async (values) => {
          const newValues = Object.assign(initialValue, values);
          finished && finished(newValues);
        }}></SchemaForm>
    </>
  );
};

export default DashboardCardConfig;
