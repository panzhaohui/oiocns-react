import { changeRecords } from '@/components/Common/ExecutorShowComp';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import FormItem from '@/components/DataStandard/WorkForm/Viewer/formItem';
import { command, model, schema } from '@/ts/base';
import { IWorkTask, TaskStatus } from '@/ts/core';
import { IExecutor } from '@/ts/core/work/executor';
import {
  AddNodeType,
  convertToFields,
  loadParentApprovalNode,
  WorkNodeDisplayModel,
} from '@/utils/work';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import ProTable from '@ant-design/pro-table';
import { Button, Card, Input, Modal, Space, message, Dropdown, Badge } from 'antd';
import type { ItemType } from 'antd/lib/menu/hooks/useItems';
import React, { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import cls from './index.module.less';
import orgCtrl from '@/ts/controller';
import lodash from 'lodash';
import { $confirm } from '@/utils/react/antd';
import { XValidation } from '@/ts/base/schema';
import { ValidationModal } from '@/components/Common/Validate/ValidationModal';

export interface TaskDetailType {
  task: IWorkTask;
  finished: () => void;
  fromData?: Map<string, model.FormEditData>;
  children?: ReactNode;
}

export interface ConfirmProps {
  task: IWorkTask;
  executor: IExecutor;
}

const TaskApproval: React.FC<TaskDetailType> = ({ task, finished, fromData }) => {
  if (task.isHistory) {
    return <></>;
  }
  const [open, setOpen] = React.useState<boolean>(false);
  const [comment, setComment] = useState<string>(task.approvalRemark);
  const [confirm, setConfirm] = useState(<></>);
  const gatewayData = new Map<string, string[]>();
  const [nextNodes, setNextNodes] = useState<schema.XWorkNode[]>([]);
  const [commonLanguage, setCommonLanguage] = useState<string[]>([]);
  const [currentCommon, setCurrentCommon] = useState<number | null>(null);
  const [validates, setValidates] = useState<XValidation[]>([]);
  const [validateVisible, setValidateVisible] = useState(false);

  const getCommonLanguage = async () => {
    await orgCtrl.user.cacheObj.all(true);
    const _commonLanguage = await orgCtrl.user.cacheObj.get<string[]>('commonLanguage');
    if (_commonLanguage) {
      setCommonLanguage(_commonLanguage);
    }
  };
  useEffect(() => {
    orgCtrl.user.cacheObj.subscribe('commonLanguage', (res) => {
      setCommonLanguage(res);
    });
    getCommonLanguage();

    setValidates(task.instanceData?.validation ?? []);
  }, []);
  // 审批
  const approvalTask = async (status: number, backId?: string, isSkip?: boolean) => {
    await task.approvalTask(status, undefined, fromData, gatewayData, backId, isSkip);
    if (status == TaskStatus.RefuseStart) {
      // if (task.instanceData?.reception) {
      //   const executor = new ReceptionChange(
      //     {
      //       id: '',
      //       funcName: '任务状态变更',
      //       trigger: '',
      //     },
      //     task,
      //   );
      //   await executor.reject();
      // }
    }
    command.emitter('preview', 'work');
    finished();
  };

  const validation = (): boolean => {
    if (task.instanceData && fromData) {
      const valueIsNull = (value: any) => {
        return (
          value === null ||
          value === undefined ||
          (typeof value === 'string' && value.length < 1)
        );
      };
      for (const formId of fromData.keys()) {
        const data: any = fromData.get(formId)?.after.at(-1) ?? {};
        for (const item of task.instanceData.fields[formId]) {
          const isRequired = task.instanceData.data[formId]
            .at(-1)
            ?.rules?.find(
              (i) => i.destId === item.id && i.typeName === 'isRequired',
            )?.value;
          if (
            (isRequired == undefined || isRequired == true) &&
            item.options?.isRequired &&
            valueIsNull(data[item.id])
          ) {
            return false;
          }
        }
      }
    }
    return true;
  };

  const approving = async () => {
    if (validation()) {
      if (
        ['事项'].includes(task.taskdata.taskType) &&
        task.taskdata.approveType != '抄送'
      ) {
        const res = await task.loadNextNodes();
        if (res.success) {
          if (res.data?.result) {
            const customNodes = res.data.result.filter((a) =>
              [AddNodeType.CUSTOM, AddNodeType.Confluence].includes(
                a.nodeType as AddNodeType,
              ),
            );
            if (customNodes.length > 0) {
              setOpen(true);
              setNextNodes(customNodes);
              return;
            }
          }
        } else {
          message.warn('查询下一节点异常!');
          return;
        }
      }
      await approvalTask(TaskStatus.ApprovalStart);
    } else {
      message.warn('请完善表单内容再提交!');
    }
  };

  const Confirm: React.FC<ConfirmProps> = (props) => {
    const [open, setOpen] = useState(true);

    let content: ReactNode = null;
    let title = '字段变更确认';
    const funcName = props.executor.metadata.funcName;
    if (funcName == '字段变更') {
      content = (
        <Space style={{ width: '100%' }} direction="vertical">
          <span>确认后，您的数据将自动产生变更操作，变更字段如下</span>
          {props.executor.metadata.changes.map((item, index) => {
            item.fieldChanges.forEach((change) => {
              switch (change.options?.defaultType) {
                case 'currentPeriod':
                  change.after = task.belong.financial.current;
                  break;
              }
            });
            return (
              <Card key={index} title={item.name}>
                <ProTable
                  key={'id'}
                  search={false}
                  options={false}
                  tableAlertRender={false}
                  dataSource={item.fieldChanges}
                  columns={changeRecords}
                />
              </Card>
            );
          })}
        </Space>
      );
    } else if (funcName == '任务状态变更') {
      if (!task.instanceData?.reception) {
        message.warning('未找到任务接收信息，该办事需要从任务接收中发起提交！');
        return;
      }
      content = (
        <Space style={{ width: '100%' }} direction="vertical">
          <div>
            <span>确认后，将会将任务 </span>
            <EntityIcon entity={task.instanceData.reception} showName />
            <span>{task.instanceData.reception.period}</span>
            <span>状态变更为已完成</span>
          </div>
          <div style={{ color: 'red' }}>
            任务状态变更执行器已过时且不产生任何效果，所有逻辑已移至数据核，请从办事配置中移除
          </div>
        </Space>
      );
    } else if (funcName == '复制表到子表') {
      title = '复制表到子表';
      content = (
        <Space style={{ width: '100%' }} direction="vertical">
          <span>确认后，将会将</span>
          <Space size={10} style={{ fontWeight: 500 }}>
            {props.executor.metadata.copyForm.map((item, idx) => {
              return (
                <div key={idx}>
                  <span key={item[0].id} style={{ backgroundColor: '#ccc' }}>
                    {item[0].name}
                  </span>
                  复制到
                  <span key={item[1].id} style={{ backgroundColor: '#ccc' }}>
                    {item[1].name}
                  </span>
                </div>
              );
            })}
          </Space>
          <div></div>
        </Space>
      );
    } else if (funcName == '商城订单同步') {
      title = '商城订单同步';
      content = (
        <Space style={{ width: '100%' }} direction="vertical">
          <span>确认后，将会将办事所属空间写入</span>
          <Space size={10} style={{ fontWeight: 500 }}>
            {props.executor.metadata.mallOrderSyncForm.forms.map(
              (item: any, idx: number) => {
                return (
                  <div key={idx}>
                    <span
                      key={item.id}
                      style={{ backgroundColor: '#ccc', marginRight: 8 }}>
                      {item.name}
                    </span>
                  </div>
                );
              },
            )}
          </Space>
        </Space>
      );
    } else {
      return <></>;
    }

    return (
      <Modal
        open={open}
        title={title}
        width={1200}
        onOk={async () => {
          try {
            await props.executor.execute(fromData ?? new Map());
            await approving();
            setOpen(false);
          } catch (error) {
            message.error((error as Error).message);
          }
        }}
        onCancel={() => {
          setOpen(false);
        }}>
        {content}
      </Modal>
    );
  };

  if (task.taskdata.status >= TaskStatus.ApprovalStart) {
    return <></>;
  }

  const addCommonLanguage = () => {
    let value: string;
    const modal = Modal.confirm({
      icon: <></>,
      title: '添加常用语',
      okText: '确认',
      cancelText: '取消',
      maskClosable: true,
      content: (
        <input
          style={{ width: '100%' }}
          onChange={(e) => {
            value = e.target.value;
          }}
        />
      ),
      onOk: () => {
        const _commonLanguage = [...commonLanguage, value];
        orgCtrl.user.cacheObj.set('commonLanguage', _commonLanguage);
        orgCtrl.user.cacheObj.notity('commonLanguage', _commonLanguage);
        modal.destroy();
      },
      onCancel: () => modal.destroy(),
    });
  };

  const deleteCommonLanguage = (idx: number) => {
    const _commonLanguage = commonLanguage;
    _commonLanguage.splice(idx, 1);
    orgCtrl.user.cacheObj.set('commonLanguage', _commonLanguage);
    orgCtrl.user.cacheObj.notity('commonLanguage', _commonLanguage);
  };

  const onBack = async (e: any) => {
    await $confirm({
      title: '确认退回吗？',
      content: '退回请注意,可填写退回原因,说明情况',
    });
    const backId = e.key;
    if (['1', '2', '3'].includes(backId)) {
      await approvalTask(TaskStatus.BackStartStatus, backId, false);
    } else {
      const _task = task.instance?.tasks?.find((task) => task.nodeId === backId);
      if (_task) {
        await approvalTask(TaskStatus.BackStartStatus, _task.id, false);
      } else {
        message.error('办事退回失败');
      }
    }
  };

  const memus = useMemo(() => {
    let itemTypes: ItemType[] = [];
    if (task.instance && task.instance.taskId && task.instance.taskId.length > 0) {
      itemTypes.push({
        key: '1',
        label: '主流程发起人',
      });
    }
    itemTypes.push({
      key: '2',
      label: '上一审批人',
    });
    if (task.node) {
      itemTypes.push(
        ...loadParentApprovalNode(
          task.taskdata.nodeId,
          task.node as unknown as WorkNodeDisplayModel,
        )
          .filter((a) => a.id != task.taskdata.nodeId)
          ?.map((a) => {
            return {
              key: a.id,
              label: `[${a.type}] ${a.name}:${a.destName ?? '发起人'}`,
            };
          }),
      );
    }
    return itemTypes;
  }, [task, comment]);

  const renderRefruse = useCallback(() => {
    if (
      task.taskdata.approveType != AddNodeType.END &&
      task.taskdata.approveType != AddNodeType.CC
    ) {
      if (task.targets.length > 0) {
        return (
          <Button
            danger
            onClick={() => {
              if (task.targets.length === 2) {
                approvalTask(TaskStatus.RefuseStart, task.id, false);
              }
            }}
            type="primary"
            style={{ height: '36px', background: '#F43F3F' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <CloseOutlined style={{ fontSize: '12px' }} />
              &nbsp; 退回
            </div>
          </Button>
        );
      }
      return (
        <Dropdown
          menu={{
            items: memus,
            onClick: onBack,
          }}
          placement="topLeft">
          <Button danger type="primary" style={{ height: '36px', background: '#F43F3F' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <CloseOutlined style={{ fontSize: '12px' }} />
              &nbsp; 退回
            </div>
          </Button>
        </Dropdown>
      );
    }
    return <></>;
  }, [task, comment]);
  return (
    <>
      <Modal
        width={400}
        title="请选择审批人"
        open={open}
        onOk={async () => {
          if (gatewayData.size === 0) return message.error('请选择审批人');
          setOpen(false);
          await approvalTask(TaskStatus.ApprovalStart);
        }}
        onCancel={() => setOpen(false)}>
        {nextNodes
          .map((a) => convertToFields(a, task.belong))
          .map((field) => (
            <FormItem
              rules={[]}
              key={field.id}
              data={gatewayData}
              numStr={'1'}
              field={field}
              belong={task.belong}
              onValuesChange={(field, data) => {
                gatewayData.set(field, Array.isArray(data) ? data : [data]);
              }}
            />
          ))}
      </Modal>
      {validateVisible && (
        <ValidationModal data={validates} onCancel={() => setValidateVisible(false)} />
      )}
      <div className={cls.examine}>
        <div className={cls.examineContent}>
          <div>审批意见：</div>
          <div className={cls.examineInput}>
            <Input.TextArea
              placeholder="请输入审批意见"
              bordered={false}
              value={comment}
              style={{ height: '30px', resize: 'none' }}
              onChange={(e) => {
                task.approvalRemark = e.target.value;
                setComment(e.target.value);
              }}
            />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {validates.length > 0 && (
            <Badge count={validates.length}>
              <Button
                style={{ height: '36px' }}
                onClick={() => {
                  setValidateVisible(true);
                }}>
                校验说明
              </Button>
            </Badge>
          )}

          <Dropdown
            dropdownRender={() => {
              return (
                <div className={cls.dropdownContent}>
                  <div className={cls.commonLanguageHeader}>
                    <div>常用语</div>
                    <div onClick={addCommonLanguage}>添加常用语</div>
                  </div>
                  {commonLanguage.length ? (
                    commonLanguage.map((v, i) => {
                      return (
                        <div
                          key={i}
                          className={cls.commonLanguageItem}
                          onMouseOut={() => {
                            setCurrentCommon(null);
                          }}
                          onMouseOver={() => {
                            setCurrentCommon(i);
                          }}
                          onClick={() => {
                            task.approvalRemark = v;
                            setComment(v);
                          }}>
                          <div className={cls.text}>{v}</div>
                          <div>
                            <img
                              src="/svg/operate/delCommonLanguage.svg"
                              style={{ opacity: currentCommon === i ? 100 : 0 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteCommonLanguage(i);
                              }}></img>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className={cls.noCommonLanguage}>
                      <img src="/img/work/noCommonLanguage.png" alt="" />
                      <div>
                        未设置常用语，
                        <span
                          style={{ color: '#366ef4', cursor: 'pointer' }}
                          onClick={addCommonLanguage}>
                          添加常用语
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            }}
            placement="bottomLeft"
            arrow>
            <div>
              <img
                src="/svg/dot/commonLanguage.svg"
                onClick={() => {
                  if (!comment) return;
                  const _commonLanguage = [...commonLanguage, comment];
                  orgCtrl.user.cacheObj.set('commonLanguage', _commonLanguage);
                  orgCtrl.user.cacheObj.notity('commonLanguage', _commonLanguage);
                }}
                style={{ cursor: 'pointer' }}
              />
              常用语
            </div>
          </Dropdown>
          {renderRefruse()}
          <Button
            type="primary"
            style={{ height: '36px' }}
            onClick={lodash.debounce(
              async () => {
                await $confirm({
                  title: '确认通过吗？',
                  content: '确认通过，任务将进行下一步',
                });
                const executor = (await task.loadExecutors()).find(
                  (item) =>
                    item.metadata.funcName == '字段变更' ||
                    item.metadata.funcName == '任务状态变更' ||
                    item.metadata.funcName === '复制表到子表' ||
                    item.metadata.funcName === '商城订单同步',
                );
                if (executor) {
                  if (executor.metadata.visible) {
                    setConfirm(<Confirm task={task} executor={executor} />);
                    return;
                  } else {
                    try {
                      await executor.execute(fromData ?? new Map());
                    } catch (error) {
                      message.error((error as Error).message);
                      console.error('执行器异常，请检查:', (error as Error).message);
                      return;
                    }
                  }
                }
                approving();
              },
              1000,
              { leading: true, trailing: false },
            )}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <CheckOutlined style={{ fontSize: '12px' }} />
              &nbsp; 通过
            </div>
          </Button>
        </div>
        {confirm}
      </div>
    </>
  );
};

export default TaskApproval;
