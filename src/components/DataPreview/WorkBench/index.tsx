import React, { useEffect, useState, useRef } from 'react';
import { Button, Divider, Dropdown, Space, Spin } from 'antd';
import { useHistory } from 'react-router-dom';
import { command, model } from '@/ts/base';
import orgCtrl from '@/ts/controller';
import { formatSize } from '@/ts/base/common';
import { IApplication, ICompany, IFile, TargetType, IWorkTask } from '@/ts/core';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import { useFlagCmdEmitter } from '@/hooks/useCtrlUpdate';
import { loadFileMenus } from '@/executor/fileOperate';
import Applications from './apps';
import { cleanMenus } from '@/utils/tools';
import FullScreenModal from '@/components/Common/fullScreen';
import cls from './index.module.less';
import { ImStack } from 'react-icons/im';
import TypeIcon from '@/components/Common/GlobalComps/typeIcon';
import HomeWork from './work';
import HomeChat from './chat';
import SwitchSpace from './Common/switchSpace';
import BannerImg from './Common/BannerImg';
import { Chart } from '@antv/g2';

// 工作台
const WorkBench: React.FC = () => {
  const [content, setContent] = useState<ICompany[]>([]);
  const history = useHistory();
  const [workBench, setWorkBench] = useState<any>({});
  const [checkData, setCheckData] = useState<ICompany | undefined>();
  const [bannerImg, setBannerImg] = useState<any[]>([]);
  useEffect(() => {
    getContent();
  }, []);
  const getContent = () => {
    setContent(orgCtrl.user.companys);
    orgCtrl.user.cacheObj.get('workbench', true).then((res: any) => {
      if (res != undefined) {
        setWorkBench(res);
        let item = orgCtrl.user.companys.find((item) => {
          return item.id === res.id;
        });
        setCheckData(item);
        if (item) {
          item.cacheObj.get('banner', true).then((banner: any) => {
            if (banner && banner.workbench && banner.workbench.length) {
              setBannerImg(banner.workbench);
            }
          });
        }
      } else {
        if (orgCtrl.user.companys.length) {
          setWorkBench(orgCtrl.user.companys[0].metadata);
          setCheckData(orgCtrl.user.companys[0]);
        }
      }
    });
  };
  // 事项详情
  const MatterInfo: React.FC = () => {
    const [workCount, setWorkCount] = useState(0);
    const [msgCount, setMsgCount] = useState(0);
    const [openType, setOpenType] = useState<number>(0);
    if (!checkData) {
      return;
    }
    const findTodo = (todos: IWorkTask[], groupName: string) => {
      return todos.filter((item: IWorkTask) => {
        return item.groupTags.includes(groupName);
      });
    };
    useFlagCmdEmitter('session', () => {
      setMsgCount(
        checkData.chats
          .filter((i) => i.isMyChat)
          .reduce((sum, i) => sum + i.chatdata.noReadCount, 0),
      );
    });
    useEffect(() => {
      const workId = orgCtrl.work.notity.subscribe(async () => {
        setWorkCount(findTodo(orgCtrl.work.todos, workBench.name).length);
      });
      return () => {
        orgCtrl.work.notity.unsubscribe(workId);
      };
    }, [workBench]);
    const renderCmdBtn = (cmd: string, title: string, number: number) => {
      return (
        <div className={cls['matter-item']} onClick={() => setOpenType(Number(cmd))}>
          <div>
            <img src={'/img/home/matt-' + cmd + '.png'} alt="" />
            <span>{title}</span>
          </div>
          <div className={cls['matter-number']}>{number}</div>
        </div>
      );
    };
    return (
      <>
        <div className="cardItem-header">
          <span className="title">事项提醒</span>
        </div>
        <div style={{ width: '100%', minHeight: 60 }} className={cls['matter-content']}>
          {renderCmdBtn('4', '未读', msgCount)}
          {renderCmdBtn('2', '待办', workCount)}
          {renderCmdBtn('1', '提醒', 0)}
          {renderCmdBtn('3', '任务', 0)}
        </div>
        <FullScreenModal
          open={openType > 0}
          title={'事项详情'}
          width={'80vw'}
          bodyHeight={'70vh'}
          onCancel={() => setOpenType(0)}>
          {openType === 4 && <HomeChat item={checkData} openType={openType}></HomeChat>}
          {openType === 2 && <HomeWork item={checkData} openType={openType}></HomeWork>}
        </FullScreenModal>
      </>
    );
  };
  // 操作组件
  const RenderOperate: React.FC = () => {
    // 发送快捷命令
    const renderCmdBtn = (cmd: string, title: string) => {
      return (
        <Button
          className="linkBtn"
          type="text"
          icon={
            <div className="svg-container">
              <TypeIcon iconType={cmd} size={26} />
            </div>
          }
          onClick={() => {
            command.emitter('executor', cmd, orgCtrl.user);
          }}>
          {title}
        </Button>
      );
    };
    return (
      <>
        <div className="cardItem-header">
          <span className="title">快捷操作</span>
          <span className="extraBtn" onClick={() => history.push('relation')}>
            <ImStack size={15} /> <span>更多操作</span>
          </span>
        </div>
        <div style={{ width: '100%', minHeight: 60 }} className="cardItem-viewer">
          <Space wrap split={<Divider type="vertical" />} size={6}>
            {renderCmdBtn('joinFriend', '添加好友')}
            {renderCmdBtn('joinStorage', '申请存储')}
            {renderCmdBtn('newCohort', '创建群聊')}
            {renderCmdBtn('joinCohort', '加入群聊')}
            {renderCmdBtn('newCompany', '设立单位')}
            {renderCmdBtn('joinCompany', '加入单位')}
          </Space>
        </div>
      </>
    );
  };
  const AppInfo = () => {
    const [editMode, setEditMode] = useState<boolean>(false);
    const [appData, setappData] = useState<IApplication[]>([]);
    const [loaded] = useFlagCmdEmitter('applications', async () => {
      let item = content.find((item) => {
        return item.id === workBench.id;
      });
      if (item) {
        let res = await item.directory.loadAllApplication();
        setappData(res);
      }
    });

    const contextMenu = (file: IFile) => {
      return {
        items: cleanMenus(loadFileMenus(file)) || [],
        onClick: ({ key }: { key: string }) => {
          command.emitter('executor', key, file);
        },
      };
    };
    const loadCommonCard = (item: IFile) => (
      <Dropdown key={item.key} menu={contextMenu(item)} trigger={['contextMenu']}>
        <div
          className="appCard"
          onClick={() => {
            command.emitter('executor', 'open', item);
          }}>
          <EntityIcon entity={item.metadata} size={35} />
          <div className="appName">{item.name}</div>
          <div className="teamName">{item.directory.target.name}</div>
        </div>
      </Dropdown>
    );

    return (
      <>
        <div className="cardItem-header">
          <span className="title">应用</span>
          <span className="extraBtn" onClick={() => setEditMode((pre) => !pre)}>
            <div className="svg-container">
              <img src={`/svg/home-app.svg?v=1.0.1`} />
            </div>
            <span>全部应用</span>
          </span>
        </div>
        <Spin spinning={!loaded} tip={'加载中...'}>
          <div className="cardItem-viewer">
            <div className="cardGroup" style={{ flexWrap: 'wrap' }}>
              {appData.slice(0, 14).map((app) => {
                return loadCommonCard(app);
              })}
            </div>
          </div>
        </Spin>
        {editMode && (
          <FullScreenModal
            open
            title={'全部应用'}
            width={'80vw'}
            bodyHeight={'70vh'}
            onCancel={() => setEditMode((pre) => !pre)}>
            <Applications
              apps={appData}
              onSelected={(app: IApplication) => {
                command.emitter('executor', 'open', app);
              }}
            />
          </FullScreenModal>
        )}
      </>
    );
  };
  const DataInfo = () => {
    if (!workBench?.id) {
      return;
    }
    const [noStore, setNoStore] = useState(false);
    const [diskInfo, setDiskInfo] = useState<model.DiskInfoType>();
    const [news, setNews] = useState<ICompany>();
    useEffect(() => {
      let item = content.find((item: ICompany) => {
        return item.id == workBench.id;
      });
      if (item) {
        item.getDiskInfo().then((value) => {
          setDiskInfo(value);
          setNews(item);
          setNoStore(value === undefined);
        });
      }
    }, []);
    if (!news) {
      return <></>;
    }
    return (
      <>
        <div className="cardItem-header">
          <span className="title">数据</span>
        </div>
        {diskInfo && (
          <div
            className="cardItem-header"
            style={{ marginTop: '20px', fontSize: '12px' }}>
            <span className="title">{news?.activated?.metadata.name}</span>
            <span className="extraBtn" onClick={() => {}}>
              {/* <div className="svg-container">
                <img src={`/svg/home-app.svg?v=1.0.1`} />
              </div> */}
              {/* <span>管理</span> */}
            </span>
          </div>
        )}
        {diskInfo && (
          <div className={cls['data-content']}>
            <div className={cls['data-chart']}>
              <LineChart
                fsSize={diskInfo.fsUsedSize}
                fsTotal={diskInfo.fsTotalSize}></LineChart>
              <div className={cls['data-chart-box']}>
                <p>存储大小</p>
                <p>
                  {formatSize(diskInfo.fsUsedSize)}/{formatSize(diskInfo.fsTotalSize)}
                </p>
              </div>
            </div>
            <div className={cls['data-list']}>
              <p>
                <span>关系(个)</span>{' '}
                <span>
                  {
                    orgCtrl.chats.filter(
                      (i) => i.isMyChat && i.typeName !== TargetType.Group,
                    ).length
                  }
                </span>
                <span>{`共计:${orgCtrl.chats.length}个`}</span>
              </p>
              <p>
                <span>数据集(个)</span> <span>{diskInfo.collections}</span>
                <span>大小:{formatSize(diskInfo.dataSize)}</span>
              </p>
              <p>
                <span>对象数(个)</span> <span>{diskInfo.objects}</span>
                <span>大小:{formatSize(diskInfo.totalSize)}</span>
              </p>
              <p>
                <span>文件(个)</span> <span>{diskInfo.filesCount}</span>
                <span>大小:{formatSize(diskInfo.filesSize)}</span>
              </p>
            </div>
          </div>
        )}
        {noStore && (
          <div className={cls['noData']}>
            <img src="/img/home/noData.png"></img>
            <div className={cls['noData-text']}>
              暂无数据核，请
              <span onClick={() => (window.location.href = '/#/relation')}>
                添加数据核
              </span>
            </div>
          </div>
        )}
      </>
    );
  };

  const LineChart: React.FC<any> = (fsSize: any) => {
    if (!fsSize) {
      return <></>;
    }
    const chartInfo = () => {
      const data = [
        {
          item: '使用',
          count: fsSize.fsSize,
          percent: fsSize.fsSize / fsSize.fsTotal,
        },
        {
          item: '总量',
          count: fsSize.fsSize,
          percent: 1 - fsSize.fsSize / fsSize.fsTotal,
        },
      ];
      const chart = new Chart({
        container: 'container',
        autoFit: true,
      });
      chart.coordinate({ type: 'theta', outerRadius: 0.8, innerRadius: 0.5 });
      chart
        .interval()
        .data(data)
        .transform({ type: 'stackY' })
        .encode('y', 'percent')
        .encode('color', 'item')
        .tooltip(false)
        .legend('color', { position: 'bottom', layout: { justifyContent: 'center' } });

      chart.render();
    };
    useEffect(() => {
      chartInfo();
    }, []);
    return <div id="container" style={{ width: '200px' }}></div>;
  };
  const FileOpen = (app: ICompany[]) => {
    orgCtrl.user.cacheObj.set('workbench', app[0].metadata).then((res: boolean) => {
      if (res === true) {
        setWorkBench(app[0].metadata);
        setCheckData(app[0]);
        app[0].cacheObj.get('banner', true).then((banner: any) => {
          if (banner && banner.workbench) {
            setBannerImg(banner.workbench);
          }
        });
      }
    });
  };

  return (
    <>
      <div className="workbench-content">
        <div className="cardGroup">
          <div className={cls['select-space']}>
            <SwitchSpace
              content={content}
              typeName={'工作台'}
              selectFiles={checkData ? [checkData] : []}
              searchText={'workbench'}
              selectType={1}
              onChange={(res: any) => FileOpen(res)}></SwitchSpace>
          </div>
        </div>
        <div className={cls['bannerImg-space']}>
          <BannerImg bannerImg={bannerImg}></BannerImg>
        </div>
        <div className="cardGroup">
          <div className="cardItem">
            <MatterInfo />
          </div>
        </div>
        <div className="cardGroup">
          <div className="cardItem" style={{ minHeight: 80 }}>
            <RenderOperate />
          </div>
        </div>
        <div className="cardGroup">
          <div className="cardItem">
            <AppInfo />
          </div>
        </div>
        {checkData?.directory?.target.hasRelationAuth() && (
          <div className="cardGroup" style={{ marginBottom: '30px' }}>
            <div className="cardItem">
              <DataInfo />
            </div>
          </div>
        )}
        <div className="cardGroup">
          <div className={cls['flex-space']}></div>
        </div>
      </div>
    </>
  );
};

export default WorkBench;
