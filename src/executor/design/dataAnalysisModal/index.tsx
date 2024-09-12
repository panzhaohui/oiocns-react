import FullScreenModal from '@/components/Common/fullScreen';
import OpenFileDialog from '@/components/OpenFileDialog';
import { FullEntityColumns } from '@/config/column';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { FieldModel } from '@/ts/base/model';
import { IForm } from '@/ts/core';
import { downloadBase64Image } from './utils';
import { fieldConvert, getUuid, tryParseJson, userFormatFilter } from '@/utils/tools';
import { message } from 'antd';
import html2canvas from 'html2canvas';
import _ from 'lodash';
import React, { useEffect, useMemo, useState } from 'react';
import { FieldInfo } from 'typings/globelType';
import Charts from './components/Charts';
import CustomForm from './components/CustomForm';
import styles from './index.module.less';
import { transformConditions, mergeConditions } from './utils';

interface IProps {
  current: IForm;
  finished: () => void;
}
let originalOptions: any;

/**
 * 表单数据分析
 */
const DataAnalysisModal: React.FC<IProps> = ({ current, finished }: IProps) => {
  const [center, setCenter] = useState(<></>);
  const [fields, setFields] = useState<FieldInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded] = useAsyncLoad(async () => {
    const resultFields = FullEntityColumns(await current.loadFields());
    setFields(fieldConvert(resultFields as FieldModel[]));
  }, [current]);
  const [isCaptureContent, setIsCaptureContent] = useState(false);
  const [dataSource, setDataSource] = useState<any>([]);

  // 图表配置
  const [formData, setFormData] = useState<any>({
    id: getUuid(),
    formId: current.id,
    name: current.metadata.name,
    mode: '2d',
    chartType: 'PieChart',
    scatterDimension: undefined,
    flattenDimension: undefined,
    aggregateDimension: undefined,
    thumbnail: '/public/img/dashboardTemplate/pie_chart_img.png',
  });

  useEffect(() => {
    // 不覆盖表单的数据过滤条件
    if (current?.metadata?.options) {
      originalOptions = _.cloneDeep(current?.metadata?.options);
    }
    return () => {
      resetMetaOptions();
      originalOptions = null;
    };
  }, []);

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
    if (current?.metadata?.options) {
      current.metadata.options = originalOptions;
    }
  };

  /**
   * 是否有属性和数据源
   * @returns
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
   * 推送到模板
   */
  const handleShowView = () => {
    if (!hasValidAttributesAndData()) {
      message.error('暂无数据');
      return;
    }

    setCenter(
      <OpenFileDialog
        multiple
        title={`选择`}
        accepts={['数据模板']}
        rightShow={false}
        rootKey={current.directory.key}
        showFile
        onCancel={() => setCenter(<></>)}
        onOk={async (files) => {
          if (files.length > 0) {
            for (const item of files) {
              const newChartItem = {
                ...formData,
              };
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
          setCenter(<></>);
        }}
      />,
    );
  };

  const setFilterCondition = (value: string, text: string) => {
    if (!current.metadata.options?.dataRange) {
      current.metadata.options!.dataRange = {};
    }
    if (tryParseJson(value)) {
      current.metadata.options!.dataRange!.filterExp = value;
      current.metadata.options!.dataRange!.filterDisplay = text;
    } else {
      current.metadata.options!.dataRange!.filterExp = undefined;
      current.metadata.options!.dataRange!.filterDisplay = undefined;
    }
    loadThing();
  };

  /**
   * 加载表单数据
   * @returns
   */
  const loadThing = async () => {
    try {
      let loadOptions: any = {};
      loadOptions.filter = await userFormatFilter(loadOptions.filter, current);
      loadOptions.filter = current.parseFilter(loadOptions.filter);
      const classify = current.parseClassify();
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
      const { data } = await current.loadThing(loadOptions);
      if (Array.isArray(data) && data.length > 0) {
        setLoading(false);
        setDataSource(data);
      } else {
        message.error('暂无数据源');
        setLoading(false);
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
      const {
        mode,
        scatterDimension,
        flattenDimensionRaw,
        aggregateDimension,
        conditions,
      } = values;
      if (
        (mode === '2d' &&
          (typeof scatterDimension === 'undefined' ||
            typeof aggregateDimension === 'undefined')) ||
        (mode === '2d' &&
          (typeof scatterDimension === 'undefined' ||
            typeof flattenDimensionRaw === 'undefined' ||
            typeof aggregateDimension === 'undefined'))
      ) {
        message.error('请选择纬度');
        return;
      }

      setLoading(true);
      if (conditions) {
        const conditionsValue = await transformConditions(conditions, current);
        const filterDisplayStr = originalOptions?.dataRange?.filterDisplay;
        // 表单上有条件
        if (filterDisplayStr) {
          const filterDisplay =
            typeof filterDisplayStr === 'string'
              ? JSON.parse(filterDisplayStr)
              : filterDisplayStr;
          const conditionsValues = JSON.stringify(
            mergeConditions(filterDisplay, conditionsValue),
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

  return (
    <FullScreenModal
      open
      centered
      width={'90vw'}
      destroyOnClose
      title={current.name + '(数据分析)'}
      footer={null}
      bodyStyle={{ padding: 0, margin: 0 }}
      style={{ padding: 0, margin: 0 }}
      onCancel={finished}>
      <div className={styles['dataAnalysisModal']}>
        <div className={styles['dataAnalysisModal-header']}>
          <CustomForm
            current={current}
            isCaptureContent={isCaptureContent}
            formData={formData}
            fields={fields}
            loading={loading}
            loaded={loaded}
            onShowView={handleShowView}
            onSetCaptureContent={() => setIsCaptureContent(true)}
            onResetFormData={() => {
              resetMetaOptions();
              setDataSource([]);
            }}
            onUpdateFormData={(values: any) => handleUpdateFormData(values)}
            onUpdateChart={(values: any) => handleGenerateChart(values)}
          />
        </div>
        <div className={styles['dataAnalysisModal-content']}>
          {useMemo(() => {
            return (
              <Charts
                current={current}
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
      {center}
    </FullScreenModal>
  );
};
export default DataAnalysisModal;
