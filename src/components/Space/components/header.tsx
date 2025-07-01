import { Tool } from '@/components/Space/tool';
import { FaWarehouse } from 'react-icons/fa';
import React from 'react';
import style from '@/components/Space/less/index.module.less';
import { XWareHousingSpace } from '@/ts/base/schema';

interface IProps {
  tools: Tool[];
  activeTool: string;
  handleToolSelect: (toolId: string) => void;
  warehouse: XWareHousingSpace;
  //inventory: ReturnType<typeof calculateInventory>;
  //saveWarehouse: () => void;
  scale: number;
}
const Header: React.FC<IProps> = ({
  tools,
  activeTool,
  handleToolSelect,
  warehouse,
  //inventory,
  //saveWarehouse,
  scale,
}) => {
  return (
    <header className={style.header}>
      <div className={style.header_left}>
        <div className={style.logo}>
          <FaWarehouse className={style.logo_icon} />
          <h1>{warehouse.name}</h1>
        </div>

        <div className={style.tools_container}>
          {tools.map((tool) => (
            <div
              key={tool.id}
              className={`${style.tool_btn} ${
                activeTool === tool.id ? style.active : ''
              } ${tool.id === 'batch' ? style.batch_btn : ''}`}
              onClick={() => handleToolSelect(tool.id)}
              title={tool.name}>
              {tool.icon}
            </div>
          ))}
        </div>
      </div>

      <div className={style.top_status_bar}>
        <div className={style.status_item}>
          <span>缩放: {(scale * 100).toFixed(0)}%</span>
        </div>
        <div className={style.status_item}>
          <span>货架: {warehouse.goodsShelves?.length}</span>
        </div>
        {/*<div className={style.status_item}>*/}
        {/*  <span>库位: {inventory.totalSlots}</span>*/}
        {/*</div>*/}
      </div>

      {/*<div className={style.actions}>*/}
      {/*  <button className={`${style.btn} ${style.btn_outline}`} onClick={saveWarehouse}>*/}
      {/*    <FaSave /> 保存*/}
      {/*  </button>*/}
      {/*</div>*/}
    </header>
  );
};

export default Header;
