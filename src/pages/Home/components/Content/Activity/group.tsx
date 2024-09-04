import React, { useEffect, useState } from 'react';
import TargetActivity from '@/components/TargetActivity';
import ActivityMessage from '@/components/TargetActivity/ActivityMessage';
import { IActivity } from '@/ts/core';
import { Resizable } from 'devextreme-react';
import useCtrlUpdate from '@/hooks/useCtrlUpdate';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { Spin, Button } from 'antd';
import { useMedia } from 'react-use';
import { command } from '@/ts/base';
import BannerImg from '../../Common/BannerImg';
import { ICompany, IBelong } from '@/ts/core';
import orgCtrl from '@/ts/controller';
import { LoadBanner } from '../../Common/bannerDefaultConfig';
import { FileItemShare } from '@/ts/base/model';
import './index.less';

interface IBanner {
  activity: FileItemShare[];
  workbench: FileItemShare[];
}
const GroupActivityItem: React.FC<{ activity: IActivity }> = ({ activity }) => {
  const [key] = useCtrlUpdate(activity);
  const isWide = useMedia('(min-width: 1000px)');
  const [loaded] = useAsyncLoad(() => activity.load(10), [activity]);
  const [current, setCurrent] = useState<IActivity>(activity);
  const [bannerImg, setBannerImg] = useState<any[]>([]);
  const [target, setTarget] = useState<IBelong>();

  const getActiveImg = async (active: any[]) => {
    let banner: IBanner | undefined;
    let company: ICompany | undefined;
    if (active.length === 1) {
      company = orgCtrl.user.companys.find((item) => item.id === active[0].id);
    }
    if (company) {
      banner = await company.cacheObj.get<IBanner>('banner');
      setTarget(company);
    } else {
      banner = await orgCtrl.user.cacheObj.get<IBanner>('banner');
      setTarget(orgCtrl.user);
    }
    if (banner && banner.activity && banner.activity.length) {
      setBannerImg(banner.activity);
    } else {
      const defaultImgs = LoadBanner('activity');
      setBannerImg(defaultImgs ?? []);
    }
  };

  const loadMenus = React.useCallback(
    (checkData: IActivity[]) => {
      const [activityList, setActivityList] = useState<IActivity[]>([]);
      useEffect(() => {
        var arr =
          checkData.length === 0
            ? activity.activitys.filter((item) => item.activityList.length > 0)
            : checkData.filter((item) => item.activityList.length > 0);
        arr.sort(
          (a, b) =>
            new Date(b.activityList[0].metadata.createTime).getTime() -
            new Date(a.activityList[0].metadata.createTime).getTime(),
        );
        setActivityList(arr);
        getActiveImg(checkData);
      }, [loaded, activity, current]);

      if (!loaded || !isWide) return <></>;
      return (
        <div className="groupContainer">
          <Resizable handles={'right'}>
            <div className="publish">
              <span style={{ fontSize: 16, lineHeight: '24px', fontWeight: 600 }}>
                动态列表
              </span>
              {orgCtrl.home.current.typeName === '人员' && (
                <Button
                  type="link"
                  onClick={() => {
                    command.emitter(
                      'executor',
                      'pubActivity',
                      activityList.find((it) => it.name === '全部'),
                    );
                  }}>
                  发布个人动态
                </Button>
              )}
            </div>
            <div className={'groupList'}>
              {activityList.map((item) => {
                if (item.activityList.length > 0) {
                  const _name = item.id === current.id ? 'selected' : 'item';
                  return (
                    <div
                      className={`groupList-${_name}`}
                      key={item.key}
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrent(item);
                      }}>
                      <ActivityMessage
                        key={item.key}
                        item={item.activityList[0]}
                        activity={item}
                        hideResource
                      />
                    </div>
                  );
                }
              })}
            </div>
          </Resizable>
        </div>
      );
    },
    [loaded, current, activity, key, isWide],
  );

  const loadContext = React.useCallback(() => {
    if (!loaded) return <></>;
    return (
      <div className={'loadContext'}>
        <TargetActivity
          height={'calc(100vh - 110px)'}
          activity={current}
          title={current.name + '动态'}></TargetActivity>
      </div>
    );
  }, [loaded, current]);

  return (
    <div className={'activityContent'}>
      <Spin tip="加载中,请稍后..." size="large" spinning={!loaded} delay={100}>
        {bannerImg.length > 0 && (
          <div style={{ width: '100%', padding: '0px 12px' }}>
            <BannerImg
              bannerImg={bannerImg}
              bannerkey="activity"
              target={target as IBelong}></BannerImg>
          </div>
        )}
        <div className="groupCtx">
          {loadMenus(activity.activitys)}
          {loadContext()}
        </div>
      </Spin>
    </div>
  );
};

export default GroupActivityItem;
