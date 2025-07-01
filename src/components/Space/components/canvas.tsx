import React, { useState, useRef } from 'react';
import style from '@/components/Space/less/index.module.less';
import { XGoodsShelves, XWareHousingSpace } from '@/ts/base/schema';
interface IProps {
  warehouse: XWareHousingSpace;
  scale: number;
  renderShelf: (shelf: XGoodsShelves) => JSX.Element;
  addNewShelf: (e: React.MouseEvent) => void;
  activeTool: string;
}
// 画布组件
const Canvas: React.FC<IProps> = ({
  warehouse,
  scale,
  renderShelf,
  addNewShelf,
  activeTool,
}) => {
  // 拖拽状态管理
  const [isDragging, setIsDragging] = useState(false);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // 计算网格尺寸（随缩放比例变化）
  const gridSize = 50 * scale;

  // 处理鼠标按下事件（开始拖拽）
  const handleMouseDown = (e: React.MouseEvent) => {
    if (activeTool === 'hand' && e.button === 0) {
      // 仅左键拖拽
      setIsDragging(true);
      dragStartRef.current = {
        x: e.clientX - panOffset.x,
        y: e.clientY - panOffset.y,
      };
      e.preventDefault(); // 防止文本选中
    }
  };

  // 处理鼠标移动事件（拖拽中）
  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      const newX = e.clientX - dragStartRef.current.x;
      const newY = e.clientY - dragStartRef.current.y;

      setPanOffset({
        x: newX,
        y: newY,
      });
    }
  };

  // 处理鼠标释放事件（结束拖拽）
  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // 处理点击事件（添加货架）
  const handleClick = (e: React.MouseEvent) => {
    // 拖拽操作时不添加货架
    if (!isDragging && activeTool === 'shelf') {
      addNewShelf(e);
    }
  };

  // 动态光标样式
  const getCursorStyle = () => {
    if (isDragging) return 'grabbing';
    if (activeTool === 'shelf') return 'crosshair';
    if (activeTool === 'hand') return 'grab';
    return 'default';
  };

  return (
    <div
      ref={containerRef}
      className={style.canvas_container}
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp} // 防止鼠标离开时卡在拖拽状态
      style={{
        cursor: getCursorStyle(),
        backgroundSize: `${gridSize}px ${gridSize}px`,
      }}>
      <div
        ref={canvasRef}
        className={style.warehouse_canvas}
        style={{
          width: `${warehouse.width * 10 * scale}px`,
          height: `${warehouse.length * 10 * scale}px`,
          transform: `translate(${panOffset.x}px, ${panOffset.y}px)`,
          transition: isDragging ? 'none' : 'transform 0.2s ease-out',
        }}>
        {warehouse?.goodsShelves?.map(renderShelf)}
      </div>
    </div>
  );
};

export default Canvas;
