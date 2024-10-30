import { Card, Collapse, Empty, Spin, Timeline, Space, message, Popconfirm } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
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
import { SelectBox, TextBox } from 'devextreme-react';
import { Member } from '@/ts/core/target/base/member';
import { executeCmd } from '@/executor/action';
import { WorkTask } from '@/ts/core/work/task';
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
let isSendInfo = false;
const TaskContent: React.FC<TaskDetailType> = ({ current, finished }) => {
  const [selectNode, setSelectNode] = useState<WorkNodeDisplayModel>();
  const [loaded] = useAsyncLoad(() => current.loadInstance());
  const formData = new Map<string, model.FormEditData>();
  const command = useRef(new Controller('TaskContent'));
  const [actions, setActions] = useState<IActions[]>([]);
  const [selectKey, setSelectKey] = useState('');
  const [item, setItem] = useState<any>();
  const [membersObj, setMembersObj] = useState<IMembersObj>();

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

  const onChat = async (selectTarget?: schema.XTarget, _belongId?: string) => {
    const company = orgCtrl.user.companys.filter((i) => i.belongId === _belongId)[0];
    if (!selectTarget || !company) {
      message.error('请选择需要联系的审批人');
      return;
    }
    await company.loadMembers();
    const entity = new Member(selectTarget, company);
    executeCmd('openChat', entity);
  };
  /** 加载时间条 */
  const LoadTimeline: React.FC<{ current: IWorkTask }> = ({ current }) => {
    const [center, setCenter] = useState(<></>);
    const [loading, setLoading] = useState(false);
    if (!current.instance) return <></>;

    const styleDisplay = { display: 'flex', alignItems: 'center' };
    const stylePaddding = { paddingRight: '24px' };

    const loadAllNodes = async (task: schema.XWorkTask) => {
      const res = await current.loadAllNodes(task.id);
      const workTask = new WorkTask(res.instance, orgCtrl.work.user, true);
      await workTask.loadInstance(true, true);
      setLoading(true);
      setCenter(<LoadTimeline current={workTask} />);
    };
    const loadTaskRecordInfo = (
      task: schema.XWorkTask,
      record: schema.XWorkRecord,
      node?: model.WorkNodeModel,
    ) => {
      if (record && current.instance) {
        var recordData = current.instanceData;
        let content = renderApproverInfo(node, task, record.status, record.comment);
        if (record.data && record.data[0] !== '$') {
          recordData = eval(`(${record.data})`);
        }
        if (task.approveType == '起始') {
          return (
            <>
              <Collapse>
                <Panel header={content} key="1">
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
        if (!loading && node && node.forms.length > 0) {
          loadAllNodes(task);
        }
        return (
          <>
            {loading && node && node.forms.length > 0 ? (
              <Collapse>{center}</Collapse>
            ) : (
              <Card>{content}</Card>
            )}
            <Executors
              nodeId={task.nodeId}
              trigger={'after'}
              current={current}
              formData={formData}
              command={command.current}
            />
          </>
        );
      }
      return <></>;
    };
    const loadTaskInfo = () => {
      return current
        .instance!.tasks?.filter((a) => a.status >= 100)
        .map((a) => {
          const node = getNodeByNodeId(a.nodeId, current.instanceData?.node);
          return a.records
            ?.sort((a, b) => (a.createTime < b.createTime ? -1 : 1))
            .map((record) => {
              return (
                <Timeline.Item
                  key={record.id}
                  className={cls[loadWorkStatus(record.status)?.className]}
                  dot={<img src={loadWorkStatus(record.status)?.img}></img>}>
                  {loadTaskRecordInfo(a, record, node)}
                </Timeline.Item>
              );
            });
        });
    };

    const renderApproverList = (task: schema.XWorkTask) => {
      const [selectTarget, setSelectTarget] = useState<schema.XTarget>();
      let members: schema.XTarget[] = [];
      if (membersObj) {
        members = membersObj[task.identityId]?.members;
      }
      if (!members?.length) return <></>;
      return (
        <div className={cls.approver}>
          <SelectBox
            width={130}
            displayExpr={'name'}
            valueExpr={'id'}
            itemRender={(item) => {
              return <EntityIcon entity={item} showName />;
            }}
            dataSource={members}
            onSelectionChanged={(e) => {
              setSelectTarget(e.selectedItem);
            }}
            labelMode="floating"
            label="联系审批人"
            fieldRender={(item) => {
              return (
                <div className={cls.approverList}>
                  {item && <EntityIcon entity={item} />}
                  <TextBox value={item?.name}></TextBox>
                </div>
              );
            }}
          />
          &nbsp;
          <img
            src="/svg/dot/chatActive.svg"
            style={{ cursor: 'pointer', width: '20px' }}
            onClick={onChat.bind(
              this,
              selectTarget,
              membersObj?.[task.identityId]?.originId,
            )}></img>
        </div>
      );
    };

    const renderApproverInfo = (
      node: model.WorkNodeModel | undefined,
      task: schema.XWorkTask,
      status: TaskStatus,
      comment?: string,
    ) => {
      let approvalStatus = <></>;
      let chat = <></>;
      const isTodo = current
        .instance!.tasks!.filter((a) => a.status < 100)
        .find((i) => i.id === task.id);
      let canUrge = false;
      if (current.instanceData?.node.resource) {
        const resource = JSON.parse(current.instanceData?.node.resource);
        canUrge = resource?.canUrge?.isSendInfo || false;
      }
      const _isSendInfo = canUrge && isSendInfo && isTodo;
      switch (status) {
        case TaskStatus.InApproval:
          approvalStatus = (
            <div
              className={cls.approval}
              style={{ color: '#0052d9', backgroundColor: '#d9e1ff' }}>
              <img src="/svg/dot/review.svg" alt="" />
              审核中
            </div>
          );
          break;
        case TaskStatus.BackStartStatus:
          approvalStatus = (
            <div
              className={cls.approval}
              style={{ color: '#E37318', backgroundColor: '#FFF1E9' }}>
              <img src="/svg/dot/refuse.svg" alt="" />
              已驳回
            </div>
          );
          break;
        case TaskStatus.ApprovalStart:
          approvalStatus = (
            <div
              className={cls.approval}
              style={{ color: '#32BD41', backgroundColor: 'rgba(46, 202, 181, 0.1)' }}>
              <img src="/svg/dot/success.svg" alt="" />
              已通过
            </div>
          );
          break;
      }
      if (node?.destName?.includes('单位')) {
        chat = renderApproverList(task);
      } else if (node?.destName?.includes('发起人') || task.approveType === '起始') {
        chat = <EntityIcon entityId={task.createUser} showName />;
      }
      return (
        <div className={cls.approverInfo}>
          <Space size={8} direction="vertical" style={{ width: '100%' }}>
            <div className={cls.approverHeader}>
              <div className={cls.approverLeft}>
                <div className={cls.approveType}>{task.approveType}</div>
                {approvalStatus}
                <div className={cls.destName}>{node?.destName}</div>
              </div>
              <div className={cls.approverTime}>
                {task.createTime.substring(0, task.createTime.length - 4)}
              </div>
            </div>
            <div className={cls.information} onClick={(e) => e.stopPropagation()}>
              {chat}
              {_isSendInfo && (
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
              )}
            </div>
            {comment && <div className={cls.comment}>审批意见：{comment}</div>}
          </Space>
        </div>
      );
    };

    const loadTodoTaskInfo = () => {
      return current
        .instance!.tasks!.filter((a) => a.status < 100)
        .sort((a, b) => (a.createTime < b.createTime ? -1 : 1))
        .map((task) => {
          const node = getNodeByNodeId(task.nodeId, current.instanceData?.node);
          const header = (
            <>
              {renderApproverInfo(node, task, TaskStatus.InApproval)}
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
                dot={<img src="/svg/dot/review.svg"></img>}
                key={task.id}>
                <Collapse>
                  <Panel header={header} key={'1'}>
                    {task.records
                      .sort((a, b) => (a.createTime < b.createTime ? -1 : 1))
                      .map((record) => {
                        return (
                          <div style={{ padding: 10 }} key={record.id}>
                            {loadTaskRecordInfo(task, record, node)}
                          </div>
                        );
                      })}
                  </Panel>
                </Collapse>
              </Timeline.Item>
            );
          }
          return (
            <Timeline.Item
              key={task.id}
              className={cls.timelineReview}
              dot={<img src="/svg/dot/review.svg"></img>}>
              {header}
            </Timeline.Item>
          );
        });
    };
    const loadBeginInfo = () => {
      if (
        !current.instance ||
        current.instance!.tasks?.find((a) => a.approveType == '起始')
      ) {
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
                          {current.instance.createTime.substring(
                            0,
                            current.instance.createTime.length - 4,
                          )}
                        </div>
                        <div style={{ ...stylePaddding }}>
                          发起人：
                          <EntityIcon entityId={current.instance.createUser} showName />
                        </div>
                        <div style={{ ...stylePaddding }}>{current.instance.content}</div>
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
    return (
      <>
        <div className={cls.flowTitle}>审批流程：</div>
        <div style={{ padding: '0px 20px' }}>
          <Timeline>
            <Space
              size={12}
              className={cls.examineProcess}
              direction="vertical"
              style={{ width: '100%' }}>
              {loadBeginInfo()}
              {loadTaskInfo()}
              {loadTodoTaskInfo()}
            </Space>
          </Timeline>
        </div>
      </>
    );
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
        key: 'findWork',
        label: `办事详情`,
        children: (
          <>
            <div className={cls['content']}>
              {/** 时间轴 */}
              <div className={cls.examineContent}>{loadCurrentFormInfo()}</div>
              {!existForm && current.typeName !== '子流程' && (
                <TaskApproval task={current} fromData={formData} finished={finished} />
              )}
            </div>
          </>
        ),
      },
      {
        key: 'flow',
        label: `流程跟踪`,
        children: (
          <>
            <Card className={cls.flow}>
              <LoadTimeline current={current} />
            </Card>
            <ApprovalReview
              task={current}
              membersObj={membersObj}
              onChat={onChat}></ApprovalReview>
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
            {current.typeName !== '子流程' && (
              <TaskApproval task={current} fromData={formData} finished={finished} />
            )}
          </>
        );
      };
      items.unshift({
        key: 'writeForm',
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
  }, [current.instanceData, selectKey]);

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
