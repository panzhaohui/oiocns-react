import React from 'react';
import style from '@/components/Space/less/index.module.less';
import ShelfProperties from './shelfProperties';
import WarehouseOverview from './warehouseOverview';
import { XGoodsShelves } from '@/ts/base/schema';
import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
import { IGoodsShelvesSlot } from '@/ts/core/abstractSpace/standard/goodsShelvesSlot';
interface IProps {
  selectedShelf: XGoodsShelves | undefined;
  updateShelf: (shelfId: string, updates: Partial<XGoodsShelves>) => void;
  slots: IGoodsShelvesSlot[];
  warehouse: IWareHousing;
  //inventory: ReturnType<typeof calculateInventory>;
}
// 右侧面板组件
const RightPanel: React.FC<IProps> = ({
  selectedShelf,
  updateShelf,
  slots,
  warehouse,
  //inventory,
}) => {
  return (
    <div className={style.right_panel}>
      {selectedShelf ? (
        <ShelfProperties slots={slots} shelf={selectedShelf} updateShelf={updateShelf} />
      ) : (
        <WarehouseOverview warehouse={warehouse} /> //inventory={inventory} />
      )}
    </div>
  );
};

export default RightPanel;
