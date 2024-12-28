import React, { useState, useEffect } from 'react';
import HotTableView from './components/hotTable';
import ToolBar from './components/tool';
import cls from './index.module.less';
import { IReport, orgAuth } from '@/ts/core';
import { Emitter } from '@/ts/base/common';
import { Tabs, Modal, Form, Input, message } from 'antd';
import {
  XAttribute,
  XCells,
  XFloatRowsInfo,
  XSheet,
  XSheetCells,
  XVariables,
} from '@/ts/base/schema';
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
  const [activeKey, setActiveKey] = useState(sheetList[0]?.code);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    /** 获取报表数据，没有数据默认给个sheet页 */
    let sheetListData: XSheet[] = current.metadata?.sheets
      ? Object.values(current.metadata?.sheets)
      : [
          {
            name: current.metadata.name,
            code: current.metadata.code,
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
    setSheetList(sheetListData);
  }, []);

  const onEdit = (
    targetKey: React.MouseEvent | React.KeyboardEvent | string,
    action: 'add' | 'remove',
  ) => {
    if (action === 'add') {
      setOpen(true);
    } else {
      remove(targetKey);
    }
  };

  const remove = (targetKey: React.MouseEvent | React.KeyboardEvent | string) => {
    let newActiveKey = activeKey;
    let lastIndex = -1;
    sheetList.forEach((item, i) => {
      if (item.code === targetKey) {
        lastIndex = i - 1;
      }
    });
    const newPanes = sheetList.filter((item) => item.code !== targetKey);
    if (newPanes.length && newActiveKey === targetKey) {
      if (lastIndex >= 0) {
        newActiveKey = newPanes[lastIndex].code;
      } else {
        newActiveKey = newPanes[0].code;
      }
    }
    setSheetList(newPanes);
    setActiveKey(newActiveKey);
  };

  const handleAdd = () => {
    form.validateFields().then((values) => {
      const newItem = {
        name: values.name,
        code: values.code,
        sheetConfig: {},
        cells: {},
      };
      setSheetList([...sheetList, newItem]);
      setActiveKey(newItem.code);
      setOpen(false);
      form.resetFields();
    });
  };

  const handleDataUpdata = async (index: number, data: XSheet) => {
    sheetList[index] = data;

    if (index + 1 === sheetList.length) {
      const res = await createAttr(sheetList);
      await onSave(res);
    }
  };

  const createAttr = async (sheetList: XSheet[]) => {
    let attrs: XAttribute[] = [];
    for (const sheet of sheetList) {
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
      Object.values(sheet.cells).forEach((cell) => {
        if (cell.rule.value?.type === '属性型') {
          attrs = [...attrs, cell.rule.value?.valueString];
        }
      });
      sheet.sheetConfig.floatRowsSetting?.forEach((item) => {
        item.rowsInfo.forEach((info) => {
          if (info.valueType === '引用型') {
            attrs = [...attrs, info.value];
          }
        });
      });
    }

    current.metadata.attributes = attrs;

    return sheetList;
  };

  const onSave = async (sheets: XSheet[]) => {
    const sheetsJson: any = {};
    let variables: XVariables = {};
    sheets.forEach((item, index) => {
      if (item.code == 'variableSheet') {
        const cells = item.cells;
        Object.keys(cells).forEach((key) => {
          const { rule } = cells[key];
          if (rule?.value) {
            variables[key] = rule;
          }
        });
      }
      sheetsJson[index] = item;
    });

    current.metadata.variables = variables;
    current.metadata.sheets = sheetsJson;
    current.metadata.reportId = 'snowId()';
    await current.save();
    message.success('保存成功');
  };

  const loadContent = () => {
    if (sheetList.length < 1) return <></>;
    const loadItems = () => {
      const items: any[] = [];
      sheetList.forEach((sheet, index) => {
        items.push({
          key: sheet.code,
          label: sheet.name,
          forceRender: true,
          children: (
            <HotTableView
              updateKey={key}
              current={current}
              notityEmitter={notityEmitter}
              handEcho={(cellStyle: any) => {
                setCellStyle(cellStyle);
              }}
              selectCellItem={(cell: XCells | undefined) => {
                selectCellItem(cell);
              }}
              selectRow={(rowInfo: XFloatRowsInfo | undefined) => {
                selectRow(rowInfo);
              }}
              onUpdate={(data) => handleDataUpdata(index, data)}
              sheet={sheet}
              reportChange={reportChange}
              changeType={changeType}
              classType={classType}></HotTableView>
          ),
        });
      });
      return items;
    };
    return (
      <Tabs
        tabPosition={'bottom'}
        type="editable-card"
        items={loadItems()}
        activeKey={activeKey}
        onEdit={onEdit}
        onChange={(key) => setActiveKey(key)}
      />
    );
  };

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
          }}></ToolBar>
      </div>
      {loadContent()}
      <Modal
        title="新建表格"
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
        </Form>
      </Modal>
    </div>
  );
};
export default ReportDesign;
