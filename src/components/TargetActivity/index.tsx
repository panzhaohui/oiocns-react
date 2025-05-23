import React, { useEffect, useState } from 'react';
import cls from './index.module.less';
import { Button, Card, Empty, Space } from 'antd';
import { IActivity } from '@/ts/core';
import { ScrollView } from 'devextreme-react';
import dxScrollView from 'devextreme/ui/scroll_view';
import ActivityMessage from './ActivityMessage';
import activityEmptyImg from '/img/empty/noactivity.png';
import { command } from '@/ts/base';
import { useSessionContext } from '../DataPreview/session/content';
import { useLocation } from 'react-router-dom';

interface ActivityProps {
  height: number | string;
  activity: IActivity;
  title?: string;
  showTitle?: boolean;
}

/** 动态 */
const TargetActivity: React.FC<ActivityProps> = ({
  height,
  activity,
  title,
  showTitle = true,
}) => {
  const { updateContent } = useSessionContext();
  const [visible, setVisible] = useState<boolean>(false); // 控制是否显示
  const location = useLocation(); // 获取当前路由信息
  useEffect(() => {
    if (location.pathname === '/home') {
      setVisible(true);
    }
  }, []);
  const ActivityBody: React.FC<{ activity: IActivity }> = ({ activity }) => {
    const [actionList, setActivityList] = useState(activity.activityList);
    useEffect(() => {
      if(location.pathname === '/home') {
        setVisible(true); // 如果当前路由是 /home，则设置 visible 为 true
      }
      const id = activity.subscribe(() => {
        setActivityList([...activity.activityList]);
      });
      return () => {
        activity.unsubscribe(id);
      };
    }, [activity]);
    if (actionList.length > 0) {
      return actionList.map((actionItem) => (
        <ActivityMessage
          key={actionItem.key}
          item={actionItem}
          activity={actionItem.activity}></ActivityMessage>
      ));
    }
    return (
      <div className={cls.emptyList}>
        <Empty description={false} image={activityEmptyImg}></Empty>
      </div>
    );
  };

  const loadMoreActivity = async (component: dxScrollView | undefined) => {
    const news = await activity.load(10);
    if (news.length > 0) {
      activity.changCallback();
    }
    if (component) {
      await component.release(news.length < 10);
    }
  };
  return (
    <Card
      bordered={false}
      title={showTitle ? title || '动态' : undefined}
      style={{ flex: '1' }}
      extra={
        showTitle &&
        <Space>
          {activity.allPublish && (
            <Button
              onClick={() => {
                command.emitter('executor', 'pubActivity', activity);
              }}
              type="link">
              发动态
            </Button>)
          }
          {visible && <Button
            onClick={() => {updateContent('bench')}}
          >
            返回工作台
          </Button>}
        </Space>
      }>
      <ScrollView
        key={activity.key}
        bounceEnabled
        width={'100%'}
        height={height}
        reachBottomText="加载更多..."
        onReachBottom={(e) => loadMoreActivity(e.component)}
        onInitialized={(e) => loadMoreActivity(e.component)}>
        <div className={cls.actionList}>
          <ActivityBody activity={activity} />
        </div>
      </ScrollView>
    </Card>
  );
};

export default TargetActivity;
