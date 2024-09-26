import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IDirectory, IForm } from '@/ts/core';
import { model, schema } from '@/ts/base';
import { Form } from '@/ts/core/thing/standard/form';
import { HotTable } from '@handsontable/react';
import Handsontable from 'handsontable/base';
import 'handsontable/dist/handsontable.min.css';
import { zhCN } from 'handsontable/i18n';
import {
  CellInfo,
  ReportInfo,
  ReportSettingInfo,
  XFloatRowsInfo,
} from '@/components/DataStandard/ReportForm/types';
import { CellSettings } from 'handsontable/settings';
import { refreshFormData, updataCells } from '@/components/DataStandard/ReportForm/Utils';
import { XAttribute } from '@/ts/base/schema';

interface ViewContentType {
  form: schema.XFormOptions;
  directory: IDirectory;
  readonly: boolean;
  height: string;
}
const ReportViewer: React.FC<ViewContentType> = ({
  form,
  directory,
  readonly,
  height,
}) => {
  const [select, setSelcet] = useState();
  const [fields, setFields] = useState<model.FieldModel[]>([]);
  const metaForm: IForm = new Form(form.metadata, directory);
  metaForm.fields = fields;

  const attrMap = useMemo(() => {
    return metaForm.attributes.reduce<Dictionary<XAttribute>>((a, v) => {
      a[v.id] = v;
      return a;
    }, {});
  }, [metaForm]);

  const [selectMenu, setSelcetMenu] = useState<any>([]);
  const hotRef = useRef<{ hotInstance: Handsontable }>(null!);
  const [cells, setCells] = useState<CellInfo[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (metaForm.metadata.reportDatas) {
      const sheetListData = JSON.parse(metaForm.metadata.reportDatas ?? {});
      const selectItem = Object.values(sheetListData)[0] as ReportInfo;
      if (selectItem) {
        const setting = selectItem.data?.setting || {};
        const datas = selectItem.data?.data || [[]];
        updateHot(setting, datas, setting.floatRowsSetting || []);
      }
    }
  }, []);

  const getReportData = async () => {
    const loadOptions: any = {};
    loadOptions.filter = metaForm.parseFilter(loadOptions.filter);
    const classify = metaForm.parseClassify();
    if (loadOptions.filter.length == 0 && Object.keys(classify).length == 0) {
      return { data: [], totalCount: 0 };
    }
    loadOptions.userData = [];
    if (selectMenu.item?.value) {
      loadOptions.userData.push(selectMenu.item.value);
    } else if (selectMenu.item?.code) {
      loadOptions.options = loadOptions.options || {};
      loadOptions.options.match = loadOptions.options.match || {};
      loadOptions.options.match[selectMenu.item.code] = { _exists_: true };
    }
    try {
      return await metaForm.loadThing(loadOptions);
    } catch (error) {
      return { data: [], totalCount: 0 };
    }
  };

  const updateHot = async (
    setting: ReportSettingInfo,
    data: any[][],
    floatRowsSetting: XFloatRowsInfo[],
  ) => {
    const hot = hotRef.current.hotInstance;
    const result = updataCells(setting, data, attrMap, fields, true, null);
    const cells: CellSettings[] = result.cells;
    data = result.data;

    floatRowsSetting.forEach((infos) => {
      if (infos.isFloatRows) {
        const mergeCells = infos.mergeCells;
        setting.mergeCells?.push({
          row: mergeCells.xMin,
          col: mergeCells.yMin,
          rowspan: 1,
          colspan:
            mergeCells.yMin > 0
              ? mergeCells.yMax - mergeCells.yMin + 1
              : mergeCells.yMax + 1,
          removed: false,
        });
      }
    });
    setCells(setting?.cells || []);

    console.log(setting, 'setting=====>');

    hot.updateSettings({
      // cell: cells,
      data,
      minCols: setting.col_w.length,
      minRows: setting.row_h.length,
      mergeCells: setting.mergeCells || [],
      rowHeights: setting.row_h,
      colWidths: setting.col_w,
    });
    const reportData = await getReportData();
    console.log(reportData, 'reportData====>');
    let formData: any = {
      after: [],
    };
    const nawData: any = {};
    for (let key in reportData.data[0]) {
      if (key.startsWith('T')) {
        const newKey = key.substring(1);
        nawData[newKey] = reportData.data[0][key];
      } else {
        nawData[key] = reportData.data[0][key];
      }
    }
    formData.after.push(nawData);

    const changes = await refreshFormData(
      formData,
      attrMap,
      setting?.cells || [],
      'primary',
    );
    hot.batch(() => {
      for (const change of changes) {
        hot.setDataAtCell(...change);
      }
    //   floatRowsSetting.forEach((infos) => {
    //     if (infos.isFloatRows) {
    //       const mergeCells = infos.mergeCells;
    //       hot.getCellMeta(mergeCells.xMin, mergeCells.yMin).floatSetting = infos;
    //       hot.getCellMeta(mergeCells.xMin, mergeCells.yMin).renderer = customRenderer;
    //     }
    //   });
    });

    hot.render();

    hot.updateSettings({
      cell: cells,
    });

    setTimeout(() => {
      setReady(true);
    }, 20);
  };

  const customRenderer = async (
    _instance: Handsontable.Core,
    TD: HTMLTableCellElement,
    _row: number,
    _col: number,
    _prop: string | number,
    value: any,
    cellProperties: Handsontable.CellProperties,
  ) => {
    const floatSetting = cellProperties.floatSetting;
    TD.style.padding = '0';
    let fields = await metaForm.loadFields();
    while (TD.firstChild) {
      TD.removeChild(TD.firstChild);
    }
    // 如果value不是一个Handsontable实例，则创建一个新的
    if (!cellProperties.subTableInstance) {
      let subData: any[] = [];
      subData = floatSetting.subData;
      let subContainer = document.createElement('div');
      subContainer.style.width = '100%';
      subContainer.style.height = '231px';
      TD.appendChild(subContainer);
      value = new Handsontable(subContainer, {
        data: subData,
        width: '100%',
        stretchH: 'all',
        colWidths: floatSetting.colWidths,
        licenseKey: 'non-commercial-and-evaluation',
      });
      const updataValueData = () => {
        const result = updataCells(floatSetting, [], attrMap, fields, true, null);
        const cells: CellSettings[] = result.cells;
        value.updateSettings({
          cell: cells,
        });
      };
      const changes = await refreshFormData(
        props.formData,
        attrMap,
        floatSetting.cells,
        floatSetting.coords,
      );
      value.batch(async () => {
        for (const change of changes) {
          value.setDataAtCell(...change);
        }
        updataValueData();
      });
      value.addHook(
        'afterOnCellMouseDown',
        function (_event: MouseEvent, _coords: Handsontable.CellCoords) {},
      );
      cellProperties.subTable = {
        instance: value,
      };
    }
  };

  return (
    <HotTable
      ref={hotRef as any}
      readOnly={readonly}
      customBorders={true}
      rowHeaders={true}
      colHeaders={true}
      manualColumnResize={true}
      manualRowResize={true}
      height={height ?? '100%'}
      language={zhCN.languageCode}
      persistentState={true}
      stretchH="all"
      outsideClickDeselects={false}
      renderAllRows={true}
      licenseKey="non-commercial-and-evaluation"
    />
  );
};

export default ReportViewer;
