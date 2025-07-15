import React, { useEffect, useState } from 'react';
import { DropDownBox, List } from 'devextreme-react';
import moment from 'moment';
import { RangePicker } from './RangePicker';
import message from '@/utils/message';

interface TimeRange {
  startTime: string;
  endTime: string;
  [key: string]: any; // 允许添加其他属性
}

export type RangePickerProps = {
  value?: TimeRange[];
  onChange?: (value: TimeRange[]) => void;
  format?: string;
  displayFormat?: string;
  className?: string;
  label?: string;
  width?: string;
};

/**
 * 支持多选的时间段选择器组件
 */
export function RangePickerMultiple(props: RangePickerProps) {
  const [selectedRanges, setSelectedRanges] = useState<TimeRange[]>([]);
  const [isDropDownVisible, setIsDropDownVisible] = useState(false);

  useEffect(() => {
    if (props.value) {
      setSelectedRanges(props.value);
    }
  }, [props.value]);

  // 检查时间段是否有重叠
  const hasOverlap = (start: string, end: string, excludeIndex?: number): boolean => {
    return selectedRanges.some((range, index) => {
      if (excludeIndex !== undefined && index === excludeIndex) {
        return false;
      }
      const rangeStart = moment(range.startTime);
      const rangeEnd = moment(range.endTime);
      const newStart = moment(start);
      const newEnd = moment(end);
      
      // 检查是否有重叠
      return (
        (newStart.isSameOrAfter(rangeStart) && newStart.isBefore(rangeEnd)) ||
        (newEnd.isAfter(rangeStart) && newEnd.isSameOrBefore(rangeEnd)) ||
        (newStart.isSameOrBefore(rangeStart) && newEnd.isSameOrAfter(rangeEnd))
      );
    });
  };

  const handleDateChange = (value: [string, string]) => {
    if (value && value[0] && value[1]) {
      const [start, end] = value;
      
      // 检查新时间段是否与现有时间段重叠
      if (hasOverlap(start, end)) {
        // 可以在这里添加提示信息
        message.error('时间段重叠，请选择其他时间段');
        return;
      }

      const newRange: TimeRange = {
        startTime: start,
        endTime: end,
        isSelected: false,
      };
      const newRanges = [...selectedRanges, newRange];
      setSelectedRanges(newRanges);
      props.onChange?.(newRanges);
    }
  };

  const handleRemoveRange = (index: number) => {
    const newRanges = selectedRanges.filter((_, i) => i !== index);
    setSelectedRanges(newRanges);
    props.onChange?.(newRanges);
  };

  const dropDownContent = () => {
    return (
      <div 
        style={{ padding: '10px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div 
          style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}
          onClick={(e) => e.stopPropagation()}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onMouseUp={(e) => e.stopPropagation()}
          >
            <RangePicker
              showTime={true}
              format={props.format || 'YYYY-MM-DD HH:mm:ss'}
              onChange={handleDateChange}
              onOpenChange={(open) => {
                if (!open) {
                  setTimeout(() => {
                    setIsDropDownVisible(true);
                  }, 0);
                }
              }}
            />
          </div>
        </div>
        <List
          dataSource={selectedRanges}
          itemRender={(range, index) => (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>
                {moment(range.startTime).format(props.displayFormat || 'YYYY-MM-DD HH:mm:ss')}
                {' ~ '}
                {moment(range.endTime).format(props.displayFormat || 'YYYY-MM-DD HH:mm:ss')}
              </span>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveRange(index);
                }}
              >
                删除
              </button>
            </div>
          )}
        />
      </div>
    );
  };

  return (
    <DropDownBox
      width={props.width}
      label={props.label}
      labelMode="floating"
      className={props.className}
      opened={isDropDownVisible}
      onOptionChanged={(e) => {
        if (e.name === 'opened') {
          setIsDropDownVisible(e.value);
        }
      }}
      contentRender={dropDownContent}
      value={selectedRanges}
      valueExpr="value"
      displayValueFormatter={() => `已选择 ${selectedRanges.length} 个时间段`}
    />
  );
}