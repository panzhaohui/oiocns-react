import { Empty } from 'antd';
import React from 'react';
import workEmptyImg from '../../../public/img/work/noCommonLanguage.png';
import nullDirImg from '../../../public/img/work/nullDir.png';
import commonEmptyImg from '../../../public/img/empty/commonEmpty.png';
interface WorkMenuEmptyInfoType {
  tag: string;
  msg: string;
  imgUrl: string;
}

interface WorkMenuEmptyComponentProps {
  tag: '常用' | '草稿' | '待办' | '任务';
}

const WorkMenuEmptyInfo: WorkMenuEmptyInfoType[] = [
  { tag: '常用', msg: '在办事「右键」即可添加常用', imgUrl: commonEmptyImg },
  { tag: '草稿', msg: '已完成全部草稿', imgUrl: workEmptyImg },
  { tag: '待办', msg: '已完成全部待办', imgUrl: workEmptyImg },
  { tag: '任务', msg: '已完成全部任务', imgUrl: workEmptyImg },
];

const renderEmpty = (msg: string = '暂无数据', img: string = '') => (
  <Empty
    image={img || Empty.PRESENTED_IMAGE_SIMPLE}
    description={msg}
    style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      height: '40%',
    }}
  />
);

const WorkMenuEmptyComponent: React.FC<WorkMenuEmptyComponentProps> = ({ tag }) => {
  const { msg = '暂无数据', imgUrl = nullDirImg } =
    WorkMenuEmptyInfo.find((item) => item.tag === tag) || {};

  return renderEmpty(msg, imgUrl);
};

export { WorkMenuEmptyComponent };
