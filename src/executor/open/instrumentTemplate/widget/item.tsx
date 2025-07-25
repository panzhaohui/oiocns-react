import { model, schema } from '@/ts/base';
import { Carousel, Image, Skeleton, Tag, InputNumber, Select } from 'antd';
import React, { useEffect, useState } from 'react';
import cls from './../index.module.less';
import { IForm } from '@/ts/core';

interface IProps {
  form: IForm;
  product: schema.XProduct;
  images: (product: schema.XProduct) => model.FileItemShare[];
}

export const ItemProduct: React.FC<IProps> = ({ product, images,form }) => {
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);
  const [timeArray,setTimeArray] = useState<{
    thisSelected: boolean;
    startTime: string;
    endTime: string;
    isSelected?: boolean;
  }[]>([]);
  useEffect(() => {
    const newTimeArray = product.TtimeArray ?? product.timeArray ?? product[form?.fields.find((item) => item.valueType == '时间段型')?.id!]??product[form?.fields.find((item) => item.valueType == '时间段型')?.code!]
    setTimeArray(newTimeArray);
    setSelectedTimes(
      newTimeArray
        .filter((item) => item.thisSelected)
        ?.map((item) => item.startTime) || [],
    );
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
            <div>{product.Ttitle ?? product.title ?? '[未设置名称]'}</div>
            <Tag color="blue" className={cls.tag}>
              {product.TtypeName ?? product.typeName ?? '商品'}
            </Tag>
          </div>
          <div className={cls.remark}>{product.Tremark ?? product.remark}</div>
          <div className={cls.amount}>{product.Tprice ?? product.price ?? 0}¥</div>
        </div>
        <Select
          mode="multiple"
          style={{ width: '60%' }}
          placeholder="请选择预约时间"
          value={selectedTimes}
          onChange={(values) => {
            setSelectedTimes(values);
            timeArray?.forEach((item) => {
              item.thisSelected = values.includes(item.startTime);
            });
          }}
          options={timeArray?.map((time) => ({
            label: `${time.startTime.substring(0, 19)} - ${time.endTime.substring(
              0,
              19,
            )}`,
            value: time.startTime,
            disabled: time.isSelected,
          }))}
        />
      </div>
    </div>
  );
};
