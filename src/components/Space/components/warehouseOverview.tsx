import React from 'react';
import style from '@/components/Space/less/index.module.less';
import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
// import { calculateInventory } from '@/components/Space/tool';

interface IProps {
  warehouse: IWareHousing;
  // inventory: ReturnType<typeof calculateInventory>;
}
// 仓库概览组件
const WarehouseOverview: React.FC<IProps> = ({
  warehouse,
  // inventory,
}) => {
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
          {/*<div className={style.overview_item}>*/}
          {/*  <div className={style.label}>库位总数</div>*/}
          {/*  <div className={style.value}>{inventory.totalSlots}</div>*/}
          {/*</div>*/}
          {/*<div className={style.overview_item}>*/}
          {/*  <div className={style.label}>库存总量</div>*/}
          {/*  <div className={style.value}>*/}
          {/*    {inventory.totalStock}/{inventory.totalCapacity}*/}
          {/*  </div>*/}
          {/*</div>*/}
          {/*<div className={style.overview_item}>*/}
          {/*  <div className={style.label}>仓库占用率</div>*/}
          {/*  <div className={style.value}>{inventory.utilization}%</div>*/}
          {/*</div>*/}
          {/*<div className={style.progress_bar}>*/}
          {/*  <div*/}
          {/*    className={style.progress_fill}*/}
          {/*    style={{*/}
          {/*      width: `${inventory.utilization}%`,*/}
          {/*      backgroundColor:*/}
          {/*        inventory.utilization > 90*/}
          {/*          ? '#f44336'*/}
          {/*          : inventory.utilization > 70*/}
          {/*          ? '#ff9800'*/}
          {/*          : '#4caf50',*/}
          {/*    }}>*/}
          {/*    {inventory.utilization >= 10 ? `${inventory.utilization}%` : ''}*/}
          {/*  </div>*/}
          {/*</div>*/}
        </div>
      </div>
    </>
  );
};

export default WarehouseOverview;
