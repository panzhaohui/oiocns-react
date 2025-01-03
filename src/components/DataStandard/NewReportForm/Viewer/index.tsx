import React, { useState, useEffect } from 'react';
import HotTableView from './hotTable';
import { IBelong } from '@/ts/core';
import { Tabs } from 'antd';
import { XSheet } from '@/ts/base/schema';
import { model, schema } from '@/ts/base';
import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { getAggregationDate } from '../Utils/index';
interface IProps {
  data: { [key: string]: any };
  allowEdit: boolean;
  belong: IBelong;
  form: schema.XReport;
  info?: model.FormInfo;
  readonly?: boolean;
  showTitle?: boolean;
  fields: model.FieldModel[];
  rules: model.RenderRule[];
  formData?: model.FormEditData;
  primary: {
    [id: string]: any;
  };
  onValuesChange?: (fieldId: string, value: any, data: any, coord?: any) => void;
  activeTabKey?: string;
  height?: string;
  service: WorkFormService;
}

const WorkReportViewer: React.FC<IProps> = (props) => {
  const [sheetList, setSheetList] = useState<XSheet[]>([]);
  const [activeKey, setActiveKey] = useState(sheetList[0]?.code);
  const [variablesData, setVariablesData] = useState<any>();

  useEffect(() => {
    let sheetListData: XSheet[] = Object.values(props.form?.sheets);
    setSheetList(sheetListData);
  }, []);

  const [loaded] = useAsyncLoad(async () => {
    let datas: any = {};
    if (!props.readonly) {
      const variables = props.form.variables ?? {};
      const promises = Object.keys(variables).map(async (key) => {
        if (variables[key].value?.type === '取数型') {
          const result = await getAggregationDate(
            variables[key].value.valueString,
            props.belong,
          );
          datas[key] = result;
        }
      });
      await Promise.all(promises);
    }
    setVariablesData(datas);
  }, [props.form]);

  if (!loaded) return <></>;

  const loadContent = () => {
    if (sheetList.length < 1) return <></>;
    const loadItems = () => {
      const items: any[] = [];
      sheetList.forEach((sheet) => {
        if (sheet.code !== 'variableSheet') {
          items.push({
            key: sheet.code,
            label: sheet.name,
            forceRender: true,
            children: (
              <HotTableView
                {...props}
                sheet={sheet}
                variablesData={variablesData}></HotTableView>
            ),
          });
        }
      });
      return items;
    };
    return (
      <Tabs
        tabPosition={'bottom'}
        items={loadItems()}
        activeKey={activeKey}
        onChange={(key) => setActiveKey(key)}
      />
    );
  };

  return <div>{loadContent()}</div>;
};
export default WorkReportViewer;
