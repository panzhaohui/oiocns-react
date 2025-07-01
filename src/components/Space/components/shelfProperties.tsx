import React, { useState, useEffect } from 'react';
import style from '@/components/Space/less/index.module.less';
import { XGoodsShelves } from '@/ts/base/schema';
import SlotGridView from '@/components/Space/components/slotGridView';
import { Button } from 'antd';
import { FaEdit, FaSave } from 'react-icons/fa';
import SlotEditModal from '@/components/Space/components/soleEditModal';
import { IGoodsShelvesSlot } from '@/ts/core/abstractSpace/standard/goodsShelvesSlot';

interface IProps {
  slots: IGoodsShelvesSlot[];
  shelf: XGoodsShelves;
  updateShelf: (shelfId: string, updates: Partial<XGoodsShelves>) => void;
}

// 货架属性组件
const ShelfProperties: React.FC<IProps> = ({ slots, shelf, updateShelf }) => {
  const [selectedSlot, setSelectedSlot] = useState<IGoodsShelvesSlot | null>(null);
  const [formData, setFormData] = useState({
    name: shelf.name,
    code: shelf.code,
    positionX: shelf.position[0],
    positionY: shelf.position[1],
    width: shelf.width,
    length: shelf.length,
    rows: shelf.rows,
    cols: shelf.cols,
  });
  const [isEditing, setIsEditing] = useState(false);

  // 当货架属性变化时更新表单数据
  useEffect(() => {
    setFormData({
      name: shelf.name,
      code: shelf.code,
      positionX: shelf.position[0],
      positionY: shelf.position[1],
      width: shelf.width,
      length: shelf.length,
      rows: shelf.rows,
      cols: shelf.cols,
    });
  }, [shelf]);

  // 处理表单字段变化
  const handleInputChange = (field: keyof typeof formData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // 保存所有货架信息
  const saveShelfInfo = () => {
    updateShelf(shelf.id, {
      name: formData.name,
      code: formData.code,
      position: [formData.positionX, formData.positionY],
      width: formData.width,
      length: formData.length,
      rows: formData.rows,
      cols: formData.cols,
    });
    setIsEditing(false);
  };

  // 处理库位点击
  const handleSlotClick = (slot: IGoodsShelvesSlot) => {
    setSelectedSlot(slot);
  };

  // 取消编辑
  const cancelEdit = () => {
    setFormData({
      name: shelf.name,
      code: shelf.code,
      positionX: shelf.position[0],
      positionY: shelf.position[1],
      width: shelf.width,
      length: shelf.length,
      rows: shelf.rows,
      cols: shelf.cols,
    });
    setIsEditing(false);
  };

  return (
    <div className={style.panel_section}>
      {selectedSlot && (
        <SlotEditModal
          slot={selectedSlot}
          onClose={() => setSelectedSlot(null)}
        />
      )}

      <div className={style.property_group}>
        <div className={style.group_header}>
          <h3>货架信息</h3>
          {isEditing ? (
            <div className={style.edit_actions}>
              <Button
                type="primary"
                icon={<FaSave />}
                onClick={saveShelfInfo}
                className={style.save_button}>
                保存
              </Button>
              <Button onClick={cancelEdit} className={style.cancel_button}>
                取消
              </Button>
            </div>
          ) : (
            <Button
              type="primary"
              icon={<FaEdit />}
              onClick={() => setIsEditing(true)}
              className={style.edit_button}>
              编辑
            </Button>
          )}
        </div>

        <div className={style.property_row}>
          <label>名称</label>
          {isEditing ? (
            <div className={style.input_group}>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
              />{' '}
            </div>
          ) : (
            <div className={style.property_value}>{shelf.name}</div>
          )}
        </div>

        <div className={style.property_row}>
          <label>编号</label>
          {isEditing ? (
            <div className={style.input_group}>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => handleInputChange('code', e.target.value)}
              />{' '}
            </div>
          ) : (
            <div className={style.property_value}>{shelf.code}</div>
          )}
        </div>

        <div className={style.property_row}>
          <label>位置 (X, Y)</label>
          {isEditing ? (
            <div className={style.input_group}>
              <input
                type="number"
                min="0"
                value={formData.positionX}
                onChange={(e) =>
                  handleInputChange('positionX', parseFloat(e.target.value) || 0)
                }
              />
              <input
                type="number"
                min="0"
                value={formData.positionY}
                onChange={(e) =>
                  handleInputChange('positionY', parseFloat(e.target.value) || 0)
                }
              />
            </div>
          ) : (
            <div className={style.property_value}>
              {shelf.position[0].toFixed(2)}, {shelf.position[1].toFixed(2)}
            </div>
          )}
        </div>

        <div className={style.property_row}>
          <label>尺寸 (长×宽)</label>
          {isEditing ? (
            <div className={style.input_group}>
              <input
                type="number"
                min="0"
                value={formData.length}
                onChange={(e) =>
                  handleInputChange('length', parseFloat(e.target.value) || 1)
                }
              />
              <input
                type="number"
                min="0"
                value={formData.width}
                onChange={(e) =>
                  handleInputChange('width', parseFloat(e.target.value) || 1)
                }
              />
            </div>
          ) : (
            <div className={style.property_value}>
              {shelf.length.toFixed(2)}× {shelf.width.toFixed(2)}
            </div>
          )}
        </div>

        <div className={style.property_row}>
          <label>行列数</label>
          {isEditing ? (
            <div className={style.input_group}>
              <input
                type="number"
                min="0"
                value={formData.rows}
                onChange={(e) => handleInputChange('rows', parseInt(e.target.value) || 0)}
              />
              <input
                type="number"
                min="0"
                value={formData.cols}
                onChange={(e) => handleInputChange('cols', parseInt(e.target.value) || 0)}
              />
            </div>
          ) : (
            <div className={style.property_value}>
              {shelf.rows} × {shelf.cols}
            </div>
          )}
        </div>
      </div>

      <div className={style.property_group}>
        <h3>库位分布图</h3>
        <div className={style.slot_grid_container}>
          <SlotGridView shelf={shelf} slots={slots} onSlotClick={handleSlotClick} />
          <div className={style.slot_legend}>
            <div className={style.legend_item}>
              <div
                className={style.color_box}
                style={{ backgroundColor: '#e8f5e9' }}></div>
              <span>空闲</span>
            </div>
            <div className={style.legend_item}>
              <div
                className={style.color_box}
                style={{ backgroundColor: '#c8e6c9' }}></div>
              <span>使用中</span>
            </div>
            <div className={style.legend_item}>
              <div
                className={style.color_box}
                style={{ backgroundColor: '#ffe0b2' }}></div>
              <span>警告</span>
            </div>
            <div className={style.legend_item}>
              <div
                className={style.color_box}
                style={{ backgroundColor: '#ffcdd2' }}></div>
              <span>已满</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShelfProperties;
