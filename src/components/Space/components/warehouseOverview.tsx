import React from 'react';
import style from '@/components/Space/less/index.module.less';
import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';

interface IProps {
  warehouse: IWareHousing;
}
// 仓库概览组件
const WarehouseOverview: React.FC<IProps> = ({ warehouse }) => {
  return (
    <>
      <div className={style.panel_section}>
        <h2>仓库概览</h2>

        <div className={style.warehouse_overview}>
          <div className={style.overview_item}>
            <div className={style.label}>仓库名称</div>
            <div className={style.value}>{warehouse.metadata.name}</div>
          </div>
          <div className={style.overview_item}>
            <div className={style.label}>仓库地址</div>
            <div className={style.value}>{warehouse.metadata.address}</div>
          </div>
          <div className={style.overview_item}>
            <div className={style.label}>仓库尺寸</div>
            <div className={style.value}>
              {warehouse.metadata.length}m × {warehouse.metadata.width}m
            </div>
          </div>
          <div className={style.overview_item}>
            <div className={style.label}>货架数量</div>
            <div className={style.value}>{warehouse.shelves?.length}</div>
          </div>
          <div className={style.overview_item}>
            <div className={style.label}>库位总容量</div>
            <div className={style.value}>{warehouse.totalSlotsCapacity()}</div>
          </div>
          <div className={style.overview_item}>
            <div className={style.label}>库位使用容量</div>
            <div className={style.value}>
              {warehouse.usedSlotsCapacity()}/{warehouse.totalSlotsCapacity()}
            </div>
          </div>
          <div className={style.overview_item}>
            <div className={style.label}>库位使用率</div>
            <div className={style.value}>{warehouse.utilization()}%</div>
          </div>
          <div className={style.progress_bar}>
            <div
              className={style.progress_fill}
              style={{
                width: `${warehouse.utilization()}%`,
                backgroundColor:
                  warehouse.utilization() > 90
                    ? '#f44336'
                    : warehouse.utilization() > 70
                    ? '#ff9800'
                    : '#4caf50',
              }}>
              {warehouse.utilization() >= 10 ? `${warehouse.utilization()}%` : ''}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default WarehouseOverview;
