import React, { useState, useEffect, Suspense, lazy, useCallback, useMemo } from 'react';
import ToolBar from './components/tool';
import cls from './index.module.less';
import { IReport, orgAuth } from '@/ts/core';
import { Emitter } from '@/ts/base/common';
import { Tabs, Modal, Form, Input, message, Button, Upload, Select } from 'antd'; // 引入Upload
import { UploadOutlined } from '@ant-design/icons'; // 引入图标
import { XAttribute, XCells, XFloatRowsInfo, XSheet, XVariables } from '@/ts/base/schema';
import SelectIcon from '@/components/Common/IconSelect';
import { NodeType, ReportTreeNodeTypes } from '@/ts/base/enum';

const HotTableView = lazy(() => import('./components/hotTable'));

interface IProps {
  current: IReport;
  notityEmitter: Emitter;
  selectCellItem: (cell: XCells | undefined) => void;
  selectRow: (rowInfo: XFloatRowsInfo | undefined) => void;
}

const ReportDesign: React.FC<IProps> = ({
  current,
  notityEmitter,
  selectCellItem,
  selectRow,
}) => {
  const [reportChange, setReportChange] = useState<any>();
  const [changeType, setChangeType] = useState<string>('');
  const [classType, setClassType] = useState<string | undefined>('');
  const [sheetList, setSheetList] = useState<XSheet[]>([]);
  const [cellStyle, setCellStyle] = useState<any>();
  const [key, setKey] = useState<string>('');
  const [activeKey, setActiveKey] = useState<string>(sheetList[0]?.code);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('add');
  const [tabsKey, setTabsKey] = useState<string>('');
  const [form] = Form.useForm();

  // 新增：用于存储从文件上传后解析得到的 sheets 数据
  const [uploadedSheets, setUploadedSheets] = useState<any>();

  useEffect(() => {
    console.log('current', current);
    /** 获取报表数据，没有数据默认给个sheet页 */
    let sheetListData: XSheet[] = current.metadata?.sheets
      ? Object.values(current.metadata?.sheets)
      : [
          {
            name: current.metadata.name,
            code: 'sheet1',
            sheetConfig: {},
            cells: {},
          },
          {
            name: '变量集',
            code: 'variableSheet',
            sheetConfig: {},
            cells: {},
          },
        ];
    setActiveKey(sheetListData[0].code);
    setSheetList(sheetListData);
  }, [current.metadata]);

  const onEdit = useCallback(
    (
      targetKey: React.MouseEvent | React.KeyboardEvent | string,
      action: 'add' | 'remove',
    ) => {
      if (action === 'add') {
        setStatus('add');
        setOpen(true);
      } else {
        remove(targetKey);
      }
    },
    [],
  );

  const remove = useCallback(
    (targetKey: React.MouseEvent | React.KeyboardEvent | string) => {
      setSheetList((prev) => {
        const newPanes = prev.filter((item) => item.code !== targetKey);
        let newActiveKey = activeKey;
        if (newPanes.length && newActiveKey === targetKey) {
          const lastIndex = prev.findIndex((item) => item.code === targetKey) - 1;
          newActiveKey = lastIndex >= 0 ? newPanes[lastIndex].code : newPanes[0].code;
        }
        setActiveKey(newActiveKey);
        return newPanes;
      });
    },
    [activeKey],
  );

  const handleAdd = useCallback(() => {
    form.validateFields().then((values) => {
      let newItem: XSheet;
      if (status === 'edit') {
        const sheetIndex = sheetList.findIndex((sheet) => sheet.code === activeKey);
        if (sheetList[sheetIndex]) {
          newItem = {
            ...sheetList[sheetIndex],
            name: values.name,
            code: values.code,
            category: values.category,
            icon: values.icon,
          };
          sheetList[sheetIndex] = newItem;
        }
      } else {
        newItem = {
          name: values.name,
          code: values.code,
          category: values.category,
          icon: values.icon,
          sheetConfig: {},
          cells: {},
        };
        const index = sheetList.findIndex((sheet) => sheet.code === 'variableSheet');
        setSheetList([...sheetList.slice(0, index), newItem, ...sheetList.slice(index)]);
      }
      setActiveKey(newItem!.code);
      setTabsKey(Math.random().toString(36));
      setOpen(false);
      form.resetFields();
    });
  }, [form, status, sheetList, activeKey]);

  const handleDataUpdata = useCallback(
    async (index: number, data: XSheet) => {
      sheetList[index] = data;

      if (index + 1 === sheetList.length) {
        const res = await createAttr(sheetList);
        await onSave(res);
      }
    },
    [sheetList],
  );

  const createAttr = useCallback(
    async (sheetList: XSheet[]) => {
      let attrs: XAttribute[] = current.metadata.attributes;
      for (const sheet of sheetList) {
        if (sheet.code !== 'variableSheet') {
          if (!sheet.attributeId) {
            const item: any = await current.createReportAttribute({
              code: sheet.code,
              isChangeSource: false,
              isChangeTarget: false,
              name: sheet.name + '-' + sheet.code,
              remark: sheet.name + '-' + sheet.code,
              valueType: '对象型',
            });
            const attr: XAttribute = {
              propId: item.id,
              property: item,
              ...item,
              rule: '{}',
              options: {
                visible: true,
                isRequired: false,
              },
              formId: current.id,
              authId: orgAuth.SuperAuthId,
              widget: '对象型',
            };
            sheet.attributeId = attr.id;
            attrs.push(attr);
          }
          for (const cell of Object.values(sheet.cells)) {
            if (cell.rule.value?.type === '属性型' && cell.rule.value.valueString) {
              if (!attrs.some((a) => a.propId === cell.rule.value?.valueString.propId)) {
                attrs = [...attrs, cell.rule.value.valueString];
              }
            }
          }
          if (sheet.sheetConfig?.floatRowsSetting) {
            for (const floatRow of sheet.sheetConfig.floatRowsSetting) {
              if (!floatRow.attributeId) {
                const floatRowItem: any = await current.createReportAttribute({
                  code: floatRow.floatRowCode,
                  isChangeSource: false,
                  isChangeTarget: false,
                  name: `${sheet.name}.floatRow-${floatRow.floatRowCode}`,
                  remark: `${sheet.name}.floatRow-${floatRow.floatRowCode}`,
                  valueType: '对象型',
                });
                const attr: XAttribute = {
                  propId: floatRowItem.id,
                  property: floatRowItem,
                  ...floatRowItem,
                  rule: '{}',
                  options: { visible: true, isRequired: false },
                  formId: current.id,
                  authId: orgAuth.SuperAuthId,
                  widget: '对象型',
                };
                floatRow.attributeId = attr.id;
                attrs.push(attr);
              }
              for (const info of floatRow.rowsInfo) {
                if (info.rule.value?.type === '属性型' && info.rule.value.valueString) {
                  if (
                    !attrs.some((a) => a.propId === info.rule.value?.valueString.propId)
                  ) {
                    attrs = [...attrs, info.rule.value.valueString];
                  }
                } else if (info.valueType === '分类型' && info.categoryConfig) {
                  const categoryAttr = info.categoryConfig;
                  if (!attrs.some((a) => a.propId === categoryAttr.propId)) {
                    attrs = [...attrs, categoryAttr];
                  }
                }
              }
            }
          }
        }
      }

      current.metadata.attributes = attrs;
      return sheetList;
    },
    [current],
  );

  const onSave = useCallback(
    async (sheets: XSheet[]) => {
      const sheetsJson: any = {};
      let variables: XVariables = {};
      sheets.forEach((item, index) => {
        sheetsJson[index] = item;
        if (item.code == 'variableSheet') {
          const cells = item.cells;
          Object.keys(cells).forEach((key) => {
            const { rule } = cells[key];
            if (rule?.value) {
              variables[key] = rule;
            }
          });
        }
      });

      // 2. 如果有上传的内容，则优先使用上传后的内容
      //    否则使用本地生成的 sheetsJson
      const finalSheetsJson = uploadedSheets ? uploadedSheets : sheetsJson;

      current.metadata.variables = variables;
      current.metadata.sheets = finalSheetsJson;
      current.metadata.reportId = 'snowId()';
      await current.save();
      message.success('保存成功');
    },
    [current, uploadedSheets],
  );

  const editSheet = useCallback(() => {
    const sheet = sheetList.find((sheet) => sheet.code === activeKey);
    if (sheet) {
      form.setFieldValue('name', sheet.name);
      form.setFieldValue('code', sheet.code);
      form.setFieldValue('category', sheet.category);
      form.setFieldValue('icon', sheet.icon);
      setStatus('edit');
      setOpen(true);
    }
  }, [sheetList, activeKey, form]);

  // 读取上传文件
  const uploadProps = {
    name: 'file',
    accept: '.txt',
    beforeUpload: async (file: File) => {
      try {
        const text = await file.text();
        const jsonData = JSON.parse(text);
        // jsonData 的结构要与你的 sheetList 结构匹配，否则后面渲染会出错
        setUploadedSheets(jsonData);
        setSheetList(Object.values(jsonData));

        message.success('文件上传并解析成功！');
      } catch (error) {
        message.error('文件解析失败，请确认文件为正确的 JSON 格式。');
      }
      // 返回 false 阻止 antd 默认上传
      return false;
    },
  };

  const loadContent = useMemo(() => {
    if (sheetList.length < 1) return <></>;
    const loadItems = () => {
      return sheetList.map((sheet, index) => ({
        key: sheet.code,
        label: sheet.name,
        forceRender: true,
        closable: sheet.code !== 'variableSheet',
        children: (
          <Suspense fallback={<div>Loading...</div>}>
            <HotTableView
              key={sheet.code}
              updateKey={key}
              current={current}
              notityEmitter={notityEmitter}
              handEcho={(cellStyle: any) => {
                setCellStyle(cellStyle);
              }}
              selectCellItem={selectCellItem}
              selectRow={selectRow}
              onUpdate={(data) => handleDataUpdata(index, data)}
              sheet={sheet}
              reportChange={reportChange}
              changeType={changeType}
              classType={classType}
            />
          </Suspense>
        ),
      }));
    };
    return (
      <Tabs
        key={tabsKey}
        tabBarExtraContent={
          <div>
            {activeKey !== 'variableSheet' && <Button onClick={editSheet}>编辑</Button>}
          </div>
        }
        tabPosition={'bottom'}
        type="editable-card"
        items={loadItems()}
        activeKey={activeKey}
        onEdit={onEdit}
        onChange={(key) => setActiveKey(key)}
      />
    );
  }, [
    sheetList,
    key,
    current,
    notityEmitter,
    selectCellItem,
    selectRow,
    handleDataUpdata,
    reportChange,
    changeType,
    classType,
    activeKey,
    onEdit,
    tabsKey,
    editSheet,
  ]);

  return (
    <div className={cls['report-content-box']}>
      <div className={cls['report-tool-box']}>
        <ToolBar
          cellStyle={cellStyle}
          handClick={(value: string | any, type: string, classType?: any) => {
            setKey(Math.random().toString(36));
            setReportChange(value);
            setChangeType(type);
            setClassType(classType);
          }}
        />
        <Upload {...uploadProps}>
          <Button icon={<UploadOutlined />}>上传json类型文件</Button>
        </Upload>
      </div>

      {loadContent}

      <Modal
        title={status === 'add' ? '新建表格' : '编辑表格'}
        open={open}
        onOk={handleAdd}
        onCancel={() => setOpen(false)}>
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="名称"
            rules={[{ required: true, message: '请输入表名!' }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="code"
            label="代码"
            rules={[{ required: true, message: '请输入代码!' }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="category"
            label="类别"
            rules={[{ required: false, message: '请输入类别!' }]}>
            <Select
              options={Object.keys(NodeType)
                .filter((key) => isNaN(Number(key)))
                .map((key) => ({
                  label: ReportTreeNodeTypes[key as keyof typeof ReportTreeNodeTypes],
                  value: NodeType[key as keyof typeof NodeType],
                }))}
              allowClear={true}
            />
          </Form.Item>
          <Form.Item
            name="icon"
            label="图标"
            rules={[{ required: false, message: '请选择图标!' }]}>
            <SelectIcon
              setValue={(icon: string) => {
                form.setFieldValue('icon', icon);
              }}></SelectIcon>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default React.memo(ReportDesign);
