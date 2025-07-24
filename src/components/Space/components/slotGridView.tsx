import React from 'react';
import style from '@/components/Space/less/index.module.less';
import { XGoodsShelves } from '@/ts/base/schema';
import { IGoodsShelvesSlot } from '@/ts/core/abstractSpace/standard/goodsShelvesSlot';
interface IProps {
  shelf: XGoodsShelves;
  slots: IGoodsShelvesSlot[];
  onSlotClick: (slot: IGoodsShelvesSlot) => void;
}
// 库位二维网格视图组件
const SlotGridView: React.FC<IProps> = ({ shelf, slots, onSlotClick }) => {
  // 将一维数组转换为二维数组，并按位置排序
  const grid: IGoodsShelvesSlot[][] = [];
  const slotsWithPosition = slots.filter((slot) => slot.metadata.position);
  const sortedSlots = [...slotsWithPosition].sort((a, b) => {
    // 优先按位置排序 [行, 列]
    const posA = a.metadata.position || [0, 0];
    const posB = b.metadata.position || [0, 0];

    // 先比较行位置
    if (posA[0] !== posB[0]) {
      return posA[0] - posB[0];
    }
    // 行相同再比较列位置
    return posA[1] - posB[1];
  });

  // 创建二维网格
  for (let row = 0; row < shelf.rows; row++) {
    grid[row] = [];

    // 找出当前行的所有库位
    const rowSlots = sortedSlots.filter((slot) => slot.metadata.position?.[0] === row);

    // 按列位置排序
    rowSlots.sort(
      (a, b) => (a.metadata.position?.[1] || 0) - (b.metadata.position?.[1] || 0),
    );

    // 填充当前行
    for (let col = 0; col < shelf.cols; col++) {
      if (col < rowSlots.length) {
        grid[row][col] = rowSlots[col];
      }
    }
  }
  // const grid: XGoodsShelvesSlot[][] = [];
  // for (let row = 0; row < shelf.rows; row++) {
  //   const rowSlots: XGoodsShelvesSlot[] = [];
  //   for (let col = 0; col < shelf.cols; col++) {
  //     const index = row * shelf.cols + col;
  //     if (index < slots.length) {
  //       rowSlots.push(slots[index].metadata);
  //     }
  //   }
  //   grid.push(rowSlots);
  // }

  return (
    <div className={style.slot_grid}>
      {grid.map((row, rowIndex) => (
        <div key={`row-${rowIndex}`} className={style.slot_row}>
          {row.map((slot) => {
            const utilization =
              slot.metadata.capacity > 0
                ? Math.round(
                    ((slot.metadata?.inventory?.length ?? 0) / slot.metadata.capacity) *
                      100,
                  )
                : 0;

            let bgColor = '#e8f5e9'; // 空闲
            if (utilization > 90) bgColor = '#ffcdd2'; // 已满
            else if (utilization > 70) bgColor = '#ffe0b2'; // 警告
            else if (utilization > 0) bgColor = '#c8e6c9'; // 使用中

            const isEmpty = slot.metadata.capacity === 0;

            return (
              <div
                key={slot.id}
                className={`${style.slot_cell} ${isEmpty ? style.empty : ''}`}
                style={{ backgroundColor: bgColor }}
                title={isEmpty ? '' : `${slot.name}: ${utilization}%`}
                onClick={() => !isEmpty && onSlotClick(slot)}>
                {!isEmpty && (
                  <div className={style.slot_info}>
                    <div className={style.slot_position}>{slot.metadata.name}</div>
                    <div className={style.slot_utilization}>{utilization}%</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default SlotGridView;
