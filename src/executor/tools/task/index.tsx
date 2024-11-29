import {
  Card,
  Collapse,
  Empty,
  Spin,
  Timeline,
  Space,
  message,
  Popconfirm,
  Modal,
  Tag,
  Affix,
  Segmented,
} from 'antd';
import React, { ReactNode, useEffect, useRef, useState } from 'react';
import cls from './index.module.less';
import { IWorkTask, TaskStatus } from '@/ts/core';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import WorkForm from '@/executor/tools/workForm';
import { WorkNodeDisplayModel, loadWorkStatus } from '@/utils/work';
import TaskDrawer from './drawer';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { getNodeByNodeId } from '@/utils/work';
import TaskApproval from './approval';
import { model, schema, command as Command } from '@/ts/base';
import { generateUuid } from '@/utils/excel';
import { Controller } from '@/ts/controller';
import { Executors } from './executor';
import { useRefInit } from '@/hooks/useRefInit';
import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import PreviewLayout from '@/components/DataPreview/layout';
import Print from './print';
import ApprovalReview from './approvalReview';
const { Panel } = Collapse;
import orgCtrl from '@/ts/controller';
import { executeCmd } from '@/executor/action';
import { logger } from '@/ts/base/common';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
export interface TaskDetailType {
  current: IWorkTask;
  finished: () => void;
}

interface IActions {
  key: string;
  label: string;
}
export interface IMembersObj {
  [key: string]: {
    members: schema.XTarget[];
    originId: string;
  };
}
type ArgsType = {
  empty: boolean;
  type: string;
};
type segmentedTypes = 'timeline' | 'default';

let isSendInfo = false;
const TaskContent: React.FC<TaskDetailType> = ({ current, finished }) => {
  const [selectNode, setSelectNode] = useState<WorkNodeDisplayModel>();
  const [loaded] = useAsyncLoad(async () => {
    await current.loadInstance();
    if (current.taskdata.taskType == '事项') {
      await current.loadWorkNode();
    }
  });
  const formData = new Map<string, model.FormEditData>();
  const command = useRef(new Controller('TaskContent'));
  const [actions, setActions] = useState<IActions[]>([]);
  const [selectKey, setSelectKey] = useState('');
  const [item, setItem] = useState<any>();
  const [membersObj, setMembersObj] = useState<IMembersObj>();
  const [segmented, setSegmented] = useState('default');

  useEffect(() => {
    const id = Command.subscribe((type, flag_, args: ArgsType, tag: string) => {
      if (type != 'preview' || flag_ != 'work') return;
      isSendInfo = tag === '已发起';
    });
    return () => {
      Command.unsubscribe(id);
    };
  }, []);

  const service = useRefInit(() => {
    if (!current.instanceData) {
      return null;
    }
    const svc = new WorkFormService(current.belong, current.instanceData, false);
    svc.init();
    return svc;
  });

  const loadMembers = () => {
    const company = orgCtrl.user.companys.filter(
      (company) => company.id === current.metadata.belongId,
    )[0];
    company?.identitys
      .filter((i) => current.instance?.tasks?.find((task) => task.identityId === i.id))
      .forEach(async (identity) => {
        const _members = await identity.loadMembers();
        setMembersObj({
          [identity.id]: {
            members: _members,
            originId: identity.belongId,
          },
        });
      });
  };

  useEffect(() => {
    if (current.instance?.tasks) {
      loadMembers();
    }
  }, [current.instance?.tasks]);

  const onChat = async (memberId: string, _belongId: string) => {
    const space = [orgCtrl.user, ...orgCtrl.user.companys].find((i) => i.id == _belongId);
    if (space) {
      await space.loadMembers();
      let chat = space.memberChats.find((i) => i.id === memberId);
      if (!chat) {
        chat = orgCtrl.user.memberChats.find((i) => i.id === memberId);
      }
      if (chat) {
        executeCmd('openChat', chat);
        return;
      }
    }
    const member = await orgCtrl.user.findEntityAsync(memberId);
    if (member) {
      const modal = Modal.confirm({
        title: '申请加为好友',
        content: `您和${member.name}不是同事或好友关系，暂时无法沟通，是否添加为好友并进行沟通呢？`,
        okText: '确认',
        cancelText: '取消',
        onOk: async () => {
          if (await orgCtrl.user.applyJoin([member as schema.XTarget])) {
            logger.info('申请成功！请等待审批...');
            finished();
          }
        },
        onCancel: () => {
          modal.destroy();
        },
      });
    } else {
      message.info('没有找到' + memberId);
    }
  };
  /** 加载时间条 */
  const LoadTimeline: React.FC<{
    instance?: schema.XWorkInstance;
    current?: IWorkTask;
    direction?: 'before' | 'after';
    children?: ReactNode;
    taskId?: string;
    sort?: boolean;
  }> = ({ current, instance, direction, children, taskId, sort }) => {
    if (!instance || !current) return <></>;

    const styleDisplay = { display: 'flex', alignItems: 'center' };
    const stylePaddding = { paddingRight: '24px' };

    const RenderOtherWorkInstance: React.FC<{
      task: schema.XWorkTask;
      current?: IWorkTask;
      direction?: 'before' | 'after';
      subNode: ReactNode;
      taskId?: string;
    }> = ({ task, current, subNode, direction, taskId }) => {
      if (!current) return <></>;
      const [loaded, data] = useAsyncLoad(() => current.loadAllNodes(task.id));
      return (
        <Spin spinning={!loaded}>
          {loaded &&
            (data && data.instance ? (
              <LoadTimeline
                instance={data.instance}
                current={current}
                direction={direction}
                children={subNode}
                taskId={taskId}
              />
            ) : taskId && direction != 'after' ? (
              <div>
                <Tag color="red">主流程未开放</Tag>
                {subNode}
              </div>
            ) : (
              subNode
            ))}
        </Spin>
      );
    };
    const loadTaskRecordInfo = (
      task: schema.XWorkTask,
      node?: model.WorkNodeModel,
      subNode?: ReactNode,
    ) => {
      if (instance) {
        var recordData = eval(`(${instance.data})`);
        if (current && task.approveType == '起始') {
          return (
            <>
              <Collapse>
                <Panel header={renderApproverInfo(node, task)} key="1">
                  {recordData && (
                    <WorkForm
                      allowEdit={false}
                      belong={current.belong}
                      nodeId={task.nodeId}
                      data={recordData}
                      allowLabelPrint={current.metadata.status < 200}
                    />
                  )}
                </Panel>
              </Collapse>
            </>
          );
        }
        return (
          <>
            {task.approveType === '子流程' && direction != 'before' ? (
              <RenderOtherWorkInstance
                task={task}
                current={current}
                direction={'after'}
                subNode={<Card>{renderApproverInfo(node, task)}</Card>}
              />
            ) : task.id === taskId ? (
              subNode
            ) : (
              <Card>{renderApproverInfo(node, task)}</Card>
            )}
            {current && (
              <Executors
                nodeId={task.nodeId}
                trigger={'after'}
                current={current}
                formData={formData}
                command={command.current}
              />
            )}
          </>
        );
      }
      return <></>;
    };
    const loadTaskInfo = (subNode: ReactNode) => {
      var recordData = eval(`(${instance.data})`);
      return instance.tasks
        ?.filter((a) => a.status >= 100)
        .map((a) => {
          const node = getNodeByNodeId(a.nodeId, recordData.node);
          return (
            <Timeline.Item
              key={a.id}
              className={cls[loadWorkStatus(a.status)?.className]}
              dot={<img src={loadWorkStatus(a.status)?.img}></img>}>
              {loadTaskRecordInfo(a, node, subNode)}
            </Timeline.Item>
          );
        });
    };
    const approvalStatus = (TaskStatus: number) => {
      return (
        <div className={cls.approval}>
          <div className={cls[loadWorkStatus(TaskStatus).statusClassName]}>
            <img src={loadWorkStatus(TaskStatus).img} alt="" />
            {loadWorkStatus(TaskStatus).text}
          </div>
        </div>
      );
    };
    const renderApproverInfo = (
      node: model.WorkNodeModel | undefined,
      task: schema.XWorkTask,
    ) => {
      const _isSendInfo = isSendInfo && task.status === TaskStatus.InApproval;

      return (
        <div className={cls.approverInfo}>
          <Space size={8} direction="vertical" style={{ width: '100%' }}>
            <div className={cls.approverHeader}>
              <div className={cls.approverLeft}>
                <div className={cls.approveType}>
                  {task.approveType === '起始' ? task.title : task.approveType}
                </div>
                <div className={cls.destName}>{node?.destName}</div>
                {(task.approveType === '起始' || task.approveType === '子流程') && (
                  <div
                    style={{
                      display: 'flex',
                      gap: 16,
                      alignItems: 'center',
                      marginTop: -2,
                    }}>
                    <EntityIcon entityId={task!.createUser} showName />
                    <span
                      style={{ cursor: 'pointer' }}
                      onClick={(event) => {
                        event.stopPropagation();
                        onChat(task!.createUser, task.belongId);
                      }}>
                      <img src="/svg/dot/chatActive.svg" style={{ width: '20px' }}></img>
                      沟通
                    </span>
                    <div className={cls.destName}>{task.createTime}</div>
                    {task.approveType === '子流程' && <Tag color="red">子流程未开放</Tag>}
                  </div>
                )}
                {task.status === 1 && direction === 'after' && (
                  <div
                    style={{
                      display: 'flex',
                      gap: 16,
                      alignItems: 'center',
                      marginTop: -2,
                    }}>
                    <div>{task.title}</div>
                    <div className={cls.destName}>{task.createTime}</div>
                  </div>
                )}
              </div>
            </div>
            <div>
              {task.approveType != '起始' &&
                task.approveType != '子流程' &&
                task.records
                  ?.sort((a, b) => (a.createTime < b.createTime ? -1 : 1))
                  .map((record) => {
                    if (record && record.createUser && record.createUser.length > 0) {
                      return (
                        <>
                          <div
                            style={{ display: 'flex', gap: 16, alignItems: 'center' }}
                            key={record.id}>
                            <EntityIcon entityId={record!.createUser} showName />
                            <span
                              style={{ cursor: 'pointer' }}
                              onClick={(event) => {
                                event.stopPropagation();
                                onChat(record!.createUser, task.belongId);
                              }}>
                              <img
                                src="/svg/dot/chatActive.svg"
                                style={{ width: '20px' }}></img>
                              沟通
                            </span>
                            {approvalStatus(record.status)}
                            <div className={cls.approverTime}>{record.createTime}</div>
                          </div>
                          <div className={cls.comment}>
                            审批意见：
                            {record!.comment || (record.status >= 200 ? '驳回' : '同意')}
                          </div>
                        </>
                      );
                    }
                  })}
              {task.status === TaskStatus.InApproval && (
                <div
                  className={cls.approval}
                  style={{ color: '#0052d9', backgroundColor: '#d9e1ff' }}>
                  <img src="/svg/dot/review.svg" alt="" />
                  审核中
                </div>
              )}
              {_isSendInfo && (
                <div onClick={(e) => e.stopPropagation()}>
                  &nbsp;|
                  <Popconfirm
                    title="是否要对当前审批角色进行短信催办"
                    onConfirm={async () => {
                      const res = await current.sendTaskInfo();
                      if (res.success) {
                        message.success('短信催办成功');
                      }
                    }}>
                    &nbsp;&nbsp;
                    <span className={cls.sendInfo}>短信催办</span>
                  </Popconfirm>
                </div>
              )}
            </div>
          </Space>
        </div>
      );
    };
    const loadTodoTaskInfo = () => {
      return instance!
        .tasks!.filter((a) => a.status < 100)
        .sort((a, b) => (a.createTime < b.createTime ? -1 : 1))
        .map((task) => {
          const node = getNodeByNodeId(task.nodeId, current.instanceData?.node);
          const header = (
            <>
              {renderApproverInfo(node, task)}
              <Executors
                nodeId={task.nodeId}
                trigger={'before'}
                current={current}
                formData={formData}
                command={command.current}
              />
            </>
          );
          if (task.records && task.records.length > 0) {
            return (
              <Timeline.Item
                className={cls.timelineReview}
                dot={<img src={loadWorkStatus(task.status).img}></img>}
                key={task.id}>
                <Collapse>
                  <Panel header={header} key={'1'}>
                    <div style={{ padding: 10 }} key={task.id}>
                      {loadTaskRecordInfo(task, node)}
                    </div>
                  </Panel>
                </Collapse>
              </Timeline.Item>
            );
          }
          return (
            <Timeline.Item
              key={task.id}
              className={cls.timelineReview}
              dot={<img src={loadWorkStatus(task.status).img}></img>}>
              {header}
            </Timeline.Item>
          );
        });
    };
    const loadBeginInfo = () => {
      if (instance.tasks?.find((a) => a.approveType == '起始')) {
        return <></>;
      }
      return (
        <div>
          <Timeline.Item
            className={cls[loadWorkStatus(TaskStatus.ApplyStart).className]}
            dot={<img src={loadWorkStatus(TaskStatus.ApplyStart).img}></img>}>
            <Card>
              <Collapse ghost accordion>
                <Panel
                  header={
                    <div style={{ justifyContent: 'space-between', ...styleDisplay }}>
                      <div style={{ display: 'flex' }}>
                        <div style={{ ...stylePaddding }}>起始</div>
                        <div style={{ ...stylePaddding }}>
                          {instance.createTime.substring(
                            0,
                            instance.createTime.length - 4,
                          )}
                        </div>
                        <div style={{ ...stylePaddding }}>
                          发起人：
                          <EntityIcon entityId={instance.createUser} showName />
                        </div>
                        <div style={{ ...stylePaddding }}>{instance.content}</div>
                      </div>
                    </div>
                  }
                  key="1">
                  {current.instanceData && (
                    <WorkForm
                      allowEdit={false}
                      belong={current.belong}
                      nodeId={current.instanceData.node.id}
                      data={current.instanceData}
                      allowLabelPrint={current.metadata.status < 200}
                    />
                  )}
                </Panel>
              </Collapse>
            </Card>
          </Timeline.Item>
        </div>
      );
    };

    // 按照时间线排序展示
    const sortRender = () => {
      const records: any[] = [];
      current.instance?.tasks?.forEach((task) => {
        const node = getNodeByNodeId(task.nodeId, current.instanceData?.node);
        if (task.records) {
          task.records.forEach((item) => {
            records.push({
              ...item,
              destName:
                item.status >= 200 ? '[驳回重批]-' + node?.destName : node?.destName,
              approveType: task.approveType,
            });
          });
        }
        if (task.status === TaskStatus.InApproval) {
          records.push(task);
        }
      });
      // 因为审批中的任务没有record所以需要取task的updateTime进行排序展示
      const getField = (record: any) => {
        return record.status === TaskStatus.InApproval ? 'updateTime' : 'createTime';
      };
      return records
        .sort((a, b) => (a[getField(a)] < b[getField(b)] ? -1 : 1))
        .map((record) => {
          return (
            <Timeline.Item
              key={record.id}
              className={cls[loadWorkStatus(record.status)?.className]}
              dot={<img src={loadWorkStatus(record.status)?.img}></img>}>
              <div className={cls.approverInfo}>
                <div className={cls.approverHeader}>
                  <div className={cls.approverLeft}>
                    <div className={cls.approveType}>{record.approveType}</div>
                    <div className={cls.destName}>{record.destName}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <EntityIcon entityId={record!.createUser} showName />
                  <span
                    style={{ cursor: 'pointer' }}
                    onClick={(event) => {
                      event.stopPropagation();
                      onChat(record!.createUser, record.belongId);
                    }}>
                    <img src="/svg/dot/chatActive.svg" style={{ width: '20px' }}></img>
                    沟通
                  </span>
                  {approvalStatus(record.status)}
                  <div className={cls.approverTime}>{record[getField(record)]}</div>
                </div>
                <div className={cls.comment}>审批意见：{record.comment}</div>
              </div>
            </Timeline.Item>
          );
        });
    };
    const mainContent = (
      <>
        <div className={cls.flowTitle}>
          <EntityIcon showName entityId={instance.shareId} />
          <span style={{ color: '#888', fontSize: 14, marginLeft: 20 }}>
            {instance.title}
          </span>
        </div>
        <div className={cls.timeline} style={{ padding: '0px 20px' }}>
          <Timeline>
            <Space
              size={12}
              className={cls.examineProcess}
              direction="vertical"
              style={{ width: '100%' }}>
              {sort ? (
                sortRender()
              ) : (
                <>
                  {loadBeginInfo()}
                  {loadTaskInfo(children)}
                  {loadTodoTaskInfo()}
                </>
              )}
            </Space>
          </Timeline>
        </div>
      </>
    );
    // if (direction != 'after' && instance.taskId && instance.taskId.length > 10) {
    //   const startTask = instance.tasks?.find((i) => i.approveType == '起始');
    //   if (startTask) {
    //     return (
    //       <RenderOtherWorkInstance
    //         task={startTask}
    //         current={current}
    //         direction={'before'}
    //         taskId={instance.taskId}
    //         subNode={mainContent}></RenderOtherWorkInstance>
    //     );
    //   }
    // }
    return mainContent;
  };
  const loadCurrentFormInfo = () => {
    if (!current.instance) {
      return <></>;
    }
    return (
      <Card className={cls.workForm} style={{ margin: 20 }}>
        {current.instanceData && (
          <WorkForm
            allowEdit={false}
            belong={current.belong}
            nodeId={current.instanceData.node.id}
            data={current.instanceData}
            allowLabelPrint={current.metadata.status < 200}
            service={service.current!}
            tabBarExtraContent={<Print current={current} service={service.current} />}
          />
        )}
      </Card>
    );
  };

  const loadItems = () => {
    var forms = getNodeByNodeId(
      current.taskdata.nodeId,
      current.instanceData!.node,
    )?.primaryForms;
    var existForm = forms && forms.length > 0;
    /** tab标签页 */
    const items = [
      {
        key: 'workdetails',
        label: `办事详情`,
        children: (
          <>
            <div className={cls['content']}>
              {/** 时间轴 */}
              <div className={cls.examineContent}>{loadCurrentFormInfo()}</div>
              {!existForm && !['子流程', '起始'].includes(current.typeName) && (
                <TaskApproval task={current} fromData={formData} finished={finished} />
              )}
            </div>
          </>
        ),
      },
      {
        key: 'flowdetails',
        label: `流程跟踪`,
        children: (
          <>
            <Card className={cls.flow}>
              <LoadTimeline
                current={current}
                instance={current.instance}
                sort={segmented === 'timeline'}
              />
            </Card>
            <Affix style={{ position: 'absolute', right: 10, bottom: 100 }}>
              <Segmented
                value={segmented}
                onChange={(value) => {
                  setSegmented(value as segmentedTypes);
                }}
                options={[
                  {
                    value: 'default',
                    icon: <OrgIcons type={'icons/list'} size={22} />,
                  },
                  {
                    value: 'timeline',
                    icon: <OrgIcons type={'icons/icon'} size={22} />,
                  },
                ]}
              />
            </Affix>
            <ApprovalReview
              task={current}
              membersObj={membersObj}
              onChat={(memberId, belongId) => {
                onChat(memberId, belongId ?? orgCtrl.user.id);
              }}></ApprovalReview>
          </>
        ),
      },
    ];
    if (existForm) {
      const Center: React.FC = () => {
        const [key, setKey] = useState(generateUuid());
        useEffect(() => {
          const id = command.current.subscribe(() => setKey(generateUuid()));
          return () => {
            return command.current.unsubscribe(id);
          };
        }, []);
        return (
          <>
            <div style={{ height: 'calc(100% - 80px)', overflow: 'auto' }}>
              <WorkForm
                key={key}
                allowEdit={true}
                belong={current.belong}
                nodeId={current.taskdata.nodeId}
                data={current.instanceData!}
                tabBarExtraContent={<Print current={current} service={service.current} />}
              />
            </div>
            {!['子流程', '起始'].includes(current.typeName) && (
              <TaskApproval task={current} fromData={formData} finished={finished} />
            )}
          </>
        );
      };
      items.unshift({
        key: 'formedit',
        label: `填写表单`,
        children: <Center></Center>,
      });
    }
    return items;
  };

  useEffect(() => {
    if (current.instanceData) {
      const items = loadItems();
      if (!selectKey) {
        setActions(items);
        setSelectKey(items[0].key);
      } else {
        const item = items.find((i) => i.key === selectKey);
        setItem(item?.children);
      }
    }
  }, [current.instanceData, selectKey, segmented]);

  if (!loaded) {
    return (
      <Spin tip={'配置信息加载中...'}>
        <div style={{ width: '100%', height: '100%' }}></div>
      </Spin>
    );
  }
  if (current.instance && current.instanceData?.node) {
    return (
      <div className={cls['work-content']}>
        <div style={{ height: '100%' }}>
          <PreviewLayout
            entity={current}
            actions={actions}
            selectKey={selectKey}
            onActionChanged={(key: string) => {
              setSelectKey(key);
            }}>
            {item}
          </PreviewLayout>
        </div>
        {selectNode && (
          <TaskDrawer
            current={selectNode}
            isOpen={selectNode != undefined}
            onClose={() => setSelectNode(undefined)}
            instance={current.instance!}
          />
        )}
      </div>
    );
  }
  return (
    <div style={{ width: '100%', height: '100%', textAlign: 'center' }}>
      <h3 style={{ padding: 20 }}>办事数据加载失败!</h3>
      <Empty />
      <TaskApproval task={current} fromData={formData} finished={finished} />
    </div>
  );
};

export default TaskContent;
