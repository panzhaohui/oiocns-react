import { Form } from '@/ts/core/thing/standard/form';
import { IDashboardTemplate } from '@/ts/core/thing/standard/page/dashboardTemplate';
import { getUuid, shareOpenLink } from '@/utils/tools';
import { Chart } from '@antv/g2';
import { Spin, Empty, Button } from 'antd';
import { SyncOutlined } from '@ant-design/icons';
import _ from 'lodash';
import React, { useEffect, useState } from 'react';
import {
  groupAndSummarizeData,
  lookupsFieldUnitById,
  mergeConditions,
  transformConditions,
  transformDataForDisplay,
  simplifyNum,
} from '../../../dataAnalysisModal/utils';
import {
  renderAreaChart,
  renderBarChart,
  renderFunnelChart,
  renderLineChart,
  renderPieOrDonutChart,
  renderRoseChart,
  renderScatterPlot,
  renderSmallAreaChart,
  renderSmallBarChart,
  renderSmallDonutChart,
  renderSmallLineChart,
  renderSmallPieChart,
} from '../../../dataAnalysisModal/utils/chart';
import { mergeData } from './utils';
import { formatDate } from '@/utils';
import styles from './index.module.less';
import orgCtrl from '@/ts/controller';
import { orgAuth } from '@/ts/core/public';
import moment from 'moment';
interface IProps {
  current: IDashboardTemplate;
  pageConfig: any;
  chartList: any;
  reload: boolean;
  flag?: string;
}

/**
 * 数据看板
 * @param param0
 * @returns
 */
const Dashboard: React.FC<IProps> = ({
  reload,
  current,
  chartList,
  pageConfig,
  flag = 'inner',
}) => {
  const cachePath = `chart.${current.id}`;
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cacheUpdateTime, setCacheUpdateTime] = useState(
    formatDate(Date.now(), 'yyyy-MM-dd HH:mm:ss.S'),
  );
  const [pageStyles, setPageStyles] = useState<any>({});
  const [newChartList, setNewChartList] = useState<any>([]);
  const currentCompanys = orgCtrl.user.companys.find(
    (cItem) => cItem.belongId === current.spaceId,
  );
  let metaForm = new Form((current as any).metadata, current?.directory);
  useEffect(() => {
    (async () => {
      if (pageConfig) {
        let newBgImg = null;
        if (pageConfig?.bgImg) {
          newBgImg = JSON.parse(pageConfig?.bgImg);
        }
        setPageStyles(() => {
          const pageStyles = {
            ...pageConfig,
            bgImg: newBgImg,
          };
          return pageStyles;
        });
      }
      if (Array.isArray(chartList) && chartList.length > 0) {
        if (!reload) {
          const tempChartList = chartList.map((item, index) => ({
            ...item,
            key: newChartList[index]['key'] || null,
            dataSource: newChartList[index]['dataSource'] || [],
          }));
          setNewChartList(tempChartList);
          return;
        }
        const cacheChartData: any = await loadChartCache();
        if (
          !cacheChartData ||
          (typeof cacheChartData === 'object' &&
            Object.keys(cacheChartData).length === 0) ||
          cacheChartData?.chartList?.length === 0
        ) {
          // 缓存没有数据
          if (reload) {
            fetchData(chartList);
          }
        } else {
          setCacheUpdateTime(cacheChartData?.updateTime);
          setNewChartList(cacheChartData?.chartList || []);
          setLoaded(true);
          setLoading(false);
        }
      } else {
        setLoaded(true);
      }
    })();
  }, [chartList, pageConfig, reload]);

  const loadChartCache = async () => {
    setLoading(true);
    const result = await currentCompanys?.cacheObj.get(cachePath);
    return result;
  };

  const updateChartCache = (chartList: any) => {
    if (Array.isArray(chartList) && chartList.length > 0) {
      const updateTime = formatDate(Date.now(), 'yyyy-MM-dd HH:mm:ss.S');
      currentCompanys?.cacheObj.set(cachePath, {
        chartList: chartList,
        updateTime: updateTime,
      });
      setCacheUpdateTime(updateTime);
    }
  };

  // 加载数据源
  const fetchData = async (list: any) => {
    setLoading(true);
    if (Array.isArray(list) && list.length > 0) {
      list.forEach((item) => {
        item.key = getUuid();
      });
      const requestData = mergeData(list);
      let tempDataSource: any = {};
      let chartDataSource: any = {};
      const threads = requestData.map(async (item) => {
        // 找到表单所在目录
        const currentCompanys = orgCtrl.user.companys.find(
          (cItem) => cItem.belongId === item.spaceId,
        );
        if (currentCompanys && currentCompanys?.targets) {
          const subCompanys = currentCompanys?.targets.find(
            (dItem) => dItem.id === item.targetId,
          );
          metaForm = new Form((current as any).metadata, subCompanys!.directory);
        }
        const metaData = await metaForm.loadReferenceForm(item.formId);
        const dirs = await metaForm.directory.loadAllDirectory();
        const dirItem = dirs.filter((item) => item.id === metaData.directoryId);
        if (Array.isArray(dirItem) && dirItem.length > 0) {
          // 实例化图表表单
          const chartForm = new Form(metaData, dirItem[0]);
          const filterExpStr = metaData?.options?.dataRange?.filterExp;
          const authExpStr = metaData?.options?.dataRange?.authExp;
          let conditionsValues: any = [];
          if (item?.conditions) {
            conditionsValues = await transformConditions(item.conditions, metaForm);
          }
          if (filterExpStr) {
            const filterExp =
              typeof filterExpStr === 'string' ? JSON.parse(filterExpStr) : filterExpStr;

            conditionsValues = conditionsValues
              ? mergeConditions(filterExp, conditionsValues)
              : filterExp;
          }
          if (authExpStr) {
            const authExpResult = chartForm.parseAuthExp(authExpStr);
            const authExp =
              typeof authExpResult === 'string'
                ? JSON.parse(authExpResult)
                : authExpResult;
            conditionsValues = conditionsValues
              ? mergeConditions(authExp, conditionsValues)
              : authExp;
          }
          const loadOptions = {
            belongId: current.belongId,
            filter: conditionsValues,
            userData: [],
            options: {
              match: {
                isDeleted: false,
              },
              project: {
                archives: 0,
              },
            },
          };
          const { data } = await chartForm.loadThing(loadOptions);
          tempDataSource[item.key] = data;
          tempDataSource[item.formId] = data;
        }
      });
      await Promise.all(threads);
      for (const item of list) {
        const itemData = _.cloneDeep(
          tempDataSource[
            tempDataSource.hasOwnProperty(item.key) ? item.key : item.formId
          ],
        );
        const {
          scatterDimension,
          aggregateDimension,
          scatterDimensionIndex,
          scatterDimensionRaw,
          flattenDimensionRaw,
          aggregateDimensionRaw,
          mode,
          flattenDimension,
          aggregateDimensionIndex,
        } = item;
        chartDataSource[item.key || item.id] = itemData;
        const dataLength = itemData?.length || 0;
        const counts: any = {
          sum: 0,
          avg: 0,
          max: -Infinity,
          min: Infinity,
          count: dataLength,
        };
        if (typeof itemData === 'object' && Object.keys(itemData).length > 0) {
          Object.values(itemData).map((item: any) => {
            const hashField = scatterDimensionRaw
              ? item[`${scatterDimensionRaw?.dataField}`]
              : undefined;
            let summaryField = 0;
            if (hashField) {
              summaryField = aggregateDimensionRaw
                ? item[`${aggregateDimensionRaw?.dataField}`]
                : 0;
            }
            counts.max = Math.max(counts.max, summaryField);
            counts.min = Math.min(counts.min, summaryField);
            counts.sum += Number(summaryField);
            counts.avg = counts.sum / counts.count;
          });
        }
        for (let key in counts) {
          if (key !== 'count') {
            const values = simplifyNum(counts[key]);
            if (typeof values === 'object') {
              counts[key] = values.num;
              counts[`${key}_unit`] = values.unit;
            } else {
              counts[key] = values;
            }
          }
        }
        item.counts = counts;

        let chartData;

        const xName = scatterDimensionRaw?.caption;
        const yName = flattenDimensionRaw?.caption;
        const zName = aggregateDimensionRaw?.caption;
        const fieldType = scatterDimensionRaw?.fieldType;
        const groupedData = await groupAndSummarizeData({
          data: itemData,
          hashDimension: scatterDimension,
          tileDimension: mode == '3d' ? flattenDimension : undefined,
          summaryDimension: aggregateDimension,
          fieldType,
          timeUnit: scatterDimensionIndex,
          stepSize: scatterDimensionIndex,
          hashDimensionRaw: scatterDimensionRaw,
          tileDimensionRaw: flattenDimensionRaw,
        });
        chartData = transformDataForDisplay({
          data: groupedData,
          field: aggregateDimension,
          index: aggregateDimensionIndex,
          mode,
          xName,
          yName,
          zName,
        });
        chartData = _.orderBy(chartData, [xName ?? 'letter', 'count'], ['asc', 'desc']);
        if (
          scatterDimensionRaw?.fieldType === '时间型' ||
          scatterDimensionRaw?.dataType === 'datetime' ||
          scatterDimensionRaw?.fieldType === '日期型' ||
          scatterDimensionRaw?.dataType === 'date'
        ) {
          chartData = _.sortBy(chartData, (item) =>
            moment(item[scatterDimensionRaw.caption], 'YYYY-MM-DD HH:mm:ss'),
          );
        }
        item.dataSource = chartData;
      }
      setNewChartList(list);
      updateChartCache(list);
    }
    setLoaded(true);
    setLoading(false);
  };

  /**
   * 渲染图表
   * @param obj
   * @returns
   */
  const renderChart = async (obj: any) => {
    if (!obj.dataSource) {
      return null;
    }
    const {
      id,
      key,
      chartType,
      aggregateDimension,
      scatterDimensionRaw,
      flattenDimensionRaw,
      aggregateDimensionRaw,
      mode,
      cardConfig,
    } = obj;

    const xName = scatterDimensionRaw?.caption;
    const yName = flattenDimensionRaw?.caption;
    const zName = aggregateDimensionRaw?.caption;
    try {
      const chartData = obj.dataSource;
      const fieldType = scatterDimensionRaw?.fieldType;
      let scatterUnitStr = '',
        aggregateUnitStr = '';
      if (aggregateDimension === 'count') {
        aggregateUnitStr = '个';
      } else {
        const unitResult1 = await lookupsFieldUnitById(
          metaForm,
          aggregateDimensionRaw?.propId || '',
        );
        aggregateUnitStr = unitResult1 ?? '';
      }
      if (fieldType == '货币型' || fieldType == '数值型') {
        const unitResult2 = await lookupsFieldUnitById(
          metaForm,
          scatterDimensionRaw?.propId || '',
        );
        scatterUnitStr = unitResult2 ?? '';
      }
      obj.unit1 = aggregateUnitStr;
      obj.unit2 = scatterUnitStr;

      const chart = new Chart({
        container: key ?? id,
        autoFit: true,
      });
      chart.data(chartData);
      if (mode === '3d') {
        chart
          .encode('x', xName ?? 'letter')
          .encode('y', zName ?? 'count')
          .encode('color', yName ?? 'name');
      }
      if (
        cardConfig &&
        cardConfig?.style === 'default' &&
        (cardConfig?.size === 'medium' || cardConfig?.size === 'small')
      ) {
        switch (chartType) {
          case 'PieChart': // 饼状图
          case 'RoseChart': // 玫瑰图
          case 'FunnelChart': // 漏斗图
            renderSmallPieChart(chart);
            break;
          case 'DonutChart': // 环形图
            renderSmallDonutChart(chart);
            break;
          case 'LineChart': // 折线图
            renderSmallLineChart(
              chart,
              xName,
              yName,
              zName,
              aggregateUnitStr,
              scatterUnitStr,
            );
            break;
          case 'BarChart': // 柱状图
            renderSmallBarChart(chart);
            break;
          case 'ScatterPlot': // 散点图
          case 'AreaChart': // 面积图
            renderSmallAreaChart(
              chart,
              xName,
              yName,
              zName,
              aggregateUnitStr,
              scatterUnitStr,
            );
            break;
          default:
            break;
        }
      } else {
        switch (chartType) {
          case 'PieChart': // 饼状图
          case 'DonutChart': // 环形图
            renderPieOrDonutChart(chart, chartType, aggregateUnitStr, cardConfig);
            break;
          case 'RoseChart': // 玫瑰图
            renderRoseChart(chart, aggregateUnitStr, cardConfig);
            break;
          case 'FunnelChart': // 漏斗图
            renderFunnelChart(chart, aggregateUnitStr, cardConfig);
            break;
          case 'LineChart': // 折线图
            renderLineChart(
              chartData,
              chart,
              xName,
              yName,
              zName,
              aggregateUnitStr,
              scatterUnitStr,
              flag,
              cardConfig,
            );
            break;
          case 'BarChart': // 柱状图
            renderBarChart(
              chartData,
              chart,
              xName,
              yName,
              zName,
              aggregateUnitStr,
              scatterUnitStr,
              flag,
              cardConfig,
            );
            break;

          case 'ScatterPlot': // 散点图
            renderScatterPlot(
              chartData,
              chart,
              xName,
              yName,
              zName,
              aggregateUnitStr,
              scatterUnitStr,
              flag,
              cardConfig,
            );
            break;
          case 'AreaChart': // 面积图
            renderAreaChart(
              chartData,
              chart,
              xName,
              yName,
              zName,
              aggregateUnitStr,
              scatterUnitStr,
              flag,
              cardConfig,
            );
            break;
          default:
            break;
        }
      }
      return chart;
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  return (
    <>
      {loaded ? (
        <>
          {newChartList && Array.isArray(newChartList) && newChartList.length > 0 ? (
            <div
              className={styles.chartsContainer}
              style={{
                background: pageStyles?.bgImg
                  ? `url(${shareOpenLink(
                      pageStyles?.bgImg?.shareLink,
                    )}) no-repeat center / 100% 100%`
                  : 'none',
                backgroundColor: pageStyles?.bgColor || '#f8f8f8',
                height: pageStyles?.heightValue
                  ? `${pageStyles?.heightValue}${pageStyles?.heightUnit}`
                  : '100%',
                width: pageStyles?.widthValue
                  ? `${pageStyles?.widthValue}${pageStyles?.widthUnit}`
                  : '100%',
                overflowX: 'hidden',
                overflowY: 'scroll',
                paddingBottom: `${flag === 'home' ? '100px' : '0px'}`,
              }}>
              <div className={styles.charts_header}>
                <span className={styles.charts_header_time}>
                  上次更新时间：{cacheUpdateTime}
                </span>

                {currentCompanys?.hasAuthoritys([
                  orgAuth.SuperAuthId,
                  orgAuth.RelationAuthId,
                  orgAuth.DataAuthId,
                ]) && (
                  <span className={styles.charts_header_refresh}>
                    <Button
                      className={styles.charts_header_refresh_btn}
                      type="text"
                      icon={<SyncOutlined size={12} />}
                      loading={loading}
                      onClick={() => {
                        fetchData(chartList);
                      }}>
                      更新
                    </Button>
                  </span>
                )}
              </div>

              {Array.isArray(newChartList) &&
                newChartList
                  .filter((item) => !item.isHide)
                  .map((item, index) => {
                    const {
                      cardConfig,
                      name,
                      aggregateDimensionRaw,
                      aggregateDimensionIndex,
                      counts,
                      unit1,
                    } = item;
                    const cardStyles = {
                      background: cardConfig?.bg
                        ? `url(${shareOpenLink(
                            JSON.parse(cardConfig.bg)?.shareLink,
                          )}) no-repeat center / 100% 100%`
                        : cardConfig?.cardBgColor || '#ffffff',
                      boxShadow: cardConfig?.bg ? 'none' : '0px 1px 2px 0px #0000001a',
                      width: `${
                        cardConfig?.style == 'custom'
                          ? cardConfig?.widthValue + cardConfig?.widthUnit
                          : cardConfig?.size === 'large'
                          ? 'calc(50% - 10px)'
                          : cardConfig?.size === 'medium' || cardConfig?.size === 'small'
                          ? 'calc(33.33% - 10px)'
                          : 'calc(50% - 10px)'
                      }`,
                      height: `${
                        cardConfig?.style == 'custom'
                          ? cardConfig?.heightValue + cardConfig?.heightUnit
                          : cardConfig?.size === 'large'
                          ? '444px'
                          : cardConfig?.size === 'medium'
                          ? '176px'
                          : cardConfig?.size === 'small'
                          ? '120px'
                          : '444px'
                      }`,
                    };
                    return (
                      <>
                        {cardConfig &&
                        cardConfig?.style === 'default' &&
                        (cardConfig?.size === 'medium' ||
                          cardConfig?.size === 'small') ? (
                          <div
                            key={item.key}
                            className={`${styles.item} ${styles.item_box}`}
                            style={{
                              ...cardStyles,
                              flexDirection:
                                cardConfig?.size === 'medium' ? 'column' : 'row',
                            }}>
                            <div
                              className={styles.item_box_left}
                              style={{
                                padding:
                                  cardConfig?.size === 'medium' ? '12px 0px 0px' : '24px',
                                width: cardConfig?.size === 'medium' ? '100%' : '50%',
                                textAlign:
                                  cardConfig?.size === 'medium' ? 'center' : 'left',
                              }}>
                              <div
                                className={styles.item_box_left_index}
                                style={{
                                  color:
                                    cardConfig?.indexNameColor || 'rgba(0, 0, 0, 0.6)',
                                }}>
                                {cardConfig?.indexName ||
                                  aggregateDimensionRaw?.caption ||
                                  '数量'}
                              </div>
                              <div className={styles.item_box_left_number}>
                                {/* 数值 */}
                                <span
                                  style={{
                                    color:
                                      cardConfig?.indexValueColor || 'rgba(0, 0, 0, 0.9)',
                                  }}>
                                  {aggregateDimensionRaw
                                    ? aggregateDimensionIndex === 'totalValue'
                                      ? counts.sum
                                      : aggregateDimensionIndex === 'averageValue'
                                      ? counts.avg
                                      : aggregateDimensionIndex === 'maxValue'
                                      ? counts.max
                                      : aggregateDimensionIndex === 'minValue'
                                      ? counts.min
                                      : 0
                                    : counts?.count}
                                </span>

                                {/* 单位 */}
                                <span
                                  className={styles.item_box_left_number_unit}
                                  style={{
                                    color:
                                      cardConfig?.indexValueUnitColor ||
                                      'rgba(0, 0, 0, 0.9)',
                                  }}>
                                  {aggregateDimensionRaw
                                    ? aggregateDimensionIndex === 'totalValue'
                                      ? counts.sum_unit
                                      : aggregateDimensionIndex === 'averageValue'
                                      ? counts.avg_unit
                                      : aggregateDimensionIndex === 'maxValue'
                                      ? counts.max_unit
                                      : aggregateDimensionIndex === 'minValue'
                                      ? counts.min_unit
                                      : 0
                                    : null}
                                  {unit1}
                                </span>
                              </div>
                            </div>
                            <div className={styles.item_box_right}>
                              <ChartItem renderChart={renderChart} item={item} />
                            </div>
                          </div>
                        ) : (
                          <div key={item.key} className={styles.item} style={cardStyles}>
                            <div className={styles.item_head}>
                              {cardConfig?.icon && (
                                <img
                                  className={styles.item_head_icon}
                                  src={shareOpenLink(
                                    JSON.parse(cardConfig?.icon)?.shareLink,
                                  )}
                                />
                              )}
                              <span
                                className={styles.item_head_title}
                                style={{
                                  color: cardConfig?.nameColor || '#000',
                                }}>
                                {cardConfig?.name ?? name}
                              </span>
                            </div>
                            <div className={styles.item_content}>
                              <ChartItem renderChart={renderChart} item={item} />
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })}
            </div>
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="暂无数据"
              style={{ marginTop: '20%' }}
            />
          )}
        </>
      ) : (
        <Spin tip={'配置信息加载中...'}>
          <div style={{ width: '100%', height: '100%' }}></div>
        </Spin>
      )}
    </>
  );
};

const ChartItem = ({ renderChart, item }) => {
  useEffect(() => {
    let chartObj: any, timer: any;

    timer = setTimeout(() => {
      const renderChartItem = async () => {
        // 使用 renderChart 创建图表实例
        chartObj = await renderChart(item);
        // 渲染图表
        chartObj && chartObj.render();
      };
      renderChartItem();
    }, 100);

    // 处理窗口大小变化
    const handleResize = () => {
      chartObj && chartObj.render();
    };
    window.addEventListener('resize', handleResize);

    // 清理图表和事件监听器
    return () => {
      window.removeEventListener('resize', handleResize);
      chartObj && chartObj.destroy(); // 销毁图表实例
      clearTimeout(timer);
    };
  }, [renderChart, item.key, item.id]);

  return <div id={item.key ?? item.id} style={{ width: '100%', height: '100%' }}></div>;
};

export default React.memo(Dashboard);
