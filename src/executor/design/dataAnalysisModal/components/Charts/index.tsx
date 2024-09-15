import { IForm } from '@/ts/core';
import { Chart } from '@antv/g2';
import { Empty, Radio, Space } from 'antd';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import _ from 'lodash';
import { chartType2D, chartType3D } from '../../config';
import styles from '../../index.module.less';
import {
  groupAndSummarizeData,
  transformDataForDisplay,
  lookupsFieldUnitById,
} from '../../utils';

interface IProps {
  current: IForm;
  formData: any;
  dataSource: any;
  isCaptureContent: boolean;
  hasValidAttributesAndData: any;
  onUpdateFormData: Function;
}

const Charts: React.FC<IProps> = ({
  current,
  formData,
  dataSource,
  isCaptureContent,
  onUpdateFormData,
  hasValidAttributesAndData,
}) => {
  const {
    scatterDimension,
    scatterDimensionIndex,
    flattenDimension,
    aggregateDimension,
    aggregateDimensionIndex,
    scatterDimensionRaw,
    flattenDimensionRaw,
    aggregateDimensionRaw,
    mode,
  } = formData;

  const chartRef = useRef<Chart | null>(null);
  const chartId = 'dataAnalysis-chart-container';
  const [chartType, setChartType] = useState('');
  const [chartData, setChartData] = useState<any>([]);
  // 散列纬度单位
  const [scatterUnitStr, setScatterUnitStr] = useState<any>('');
  // 汇总纬度单位
  const [aggregateUnitStr, setAggregateUnitStr] = useState<any>('');
  const xName = scatterDimensionRaw?.caption;
  const yName = flattenDimensionRaw?.caption;
  const zName = aggregateDimensionRaw?.caption;

  useEffect(() => {
    const handleResize = _.debounce(() => {
      chartRef.current && chartRef.current.render();
    }, 300);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      // 清理图表实例，防止内存泄漏
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (mode === '2d') {
      setChartType('PieChart');
    } else {
      setChartType('LineChart');
    }
  }, [mode]);

  const isEmptyData = useCallback(() => {
    return Array.isArray(chartData) && chartData.length === 0;
  }, [chartData]);

  const isArrayWithMinLength = (data: any = chartData, size: number = 30) => {
    if (Array.isArray(data) && data.length > size) {
      return true;
    }
    return false;
  };

  useEffect(() => {
    if (hasValidAttributesAndData()) {
      const fetchData = async () => {
        try {
          if (aggregateDimension === 'count') {
            setAggregateUnitStr('个');
          } else {
            const unitResult1 = await lookupsFieldUnitById(
              current,
              aggregateDimensionRaw?.id || '',
            );
            setAggregateUnitStr(unitResult1 ?? '');
          }

          const fieldType = scatterDimensionRaw?.fieldType;
          if (fieldType == '货币型' || fieldType == '数值型') {
            const unitResult2 = await lookupsFieldUnitById(
              current,
              scatterDimensionRaw?.id || '',
            );
            setScatterUnitStr(unitResult2 ?? '');
          }

          let processedAggregateData;
          const groupedData = await groupAndSummarizeData({
            data: dataSource,
            hashDimension: scatterDimension,
            tileDimension: mode == '3d' ? flattenDimension : undefined,
            summaryDimension: aggregateDimension,
            fieldType,
            timeUnit: scatterDimensionIndex,
            stepSize: scatterDimensionIndex,
            hashDimensionRaw: scatterDimensionRaw,
            tileDimensionRaw: flattenDimensionRaw,
          });
          processedAggregateData = transformDataForDisplay({
            data: groupedData,
            field: aggregateDimension,
            index: aggregateDimensionIndex,
            mode,
            xName,
            yName,
            zName,
          });
          processedAggregateData = _.orderBy(
            processedAggregateData,
            [xName ?? 'letter', 'count'],
            ['asc', 'desc'],
          );
          setChartData(processedAggregateData);
        } catch (error) {
          console.error('Error fetching data:', error);
        }
      };
      fetchData();
    } else {
      console.log('未配置属性或数据源');
    }
  }, [dataSource]);

  const initializeChart = (containerId: string) => {
    return new Chart({
      container: containerId,
      autoFit: true,
    });
  };

  useEffect(() => {
    if (!hasValidAttributesAndData()) return;
    if (isEmptyData()) return;
    if (chartRef.current) {
      chartRef.current.destroy(); // 先销毁已有图表实例
    }
    // 创建新的图表实例
    chartRef.current = initializeChart(chartId);
    chartRef.current.data(chartData);
    if (mode === '3d') {
      chartRef.current
        .encode('x', xName ?? 'letter')
        .encode('y', zName ?? 'count')
        .encode('color', yName ?? 'name');
    }
    // 通用的 tooltip 配置
    const get2dTooltipConfig = (aggregateUnitStr: string) => {
      try {
        return {
          title: (d: any) => d.item,
          items: [
            (d: any) => ({
              name: d.item,
              value: `${d?.count?.toLocaleString()}${aggregateUnitStr}`,
              channel: 'y',
            }),
          ],
        };
      } catch (error) {
        return {};
      }
    };
    const get3dTooltipConfig = (
      xName: string,
      yName: string,
      zName: string,
      scatterUnitStr: string,
      aggregateUnitStr: string,
    ) => {
      try {
        return {
          title: (d: any) => {
            let value = d[xName ?? 'letter'];
            if (typeof value === 'number') {
              value = value.toLocaleString();
            }
            return value + scatterUnitStr;
          },
          items: [
            (d: any) => ({
              name: d[yName ?? 'name'],
              value: `${d[zName ?? 'count']?.toLocaleString()}${aggregateUnitStr}`,
              channel: 'y',
            }),
          ],
        };
      } catch (error) {
        return {};
      }
    };

    // 通用的 legend 配置
    const get3dLegendConfig = () => ({
      color: {
        maxRows: isArrayWithMinLength() ? 2 : 1,
      },
    });

    // 通用的 axis 配置
    const get3dAxisConfig = (unit: string) => ({
      labelFormatter: (datum: any) => {
        return `${datum}${unit}`;
      },
    });

    // 渲染各类型图表的函数
    const renderPieOrDonutChart = (
      chartRef: Chart,
      chartType: string,
      aggregateUnitStr: string,
    ) => {
      chartRef.coordinate({
        type: 'theta',
        outerRadius: 0.8,
        ...(chartType === 'DonutChart' && { innerRadius: 0.5 }),
      });
      chartRef
        .interval()
        .transform({ type: 'stackY' })
        .encode('y', 'percent')
        .encode('color', 'item')
        .legend({
          color: {
            position: 'bottom',
            layout: { justifyContent: 'center' },
            maxRows: 1,
          },
        })
        .label({
          position: 'outside',
          text: (data: any) =>
            `${data.item}: ${data.count.toLocaleString()}${aggregateUnitStr}`,
        })
        .tooltip((data: any) => ({
          name: data.item,
          value: `${(data.percent * 100).toFixed(2)}%`,
        }));
    };
    const renderRoseChart = (chartRef: Chart, aggregateUnitStr: string) => {
      chartRef.coordinate({ type: 'polar', outerRadius: 0.85 });
      chartRef
        .interval()
        .encode('x', 'item')
        .encode('y', 'count')
        .encode('color', 'item')
        .scale('y', { type: 'sqrt' })
        .scale('x', { padding: 0 })
        .axis(false)
        .label({
          position: 'outside',
          text: (data: any) =>
            `${data.item}: ${data.count.toLocaleString()}${aggregateUnitStr}`,
        })
        .legend({
          color: {
            layout: {
              justifyContent: 'center',
            },
            maxRows: 1,
          },
        })
        .animate('enter', { type: 'waveIn' })
        .tooltip(get2dTooltipConfig(aggregateUnitStr));
    };
    const renderFunnelChart = (chartRef: Chart, aggregateUnitStr: string) => {
      chartRef.coordinate({
        transform: [{ type: 'transpose' }],
      });
      chartRef
        .interval()
        .encode('x', 'item')
        .encode('y', 'count')
        .encode('color', 'item')
        .encode('shape', 'funnel')
        .transform({ type: 'symmetryY' })
        .scale('x', { padding: 0 })
        .animate('enter', { type: 'fadeIn' })
        .label({
          text: (d: any) => `${d.item}\u0020\u0020${d.count}${aggregateUnitStr}`,
          position: 'inside',
          transform: [{ type: 'contrastReverse' }],
        })
        .legend({
          color: {
            maxRows: 1,
          },
        })
        .tooltip(get2dTooltipConfig(aggregateUnitStr))
        .axis(false);
    };
    const renderLineChart = (
      chartRef: Chart,
      xName: string,
      yName: string,
      zName: string,
      aggregateUnitStr: string,
      scatterUnitStr: string,
    ) => {
      chartRef
        .scale('x', { range: [0, 1] })
        .scale('y', { nice: true })
        .line()
        .slider('y', isArrayWithMinLength() ? {} : null)
        .slider('x', isArrayWithMinLength() ? {} : null)
        .axis('x', get3dAxisConfig(scatterUnitStr))
        .axis('y', {
          title: zName,
        })
        .encode('shape', 'smooth')
        .legend(get3dLegendConfig())
        .tooltip(
          get3dTooltipConfig(xName, yName, zName, scatterUnitStr, aggregateUnitStr),
        );
      chartRef.point().encode('shape', 'point').tooltip(false);
    };
    const renderBarChart = (
      chartRef: Chart,
      xName: string,
      yName: string,
      zName: string,
      aggregateUnitStr: string,
    ) => {
      chartRef
        .interval()
        .transform({ type: 'dodgeX' })
        .style({
          minWidth: 12,
        })
        .slider('y', isArrayWithMinLength() ? {} : null)
        .slider('x', isArrayWithMinLength() ? {} : null)
        .axis('x', get3dAxisConfig(scatterUnitStr))
        .axis('y', {
          title: zName,
        })
        .legend(get3dLegendConfig())
        .tooltip(
          get3dTooltipConfig(xName, yName, zName, scatterUnitStr, aggregateUnitStr),
        )
        .interaction('elementHighlight', { background: true });
    };
    const renderScatterPlot = (
      chartRef: Chart,
      xName: string,
      yName: string,
      zName: string,
      aggregateUnitStr: string,
    ) => {
      chartRef
        .point()
        .slider('y', isArrayWithMinLength() ? {} : null)
        .slider('x', isArrayWithMinLength() ? {} : null)
        .axis('x', get3dAxisConfig(scatterUnitStr))
        .axis('y', {
          title: zName,
        })
        .legend(get3dLegendConfig())
        .tooltip(
          get3dTooltipConfig(xName, yName, zName, scatterUnitStr, aggregateUnitStr),
        );
    };
    const renderAreaChart = (
      chartRef: Chart,
      xName: string,
      yName: string,
      zName: string,
      aggregateUnitStr: string,
    ) => {
      chartRef
        .area()
        .style('fillOpacity', 0.3)
        .slider('y', isArrayWithMinLength() ? {} : null)
        .slider('x', isArrayWithMinLength() ? {} : null)
        .axis('x', get3dAxisConfig(scatterUnitStr))
        .axis('y', {
          title: zName,
        })
        .tooltip(
          get3dTooltipConfig(xName, yName, zName, scatterUnitStr, aggregateUnitStr),
        );
      chartRef.line().style('strokeWidth', 2).legend(get3dLegendConfig()).tooltip(false);
    };

    switch (chartType) {
      case 'PieChart': // 饼状图
      case 'DonutChart': // 环形图
        renderPieOrDonutChart(chartRef.current, chartType, aggregateUnitStr);
        break;
      case 'RoseChart': // 玫瑰图
        renderRoseChart(chartRef.current, aggregateUnitStr);
        break;
      case 'FunnelChart': // 漏斗图
        renderFunnelChart(chartRef.current, aggregateUnitStr);
        break;
      case 'LineChart': // 折线图
        renderLineChart(
          chartRef.current,
          xName,
          yName,
          zName,
          aggregateUnitStr,
          scatterUnitStr,
        );
        break;
      case 'BarChart': // 柱状图
        renderBarChart(chartRef.current, xName, yName, zName, aggregateUnitStr);
        break;
      case 'ScatterPlot': // 散点图
        renderScatterPlot(chartRef.current, xName, yName, zName, aggregateUnitStr);
        break;
      case 'AreaChart': // 面积图
        renderAreaChart(chartRef.current, xName, yName, zName, aggregateUnitStr);
        break;
      default:
        break;
    }
    chartRef.current.render();
  }, [chartType, chartData]);

  return (
    <>
      {!hasValidAttributesAndData() || isEmptyData() ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          style={{ margin: '100px 0' }}
          description="暂无数据"
        />
      ) : (
        <>
          {hasValidAttributesAndData() && !isCaptureContent && (
            <div className={styles['dataAnalysisModal-content-affix']}>
              <Radio.Group
                defaultValue={chartType}
                onChange={(event) => {
                  const value = event.target.value;
                  const chartItem = (
                    formData['mode'] === '2d' ? chartType2D : chartType3D
                  ).filter((item) => item.id === value);
                  onUpdateFormData({
                    chartType: value,
                    thumbnail: chartItem[0]?.img,
                  });
                  setChartType(value);
                }}>
                <Space direction="vertical">
                  {formData['mode'] == '2d' ? (
                    <>
                      {chartType2D.map((item) => {
                        return (
                          <Radio key={item.id} value={item.id}>
                            {item.text}
                          </Radio>
                        );
                      })}
                    </>
                  ) : (
                    <>
                      {chartType3D.map((item) => {
                        return (
                          <Radio key={item.id} value={item.id}>
                            {item.text}
                          </Radio>
                        );
                      })}
                    </>
                  )}
                </Space>
              </Radio.Group>
            </div>
          )}
          <div
            id={chartId}
            style={{
              width: '92%',
              height: '100%',
              textAlign: 'center',
              marginLeft: '1%',
            }}
          />
        </>
      )}
    </>
  );
};
export default Charts;
