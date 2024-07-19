import React from 'react';
import { Carousel } from 'antd';
import cls from './index.module.less';

interface IProps {
  bannerImg: any[];
}

// 轮播
const SwitchSpace: React.FC<IProps> = (props) => {
  return (
    <div className={cls['bannerImg-space']}>
      <Carousel className={cls['bannerImg-space']}>
        {props.bannerImg.map((item: any, index: number) => (
          <div className={cls['bannerImg-item']} key={index}>
            <div
              style={{
                backgroundImage: `url(${item.url || item.shareLink})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                width: '100%',
                height: '220px',
                overflow: 'hidden',
              }}
            />
          </div>
        ))}
      </Carousel>
    </div>
  );
};

export default SwitchSpace;
