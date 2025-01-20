import React from 'react';
import SimpleLoading from '../../../components/Common/SimpleLoading';
import LoadingView2 from '@/components/Common/Loading/index2';
import styles from './loadingPage.module.less';

interface SectionConfig {
  width: string | number;
  height: number;
  parts: number;
  gap?: number;
}

const LoadingPage: React.FC = () => {
  // 配置项
  const sections: SectionConfig[] = [
    // 单位列表
    { width: '100%', height: 40, parts: 8, gap: 16 },
    // tab切换
    { width: '50%', height: 40, parts: 8, gap: 16 },
    // 轮播图
    { width: '100%', height: 200, parts: 1 },
    { width: '100%', height: 150, parts: 4, gap: 16 },
    { width: '100%', height: 200, parts: 1 },
    { width: '100%', height: 150, parts: 6, gap: 16 },
    { width: '100%', height: 200, parts: 1 },
  ];

  return (
    <div className={styles.container}>
      {sections.map((section, index) => (
        <SimpleLoading
          key={index}
          width={section.width}
          height={section.height}
          parts={section.parts}
          gap={section.gap}
        />
      ))}

      <div className={styles.loading}>
        <LoadingView2 />
      </div>
    </div>
  );
};

export default LoadingPage;
