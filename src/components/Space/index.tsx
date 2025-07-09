import React, { useState, useRef, useEffect } from 'react';
import {
  FaMousePointer,
  FaHandPaper,
  FaTrashAlt,
  FaBoxes,
  FaPlus,
  FaMinus,
} from 'react-icons/fa';
import style from './less/index.module.less'; // 导入样式模块
import Header from './components/header';
import Canvas from './components/canvas';
import RightPanel from './components/rightPanel';
import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
import { Tool } from './tool';
import { XGoodsShelves, XGoodsShelvesSlot } from '@/ts/base/schema';
import { logger } from '@/ts/base/common';
import { ISpace } from '@/ts/core/abstractSpace/abstractSpaceInfo';
import { IGoodsShelvesSlot } from '@/ts/core/abstractSpace/standard/goodsShelvesSlot';

interface IProps {
  root: IWareHousing;
}

// 主组件
const WareHousing: React.FC<IProps> = ({ root }) => {
  const PIXELS_PER_METER = 10;
  const [warehouse] = useState<IWareHousing>(root);
  const [selectedShelf, setSelectedShelf] = useState<XGoodsShelves | undefined>(
    undefined,
  );
  const [content, setContent] = useState(warehouse.shelvesSlots);
  const [activeTool, setActiveTool] = useState<string>('select');
  const [scale, setScale] = useState<number>(0.8);
  const [draggingShelf, setDraggingShelf] = useState<string | undefined>(undefined);
  const dragDataRef = useRef({
    startX: 0,
    startY: 0,
    shelfElement: null as HTMLDivElement | null,
    shelfStartPos: [0, 0] as [number, number],
    isClick: true, // 新增：用于区分点击和拖拽
  });

  useEffect(() => {
    const id = warehouse.subscribe(() => {
      loadContent(warehouse, true);
    });
    return () => {
      warehouse.unsubscribe(id);
    };
  }, [warehouse]);

  // 工具列表
  const tools: Tool[] = [
    { id: 'select', name: '选择工具', icon: <FaMousePointer /> },
    { id: 'hand', name: '平移工具', icon: <FaHandPaper /> },
    { id: 'shelf', name: '添加货架', icon: <FaBoxes /> },
    { id: 'delete', name: '删除', icon: <FaTrashAlt /> },
    { id: 'zoom-in', name: '放大', icon: <FaPlus /> },
    { id: 'zoom-out', name: '缩小', icon: <FaMinus /> },
  ];

  const getSlots = (id?: string | undefined): IGoodsShelvesSlot[] => {
    return content.filter(
      (item: IGoodsShelvesSlot) => item.metadata?.goodsShelveId === id,
    );
  };

  /** 加载目录内容 */
  const loadContent = (file: ISpace, reload: boolean) => {
    file.loadContent(reload).then(async () => {
      setContent(warehouse.shelvesSlots);
    });
  };

  // 处理工具选择
  const handleToolSelect = (toolId: string) => {
    setActiveTool(toolId);
    if (toolId === 'zoom-in') {
      setScale((prev) => Math.min(prev * 1.2, 1.5));
    } else if (toolId === 'zoom-out') {
      setScale((prev) => Math.max(prev / 1.2, 0.5));
    } else if (toolId === 'delete') {
      if (!selectedShelf) return;
      root.deleteGoodsShelves(selectedShelf).then((res) => {
        if (res) {
          logger.info(`${selectedShelf.name}删除成功。`);
          setSelectedShelf(undefined);
          setActiveTool('select');
        } else {
          logger.error(`${selectedShelf.name}删除失败。`);
        }
      });
    } else {
      setActiveTool(toolId);
    }
  };

  // 添加新货架
  const addNewShelf = (e: React.MouseEvent) => {
    if (activeTool !== 'shelf') return;
    if (!e.currentTarget) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / (PIXELS_PER_METER * scale) - 1;
    const y = (e.clientY - rect.top) / (PIXELS_PER_METER * scale) - 1;

    const newShelf: XGoodsShelves = {
      id: 'snowId()',
      name: `货架 ${(warehouse.shelves?.length || 0) + 1}`,
      code: `SHELF-${(warehouse.shelves?.length || 0) + 1}`,
      width: 10,
      length: 5,
      rows: 0,
      cols: 0,
      position: [x, y],
    };
    root.addGoodsShelves(newShelf).then((res) => {
      if (res) {
        logger.info(`${newShelf.name}添加成功。`);
      } else {
        logger.error(`${newShelf.name}添加失败。`);
      }
      setActiveTool('select');
    });
  };

  // 更新货架属性
  const updateShelf = (shelfId: string, updates: Partial<XGoodsShelves>) => {
    if (selectedShelf && selectedShelf.id === shelfId) {
      root
        .updateGoodsShelves({ ...selectedShelf, ...updates })
        .then((res) => {
          if (res) {
            logger.info(`${selectedShelf.name}更新成功。`);
            updateSlots(shelfId, updates);
            setSelectedShelf({ ...selectedShelf, ...updates });
          } else {
            logger.error(`${selectedShelf.name}更新失败。`);
          }
        })
        .catch((e) => {
          console.log(e);
        });
    }
  };

  // 更新库位信息
  const updateSlots = (shelfId: string, updates: Partial<XGoodsShelves>) => {
    if (selectedShelf && selectedShelf.id === shelfId) {
      // 计算新的行列数
      const newRows = updates.rows ?? selectedShelf.rows;
      const newCols = updates.cols ?? selectedShelf.cols;

      // 获取当前所有库位
      const currentSlots = getSlots(selectedShelf.id);

      // 创建需要添加的新库位数组
      const slotsToCreate: XGoodsShelvesSlot[] = [];
      // 创建需要删除的库位数组
      const slotsToDelete: IGoodsShelvesSlot[] = [];

      // 1. 找出需要删除的库位
      for (let i = 0; i < currentSlots.length; i++) {
        const slot = currentSlots[i];
        const row = Math.floor(i / selectedShelf.cols);
        const col = i % selectedShelf.cols;

        // 如果库位在新网格范围外，标记为需要删除
        if (row >= newRows || col >= newCols) {
          slotsToDelete.push(slot);
        }
      }

      // 2. 找出需要创建的新库位
      for (let row = 0; row < newRows; row++) {
        for (let col = 0; col < newCols; col++) {
          const oldIndex = row * selectedShelf.cols + col;

          // 检查位置是否超出原网格范围
          const isNewPosition = row >= selectedShelf.rows || col >= selectedShelf.cols;

          // 如果位置超出原网格范围，或者原位置没有库位
          if (isNewPosition || oldIndex >= currentSlots.length) {
            slotsToCreate.push({
              id: 'snowId()',
              name: `库位 ${row + 1}-${col + 1}`,
              code: `SLOT-${selectedShelf.code}-${row + 1}-${col + 1}`,
              goodsShelveId: shelfId,
              position: [row, col],
              width: 1.0,
              height: 0.8,
              capacity: 100,
              inventory: [],
            } as unknown as XGoodsShelvesSlot);
          }
        }
      }

      // 执行删除操作
      if (slotsToDelete.length > 0) {
        for (const slot of slotsToDelete) {
          slot.delete();
        }
      }

      // 执行创建操作
      if (slotsToCreate.length > 0) {
        root.addGoodsShelvesSlot(slotsToCreate).then((results) => {
          if (results) {
            //logger.info(`${slotsToCreate.length}个新库位创建成功`);
          } else {
            //logger.error('部分新库位创建失败');
          }
        });
      }
    }
  };

  // 处理货架拖拽开始
  const handleShelfDragStart = (shelfId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeTool !== 'select') return;

    const shelf = warehouse.shelves.find((s) => s.id === shelfId);
    if (!shelf) return;

    dragDataRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      shelfElement: e.currentTarget as HTMLDivElement,
      shelfStartPos: [...shelf.position] as [number, number],
      isClick: true, // 初始假设是点击
    };

    setDraggingShelf(shelfId);
    setSelectedShelf(shelf);
  };

  // 处理货架拖拽
  const handleShelfDrag = (e: MouseEvent) => {
    if (!draggingShelf || !dragDataRef.current.shelfElement) return;

    const { startX, startY, shelfElement, shelfStartPos } = dragDataRef.current;

    // 计算移动距离
    const deltaX = Math.abs(e.clientX - startX);
    const deltaY = Math.abs(e.clientY - startY);

    // 如果移动距离超过阈值，则视为拖拽
    if (deltaX > 0 || deltaY > 0) {
      dragDataRef.current.isClick = false;
    }

    // 只有确定为拖拽时才更新位置
    if (!dragDataRef.current.isClick) {
      const moveDeltaX = (e.clientX - startX) / (PIXELS_PER_METER * scale);
      const moveDeltaY = (e.clientY - startY) / (PIXELS_PER_METER * scale);

      const newX = Math.max(0, shelfStartPos[0] + moveDeltaX);
      const newY = Math.max(0, shelfStartPos[1] + moveDeltaY);

      // 限制货架在仓库范围内
      const maxX =
        warehouse.metadata.width -
        parseFloat(shelfElement.style.width) / (PIXELS_PER_METER * scale);
      const maxY =
        warehouse.metadata.length -
        parseFloat(shelfElement.style.height) / (PIXELS_PER_METER * scale);
      const clampedX = Math.min(newX, maxX);
      const clampedY = Math.min(newY, maxY);

      // 直接更新元素位置，避免重新渲染
      shelfElement.style.left = `${clampedX * PIXELS_PER_METER * scale}px`;
      shelfElement.style.top = `${clampedY * PIXELS_PER_METER * scale}px`;
    }
  };

  // 处理货架拖拽结束
  const handleShelfDragEnd = () => {
    if (!draggingShelf || !dragDataRef.current.shelfElement) return;

    const { isClick, shelfElement } = dragDataRef.current;

    if (!isClick) {
      // 只有确定为拖拽时才更新位置
      const left = parseFloat(shelfElement.style.left);
      const top = parseFloat(shelfElement.style.top);

      // 转换为仓库坐标（米）
      const x = left / (PIXELS_PER_METER * scale);
      const y = top / (PIXELS_PER_METER * scale);
      // 更新状态
      updateShelf(draggingShelf, { position: [x, y] });
    } else {
      // 如果是点击，已经通过点击事件处理了选中状态
      // 这里可以添加点击时的其他逻辑
    }

    setDraggingShelf(undefined);
  };

  // 全局鼠标事件监听
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      handleShelfDrag(e);
    };

    const handleMouseUp = () => {
      handleShelfDragEnd();
    };

    if (draggingShelf) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggingShelf, scale, warehouse]);

  // 渲染货架
  const renderShelf = (shelf: XGoodsShelves) => {
    const isSelected = selectedShelf?.id === shelf.id;
    const isDragging = draggingShelf === shelf.id;
    const shelfX = shelf.position[0] * PIXELS_PER_METER * scale;
    const shelfY = shelf.position[1] * PIXELS_PER_METER * scale;
    const shelfWidth = shelf.width * PIXELS_PER_METER * scale;
    const shelfLength = shelf.length * PIXELS_PER_METER * scale;
    const slots = getSlots(shelf.id);
    const totalSlotsCapacity = slots.reduce(
      (acc, slot) => acc + slot.metadata.capacity,
      0,
    );
    const usedSlotsCapacity = slots.reduce(
      (acc, slot) => acc + (slot.metadata?.inventory?.length ?? 0),
      0,
    );
    const utilization =
      totalSlotsCapacity > 0
        ? Number(((usedSlotsCapacity / totalSlotsCapacity) * 100).toFixed(2))
        : 0;
    // 根据利用率设置背景颜色
    let bgColor = '#e8f5e9'; // 空闲 (默认)
    if (utilization > 90) bgColor = '#ffcdd2'; // 已满 (红色)
    else if (utilization > 70) bgColor = '#ffe0b2'; // 警告 (橙色)
    else if (utilization > 0) bgColor = '#c8e6c9'; // 使用中 (绿色)
    let borderColor = '#888';
    if (isSelected) borderColor = '#2196f3';
    else borderColor = '#4caf50';

    return (
      <div
        key={shelf.id}
        className={`${style.shelf} ${isSelected ? style.selected : ''} ${
          isDragging ? style.dragging : ''
        }`}
        style={{
          left: `${shelfX}px`,
          top: `${shelfY}px`,
          width: `${shelfWidth}px`,
          height: `${shelfLength}px`,
          borderColor,
          backgroundColor: bgColor,
          zIndex: isDragging ? 100 : isSelected ? 10 : 1,
          opacity: isDragging ? 0.8 : 1,
        }}
        onMouseDown={(e) => handleShelfDragStart(shelf.id, e)}>
        <div className={style.shelf_name}>{shelf.name}</div>
      </div>
    );
  };

  return (
    <div className={style.warehouse_editor}>
      <Header
        tools={tools}
        activeTool={activeTool}
        handleToolSelect={handleToolSelect}
        warehouse={warehouse.metadata}
        //inventory={inventory}
        //saveWarehouse={saveWarehouse}
        scale={scale}
      />

      <div className={style.main_content}>
        <Canvas
          warehouse={warehouse.metadata}
          scale={scale}
          renderShelf={renderShelf}
          addNewShelf={addNewShelf}
          activeTool={activeTool}
          //onCanvasClick={() => setSelectedShelf(null)}
        />

        <RightPanel
          selectedShelf={selectedShelf}
          updateShelf={updateShelf}
          warehouse={warehouse}
          slots={getSlots(selectedShelf?.id)}
          //inventory={inventory}
        />
      </div>
    </div>
  );
};

export default WareHousing;
