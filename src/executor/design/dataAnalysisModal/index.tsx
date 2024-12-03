import FullScreenModal from '@/components/Common/fullScreen';
import OpenFileDialog from '@/components/OpenFileDialog';
import { FullEntityColumns } from '@/config/column';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { sleep } from '@/ts/base/common';
import { FieldModel } from '@/ts/base/model';
import { IForm } from '@/ts/core';
import { fieldConvert, getUuid, tryParseJson, userFormatFilter } from '@/utils/tools';
import { Form as UIForm, Input, message, Modal } from 'antd';
import { Form } from '@/ts/core/thing/standard/form';
import html2canvas from 'html2canvas';
import _ from 'lodash';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FieldInfo } from 'typings/globelType';
import Charts from './components/CustomCharts';
import CustomForm from './components/CustomForm';
import styles from './index.module.less';
import orgCtrl from '@/ts/controller';
import { downloadBase64Image, mergeConditions, transformConditions } from './utils';

interface IProps {
  current: IForm;
  chart?: any;
  finished: (flag?: boolean) => void;
}
let originalOptions: any;

/**
 * 表单数据分析
 */
const DataAnalysisModal: React.FC<IProps> = ({ current, chart, finished }: IProps) => {
  const [templateCenter, setTemplateCenter] = useState(<></>);
  const [templateConfigModal, setTemplateConfigModal] = useState(<></>);
  const [currentChart, setCurrentChart] = useState<IForm>();
  const [fields, setFields] = useState<FieldInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded] = useAsyncLoad(async () => {
    let resultFields;
    // 编辑图表
    if (chart) {
      let metaForm: IForm;
      const currentCompanys = orgCtrl.user.companys.find(
        (cItem) => cItem.belongId == chart.spaceId,
      );
      if (currentCompanys && currentCompanys?.targets) {
        const subCompanys = currentCompanys?.targets.find(
          (dItem) => dItem.id == chart.targetId,
        );
        metaForm = new Form((current as any).metadata, subCompanys!.directory);
        // 查找引用表单（图表元数据）
        const chartMetaData = await metaForm.loadReferenceForm(chart.formId);
        const dirs = await metaForm.directory.loadAllDirectory();
        const dirItem = dirs.filter((item) => item.id === chartMetaData.directoryId);
        if (Array.isArray(dirItem) && dirItem.length > 0) {
          // 实例化图表表单
          const chartForm = new Form(chartMetaData, dirItem[0]);
          if (chartForm?.metadata?.options) {
            originalOptions = _.cloneDeep(chartForm?.metadata?.options);
          }
          setCurrentChart(chartForm);
          resultFields = FullEntityColumns(await chartForm.loadFields());
        }
      }
    } else {
      current.loadContent();
      await current.load();
      const metaForm: IForm = new Form(current.metadata, current.directory);
      resultFields = FullEntityColumns(await metaForm.loadFields());
    }
    setFields(fieldConvert(resultFields as FieldModel[]));
  }, [current]);
  const [isCaptureContent, setIsCaptureContent] = useState(false);
  const [dataSource, setDataSource] = useState<any>([]);
  const chartName = useRef(current?.metadata?.name);
  // 图表配置
  const [formData, setFormData] = useState<any>({});
  useEffect(() => {
    if (chart) {
      setFormData(chart);
    } else {
      setFormData({
        id: getUuid(),
        formId: current.id,
        name: current.metadata.name,
        mode: '2d',
        chartType: 'PieChart',
        scatterDimension: undefined,
        flattenDimension: undefined,
        aggregateDimension: undefined,
        directoryId: current.directory.directoryId,
        targetId: current.directory.target.id,
        spaceId: current.directory.target.spaceId,
        thumbnail: '/img/dashboardTemplate/pie_chart_img.png',
      });
    }
    // 不覆盖表单的数据过滤条件
    if (current?.metadata?.options && !chart) {
      originalOptions = _.cloneDeep(current?.metadata?.options);
    }
    return () => {
      resetMetaOptions();
      originalOptions = null;
    };
  }, []);

  useEffect(() => {
    // 生成图表
    if (chart && loaded) {
      handleGenerateChart(chart);
    }
  }, [chart, loaded]);

  useEffect(() => {
    if (isCaptureContent) {
      const element = document.querySelector(`.${styles['dataAnalysisModal']}`);
      if (element) {
        html2canvas(element as HTMLElement, {
          backgroundColor: 'white',
          useCORS: true,
          scale: 2,
          height: element.scrollHeight,
          windowHeight: element.scrollHeight,
        })
          .then((canvas) => {
            const imageDataURL = canvas.toDataURL('image/png');
            downloadBase64Image(imageDataURL, formData.name);
          })
          .catch((error) => {
            console.error('Error capturing element:', error);
            message.error('Failed to capture element.');
          });
      }
      setIsCaptureContent(false);
    }
  }, [isCaptureContent]);

  const resetMetaOptions = () => {
    if (chart && currentChart?.metadata?.options) {
      currentChart.metadata.options = originalOptions;
    } else if (current?.metadata?.options) {
      current.metadata.options = originalOptions;
    }
  };

  /**
   * 是否有属性和数据源
   */
  const hasValidAttributesAndData = () => {
    const { mode, scatterDimension, flattenDimension, aggregateDimension } = formData;
    if (
      scatterDimension &&
      aggregateDimension &&
      Array.isArray(dataSource) &&
      dataSource.length > 0
    ) {
      if (mode === '2d') return true;
      if (mode === '3d' && flattenDimension) return true;
    }
    return false;
  };

  /**
   * 推送到模板-设置名称
   */
  const handleShowView = () => {
    if (!hasValidAttributesAndData()) {
      message.error('暂无数据');
      return;
    }
    setTemplateConfigModal(
      <Modal
        title="图表信息"
        open={true}
        onOk={async () => {
          handleSelectView();
          await sleep(300);
          setTemplateConfigModal(<></>);
        }}
        onCancel={() => setTemplateConfigModal(<></>)}>
        <UIForm
          initialValues={{
            chartName: chartName.current,
          }}
          autoComplete="off"
          onValuesChange={(values) => {
            if ('chartName' in values) {
              chartName.current = values['chartName'];
            }
          }}>
          <UIForm.Item label="图表名称" name="chartName">
            <Input placeholder="请输入图表名称" style={{ width: '100%' }} />
          </UIForm.Item>
        </UIForm>
      </Modal>,
    );
  };

  /**
   * 选择某个数据模板
   */
  const handleSelectView = () => {
    setTemplateCenter(
      <OpenFileDialog
        multiple
        title={`选择`}
        accepts={['数据模板']}
        rightShow={false}
        rootKey={current.spaceKey}
        showFile
        onCancel={() => setTemplateCenter(<></>)}
        onOk={async (files) => {
          if (files.length > 0) {
            const newChartItem = {
              ...formData,
              id: !chart && getUuid(),
              name: chartName.current ?? formData?.name,
            };
            for (const item of files) {
              if ('chartList' in item.metadata) {
                if (Array.isArray(item.metadata.chartList)) {
                  item.metadata.chartList.push(newChartItem);
                } else {
                  (item.metadata as any).chartList = [newChartItem];
                }
              } else {
                (item.metadata as any).chartList = [newChartItem];
              }
              await (item as any).update();
            }
          }
          message.success('推送成功');
          setTemplateCenter(<></>);
        }}
      />,
    );
  };

  /**
   * 设置条件
   * @param value
   * @param text
   */
  const setFilterCondition = (value: string, text: string) => {
    const instance = chart ? currentChart : current;
    if (instance) {
      if (!instance.metadata.options?.dataRange) {
        instance.metadata.options!.dataRange = {};
      }
      if (tryParseJson(value)) {
        instance.metadata.options!.dataRange!.filterExp = value;
        instance.metadata.options!.dataRange!.filterDisplay = text;
      } else {
        instance.metadata.options!.dataRange!.filterExp = undefined;
        instance.metadata.options!.dataRange!.filterDisplay = undefined;
      }
    }
    loadThing();
  };

  /**
   * 加载表单数据
   * @returns
   */
  const loadThing = async () => {
    try {
      const instance = chart ? currentChart : current;
      if (instance) {
        let loadOptions: any = {};
        loadOptions.filter = await userFormatFilter(loadOptions.filter, instance);
        loadOptions.filter = instance.parseFilter(loadOptions.filter);
        const classify = instance.parseClassify();
        if (loadOptions.filter.length == 0 && Object.keys(classify).length == 0) {
          return { data: [], totalCount: 0 };
        }
        loadOptions.userData = [];
        loadOptions.options = {
          ...loadOptions.options,
          project: {
            archives: 0,
          },
        };
        const { data } = await instance.loadThing(loadOptions);
        if (Array.isArray(data) && data.length > 0) {
          setLoading(false);
          setDataSource(data);
        } else {
          message.error('暂无数据源');
          setLoading(false);
        }
      }
    } catch (error) {
      setLoading(false);
    }
  };

  /**
   * 更新表单数据
   * @param values
   */
  const handleUpdateFormData = (values: any) => {
    if ('mode' in values) {
      setDataSource([]);
    }
    setFormData({
      ...formData,
      ...values,
    });
  };

  /**
   * 生成图表
   */
  const handleGenerateChart = async (values: any) => {
    try {
      const { mode, scatterDimension, flattenDimension, aggregateDimension, conditions } =
        values;
      if (
        (mode === '2d' &&
          (typeof scatterDimension === 'undefined' ||
            typeof aggregateDimension === 'undefined')) ||
        (mode === '3d' &&
          (typeof scatterDimension === 'undefined' ||
            typeof flattenDimension === 'undefined' ||
            typeof aggregateDimension === 'undefined'))
      ) {
        message.error('请选择纬度');
        return;
      }
      const instance = chart ? currentChart : current;
      setLoading(true);
      if (conditions && instance) {
        const conditionsValue = await transformConditions(conditions, instance);
        const filterExpStr = originalOptions?.dataRange?.filterExp;
        // 表单上有条件
        if (filterExpStr) {
          const filterExp =
            typeof filterExpStr === 'string' ? JSON.parse(filterExpStr) : filterExpStr;
          const conditionsValues = JSON.stringify(
            mergeConditions(filterExp, conditionsValue),
          );
          setFilterCondition(conditionsValues, conditionsValues);
        } else {
          setFilterCondition(
            JSON.stringify(conditionsValue),
            JSON.stringify(conditionsValue),
          );
        }
      } else {
        loadThing();
      }
      setFormData({
        ...formData,
        ...values,
      });
    } catch (error) {
      setLoading(true);
      console.log('error', error);
    }
  };

  /**
   * 更新数据模板的图表
   */
  const handleUpdateChart = () => {
    const tempChartList = _.cloneDeep(current.metadata?.chartList) ?? [];
    const pos = tempChartList.findIndex((item: any) => item.id === formData.id);
    if (pos !== -1) {
      tempChartList[pos] = formData;
    } else {
      tempChartList.push(formData);
    }
    current.metadata.chartList = tempChartList;
    finished && finished(true);
  };

  return (
    <FullScreenModal
      open
      centered
      width={'90vw'}
      destroyOnClose
      title={`${chart ? chart.name : current.name}(数据分析)`}
      footer={null}
      bodyStyle={{ padding: 0, margin: 0 }}
      style={{ padding: 0, margin: 0 }}
      onCancel={() => finished()}>
      <div className={styles['dataAnalysisModal']}>
        <div className={styles['dataAnalysisModal-header']}>
          <CustomForm
            current={current}
            isCaptureContent={isCaptureContent}
            formData={formData}
            fields={fields}
            loading={loading}
            loaded={loaded}
            chart={chart}
            onShowView={handleShowView}
            onSetCaptureContent={() => setIsCaptureContent(true)}
            onResetFormData={() => {
              resetMetaOptions();
              setDataSource([]);
            }}
            onUpdateFormData={(values: any) => handleUpdateFormData(values)}
            onUpdateChart={(values: any) => handleGenerateChart(values)}
            onSave={() => handleUpdateChart()}
          />
        </div>
        <div className={styles['dataAnalysisModal-content']}>
          {useMemo(() => {
            return (
              <Charts
                current={chart ? (currentChart as IForm) : current}
                formData={formData}
                dataSource={dataSource}
                isCaptureContent={isCaptureContent}
                onUpdateFormData={(values: any) => handleUpdateFormData(values)}
                hasValidAttributesAndData={hasValidAttributesAndData}
              />
            );
          }, [dataSource])}
        </div>
      </div>
      {templateCenter}
      {templateConfigModal}
    </FullScreenModal>
  );
};
export default DataAnalysisModal;
