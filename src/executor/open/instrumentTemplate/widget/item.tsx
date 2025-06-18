import { model, schema } from '@/ts/base';
import { Carousel, Image, Skeleton, Tag, Select } from 'antd';
import React, { useEffect, useState } from 'react';
import cls from './../index.module.less';

interface IProps {
  product: schema.XProduct;
  images: (product: schema.XProduct) => model.FileItemShare[];
}

export const ItemProduct: React.FC<IProps> = ({ product, images }) => {
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);
  useEffect(() => {
    setSelectedTimes(product.timeArray.filter(item=>item.thisSelected)?.map(item=>item.startTime)|| []);
  }, []);
  return (
    <div key={product.id} className={cls.carItem}>
      <div className={cls.carItemInfo}>
        <Carousel style={{ width: 80 }} dots={false}>
          {images(product).map((item, index) => {
            return (
              <Image
                key={index}
                src={item.shareLink}
                preview={false}
                className={cls.image}
                placeholder={<Skeleton.Image className={cls.image} />}
              />
            );
          })}
        </Carousel>
        <div className={cls.content}>
          <div className={cls.title}>
            <div>{product.title ?? '[未设置名称]'}</div>
            <Tag color="blue" className={cls.tag}>
              {product.typeName ?? '商品'}
            </Tag>
          </div>
          <div className={cls.remark}>{product.remark}</div>
          <div className={cls.amount}>{product.price ?? 0}¥</div>
        </div>
        <Select
            mode="multiple"
            style={{ width: '60%' }}
            placeholder="请选择预约时间"
            value={selectedTimes}
            onChange={(values)=>{
              setSelectedTimes(values);
              product.timeArray?.forEach(item=>{
                item.thisSelected=values.includes(item.startTime)
              })
            }}
            options={product.timeArray?.map((time) => ({
              label: `${time.startTime.substring(0, 19)} - ${time.endTime.substring(0, 19)}`,
              value: time.startTime,
              disabled: time.isSelected
            }))}
          />
      </div>
    </div>
  );
};
