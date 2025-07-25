import React, { memo, useCallback, useEffect, useState } from 'react';
import { Modal, Image, Tabs, Carousel, Skeleton, Select } from 'antd';
import type { schema, model } from '@/ts/base';
import { IMallTemplate } from '@/ts/core/thing/standard/page/mallTemplate';
import cls from './index.module.less';
import { IForm, IWork } from '@/ts/core';
import { getDefaultImg } from '@/utils/tools';
import FormItem from '@/components/DataStandard/WorkForm/Viewer/formItem';

interface IDataDetails {
  data: schema.XProduct;
  current: IMallTemplate;
  form?: IForm;
  works?: IWork[];
  onCancel: () => void;
  onAddCar: () => void;
  onPurchase: (selectedRows: schema.XProduct[], work: IWork) => void;
}

const InstrumentDataDetails = ({
  current,
  data,
  form,
  works,
  onCancel,
  onAddCar,
  onPurchase,
}: IDataDetails) => {
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);
  const [timeArray,setTimeArray] = useState<{
    thisSelected: boolean;
    startTime: string;
    endTime: string;
    isSelected?: boolean;
  }[]>([]);
  const getImage = useCallback((type: string, num?: number) => {
    let images: model.FileItemShare[] = [];
    images = JSON.parse((data['T' + type] ?? data[type]) || '[]');
    if (!images.length && form) {
      const species = form.fields.flatMap((item) =>
        item.options?.species ? item ?? [] : [],
      );
      images.push({
        shareLink: getDefaultImg(data, species),
      } as any);
    }
    return num ? images.splice(0, num) : images;
  }, []);
  useEffect(() => {
    const newTimeArray = data.TtimeArray ?? data.timeArray ?? data[form?.fields.find((item) => item.valueType == '时间段型')?.id!]??data[form?.fields.find((item) => item.valueType == '时间段型')?.code!]
    setTimeArray(newTimeArray);
    const thisSelectedTimes = newTimeArray
      ?.filter((item) => item.thisSelected)
      ?.map((item) => item.startTime);
    setSelectedTimes(thisSelectedTimes);
  }, []);
  const tabs = [
    {
      key: '1',
      label: '商品概括',
      children: (
        <>
          <div className={cls.productFormData}>
            {form?.fields.map((field) => {
              if (field.valueType == '时间段型') return false;
              return (
                <FormItem
                  key={field.id}
                  data={data}
                  numStr={'三列'}
                  rules={[]}
                  readOnly={true}
                  field={field}
                  belong={current.belong}
                />
              );
            })}
          </div>
          <div className={cls.productImage}>
            {getImage('introduceImage', 2).map((item, index) => {
              return (
                <Image
                  key={index}
                  src={item.shareLink}
                  alt=""
                  preview={false}
                  className={cls.image}
                  placeholder={<Skeleton.Image className={cls.image} />}
                />
              );
            })}
          </div>
          <div className={cls.productDescription}>{data.introduceInfo}</div>
        </>
      ),
    },
    {
      key: '2',
      label: '功能介绍',
      children: (
        <>
          <div className={cls.productDescription}>{data.useInfo}</div>
          <div className={cls.footer}>
            {!!getImage('useInfoImage', 1).length && (
              <Image
                src={getImage('useInfoImage', 1)[0]?.shareLink}
                preview={false}
                placeholder={<Skeleton.Image className={cls.featureImage} />}
                className={cls.featureImage}
              />
            )}
          </div>
        </>
      ),
    },
    {
      key: '3',
      label: '预约时间',
      children: (
        <>
          <Select
            mode="multiple"
            style={{ width: '100%' }}
            placeholder="请选择预约时间"
            value={selectedTimes}
            onChange={(values) => {
              timeArray?.forEach((item) => {
                item.thisSelected = values.includes(item.startTime);
              });
              setSelectedTimes(values);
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
          <div>已选择列表:</div>
          {selectedTimes &&
            selectedTimes.map((time) => (
              <div style={{ marginTop: '10px' }} key={time}>
                {timeArray
                  ?.find((item) => item.startTime == time)
                  ?.startTime.substring(0, 19)}
                -
                {timeArray
                  ?.find((item) => item.startTime == time)
                  ?.endTime.substring(0, 19)}
              </div>
            ))}
        </>
      ),
    },
  ];
  const onChange = useCallback(() => {}, []);
  return (
    <Modal
      width={800}
      open={true}
      title={(data.Ttitle ?? data.title) || '[未设置名称]'}
      footer={null}
      onCancel={onCancel}>
      <div className={cls.header}>
        {current.metadata.template === 'dataTemplate' ? (
          <Image
            src={getImage('icons', 1)[0]?.shareLink}
            preview={false}
            placeholder={<Skeleton.Image className={cls.productImg} />}
            className={cls.productImg}
          />
        ) : (
          <Carousel dots={false} className={cls.carousel}>
            {getImage('images').map((item, index) => {
              return (
                <Image
                  key={index}
                  src={item.shareLink}
                  alt=""
                  preview={false}
                  className={cls.carousel}
                  placeholder={<Skeleton.Image className={cls.carousel} />}
                />
              );
            })}
          </Carousel>
        )}
        <div
          className={cls.left}
          style={{
            flexDirection:
              current.metadata.template === 'dataTemplate' ? 'row' : 'column',
          }}>
          <div className={cls.info}>
            <div className={cls.title}>
              {(data.Ttitle ?? data.title) || '[未设置名称]'}
            </div>
            <div className={cls.introduce}>{data.Tremark ?? data.remark}</div>
            {data.mode !== '共享' && (
              <div className={cls.buyerFooter}>
                <div className={cls.price}>￥{(data.Tprice ?? data.price) || 0}</div>
                <div>{0}人申领</div>
              </div>
            )}
          </div>
          <div>品牌：{data.Tbrand ?? data.brand}</div>
          <div>规格型号：{data.TspecModel ?? data.specModel}</div>
          <div className={cls.controls}>
            {works && works.length > 0 ? (
              <div className={cls.purchaseNow}>
                <span onClick={onPurchase.bind(this, [data], works[0])}>
                  {works[0].name}
                </span>
              </div>
            ) : (
              <></>
            )}
            <Select
              mode="multiple"
              style={{ width: '50%' }}
              placeholder="请选择预约时间"
              value={selectedTimes}
              onChange={(values) => {
                timeArray?.forEach((item) => {
                  item.thisSelected = values.includes(item.startTime);
                });
                setSelectedTimes(values);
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
            <div className={cls.purchaseCar} onClick={onAddCar}>
              <span>加入购物车</span>
            </div>
          </div>
        </div>
      </div>
      <Tabs defaultActiveKey="1" items={tabs} onChange={onChange} />
    </Modal>
  );
};

export default memo(InstrumentDataDetails);
