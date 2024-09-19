import { Card, Collapse, Empty, Spin, Timeline, Button, Space, Typography } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import cls from './index.module.less';
import { IWorkTask, IWork } from '@/ts/core';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import WorkForm from '@/executor/tools/workForm';
import ProcessTree from '@/components/Common/FlowDesign/ProcessTree';
import { WorkNodeDisplayModel, loadResource, loadWorkStatus } from '@/utils/work';
import TaskDrawer from './drawer';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { correctWorkNode, getNodeByNodeId } from '@/utils/work';
import TaskApproval from './approval';
import { model, schema } from '@/ts/base';
import { generateUuid } from '@/utils/excel';
import { Controller } from '@/ts/controller';
import { Executors } from './executor';
import { createRoot } from 'react-dom/client';
import PrintTemplate from '@/components/Common/FlowDesign/Config/Components/PrintNode/printTemplate';
import PrintConfigModal from '@/components/Common/FlowDesign/Config/Components/PrintNode/PrintModal';
import { SelectBox } from 'devextreme-react';
import OpenFileDialog from '@/components/OpenFileDialog';
import { CloseOutlined } from '@ant-design/icons';
import { DocumentContent } from './document';
import { useRefInit } from '@/hooks/useRefInit';
import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import PreviewLayout from '@/components/DataPreview/layout';
const { Panel } = Collapse;
export interface TaskDetailType {
  current: IWorkTask;
  finished: () => void;
}

interface IActions {
  key: string;
  label: string;
}

const TaskContent: React.FC<TaskDetailType> = ({ current, finished }) => {
  const [selectNode, setSelectNode] = useState<WorkNodeDisplayModel>();
  const [printModalCreate, setPrintModalCreate] = useState(false);
  const [loaded] = useAsyncLoad(() => current.loadInstance());
  const formData = new Map<string, model.FormEditData>();
  const command = useRef(new Controller('TaskContent'));
  const [actions, setActions] = useState<IActions[]>([]);
  const [selectKey, setSelectKey] = useState('');
  const [item, setItem] = useState<any>();

  const service = useRefInit(() => {
    if (!current.instanceData) {
      return null;
    }
    const svc = new WorkFormService(current.belong, current.instanceData, false);
    svc.init();
    return svc;
  });

  const [printType, setPrintType] = useState<string>('');
  const [print, setPrint] = useState<any>([]);
  const [printModal, setPrintModal] = useState(false);
  const [printLoaded, setPrintLoaded] = useState<boolean>(false);
  const removePrintIframe = () => {
    const oldIframe = document.getElementById('printedIframe');
    if (oldIframe) {
      oldIframe.remove();
    }
  };
  useEffect(() => {
    const fetchData = async () => {
      try {
        const work = (await current.findWorkById(
          current.taskdata.defineId,
        )) as unknown as IWork;
        if (work.application.prints.length == 0 && current.instanceData) {
          work.application.prints = JSON.parse(current.instanceData!.node.resource).print;
        }
        const printsData = await work.application.loadAllPrint();
        if (printsData && !printLoaded) {
          printsData.forEach((item: any) => {
            if (current.instanceData && current.instanceData.node.print) {
              setPrintType(JSON.parse(current.instanceData.node.resource).printData.type);
              if (current.instanceData.node.print.length > 0) {
                current.instanceData.node.print.forEach((item2: any) => {
                  if (item.id === item2.id) {
                    item2 = item;
                  }
                });
                setPrint(current.instanceData.node.print);
                setPrintLoaded(true);
              }
            }
          });
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    fetchData();
    return () => {
      removePrintIframe();
    };
  }, [current.instanceData]);
  const handleRemoveItem = (
    e: React.MouseEvent<HTMLSpanElement, MouseEvent>,
    data: { id: string },
  ) => {
    e.stopPropagation();
    const newPrintData = print.filter((option: { id: string }) => option.id !== data.id);
    //删除保存
    const parsedResource = JSON.parse(current.instanceData!.node.resource);
    let newAttributes = [...parsedResource.printData.attributes].filter(
      (option: { title: string }) => option.title !== data.id,
    );
    let newPrints = [...parsedResource.print].filter(
      (option: { id: string }) => option.id !== data.id,
    );
    parsedResource.printData.attributes = newAttributes;
    parsedResource.print = newPrints;
    const updatedResourceString = JSON.stringify(parsedResource);
    current.instanceData!.node.resource = updatedResourceString;
    setPrint(newPrintData);
  };
  /** 加载时间条 */
  const LoadTimeline: React.FC<{ current: IWorkTask }> = ({ current }) => {
    if (!current.instance) return <></>;
    const styleDisplay = { display: 'flex', alignItems: 'center' };
    const stylePaddding = { paddingRight: '24px' };
    const loadTaskRecordInfo = (
      task: schema.XWorkTask,
      record: schema.XWorkRecord,
      node?: model.WorkNodeModel,
    ) => {
      if (record && current.instance) {
        var recordData = current.instanceData;
        if (record.data && record.data[0] !== '$') {
          recordData = eval(`(${record.data})`);
        }
        if (task.approveType == '起始') {
          const resource = JSON.parse(node?.resource ?? '{}');
          return (
            <Collapse>
              <Panel
                header={
                  <div style={{ justifyContent: 'space-between', ...styleDisplay }}>
                    <div style={{ display: 'flex' }}>
                      <div style={{ ...stylePaddding }}>发起人</div>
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
                    {current.instanceData && (
                      <DocumentContent current={current} service={service.current!} />
                    )}
                    {((printLoaded && resource.print?.length > 0) ||
                      resource.print?.length == 0) && (
                      <a
                        onClick={() => {
                          setPrintModalCreate(true);
                        }}>
                        添加打印模板
                      </a>
                    )}
                    {((printLoaded && resource.print?.length > 0) ||
                      resource.print?.length == 0) && (
                      <SelectBox
                        showClearButton
                        value={printType}
                        placeholder="请选择打印模板"
                        dataSource={print}
                        displayExpr={'name'}
                        valueExpr={'id'}
                        onFocusIn={() => {
                          setPrintType('');
                        }}
                        onValueChange={(e) => {
                          if (!e) return false;
                          setPrintType(e);
                          //保存
                          const parsedResource = JSON.parse(
                            current.instanceData!.node.resource,
                          );
                          parsedResource.printData.type = e;
                          const updatedResourceString = JSON.stringify(parsedResource);
                          current.instanceData!.node.resource = updatedResourceString;
                          setPrintModal(true);
                          //e是拿到的id，放到一个数据里，保存掉。然后进入模版页面
                        }}
                        itemRender={(data) => (
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                            }}>
                            <span
                              style={{
                                whiteSpace: 'pre-wrap',
                                wordBreak: 'break-all',
                                wordWrap: 'break-word',
                              }}>
                              {data.name}
                            </span>
                            <CloseOutlined onClick={(e) => handleRemoveItem(e, data)} />
                          </div>
                        )}
                      />
                    )}
                    {((printLoaded && resource.print?.length > 0) ||
                      resource.print?.length == 0) && (
                      <Button
                        onClick={() => {
                          removePrintIframe();
                          const iframe = document.createElement(
                            'IFRAME',
                          ) as HTMLIFrameElement;
                          iframe.setAttribute(
                            'style',
                            'position:fixed;width:100%;height:100%;left:0px;top:0px; z-index: 1000; background: rgba(0, 0, 0, 0); display: none;',
                          );
                          iframe.setAttribute('id', 'printedIframe');
                          iframe.onload = () => {
                            let doc = iframe.contentWindow?.document;
                            const loading = () => {
                              setTimeout(() => {
                                iframe.contentWindow?.focus();
                                iframe.contentWindow?.print();
                              }, 1000);
                              if (navigator.userAgent.indexOf('MSIE') > 0) {
                                document.body.removeChild(iframe);
                              }
                            };
                            createRoot(
                              doc as unknown as Element | DocumentFragment,
                            ).render(
                              <PrintTemplate
                                printData={resource.printData}
                                print={print}
                                current={current}
                                loading={loading}
                              />,
                            );
                          };
                          document.body.appendChild(iframe);
                        }}>
                        打印
                      </Button>
                    )}
                  </div>
                }
                key="1">
                {recordData && (
                  <WorkForm
                    allowEdit={false}
                    belong={current.belong}
                    nodeId={task.nodeId}
                    data={recordData}
                    isDone={current.metadata.status >= 100}
                    service={service.current!}
                  />
                )}
              </Panel>
            </Collapse>
          );
        }
        var content = (
          <div style={{ display: 'flex' }}>
            <div style={{ ...stylePaddding }}>{node?.type}</div>
            <div style={{ ...stylePaddding }}>
              {record.updateTime.substring(0, record.updateTime.length - 4)}
            </div>
            <div style={{ ...stylePaddding }}>{task.title}</div>
            <div style={{ ...stylePaddding }}>
              审批人：
              <EntityIcon entityId={record.createUser} showName />
            </div>
            <div
              style={{
                ...stylePaddding,
                color: `${record.status < 200 ? '' : 'red'}`,
              }}>
              审批结果：{loadWorkStatus(record.status).text}
            </div>
            <div>{record.comment && <div>审批意见：{record.comment}</div>}</div>
          </div>
        );
        if (node && node.forms.length > 0) {
          content = (
            <Collapse>
              <Panel header={content} key="1">
                {recordData && (
                  <WorkForm
                    allowEdit={false}
                    belong={current.belong}
                    nodeId={task.nodeId}
                    data={recordData}
                  />
                )}
              </Panel>
            </Collapse>
          );
        } else {
          content = <Card>{content}</Card>;
        }
        return (
          <>
            {content}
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
                  className={cls[loadWorkStatus(record.status).className]}
                  dot={<img src={loadWorkStatus(record.status).img}></img>}>
                  {loadTaskRecordInfo(a, record, node)}
                </Timeline.Item>
              );
            });
        });
    };
    const loadTodoTaskInfo = () => {
      return current
        .instance!.tasks!.filter((a) => a.status < 100)
        .sort((a, b) => (a.createTime < b.createTime ? -1 : 1))
        .map((task) => {
          const node = getNodeByNodeId(task.nodeId, current.instanceData?.node);
          const header = (
            <>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ ...stylePaddding }}>{task.approveType}</div>
                <div style={{ ...stylePaddding }}>
                  {task.createTime.substring(0, task.createTime.length - 4)}
                </div>
                <div style={{ color: 'red', ...stylePaddding }}>待审批</div>
                <div style={{ ...stylePaddding }}>审核对象：{node?.destName}</div>
              </div>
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
                dot={<img src="/svg/dot/review.svg"></img>}>
                <Collapse>
                  <Panel header={header} key={'1'}>
                    {task.records
                      .sort((a, b) => (a.createTime < b.createTime ? -1 : 1))
                      .map((record) => {
                        return (
                          <div style={{ padding: 10 }}>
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
              className={cls.timelineReview}
              dot={<img src="/svg/dot/review.svg"></img>}>
              <Card>{header}</Card>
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
      const resource = JSON.parse(current.instanceData?.node.resource ?? '{}');
      return (
        <div>
          <Timeline.Item
            className={cls[loadWorkStatus(0).className]}
            dot={<img src={loadWorkStatus(0).img}></img>}>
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
                      {current.instanceData && (
                        <DocumentContent current={current} service={service.current!} />
                      )}
                      {((printLoaded && resource.print?.length > 0) ||
                        resource.print?.length == 0) && (
                        <a
                          onClick={() => {
                            setPrintModalCreate(true);
                          }}>
                          添加打印模板
                        </a>
                      )}
                      {((printLoaded && resource.print?.length > 0) ||
                        resource.print?.length == 0) && (
                        <SelectBox
                          showClearButton
                          value={printType}
                          placeholder="请选择打印模板"
                          dataSource={print}
                          displayExpr={'name'}
                          valueExpr={'id'}
                          onFocusIn={() => {
                            setPrintType('');
                          }}
                          onValueChange={(e) => {
                            if (!e) return false;
                            setPrintType(e);
                            //保存
                            const parsedResource = JSON.parse(
                              current.instanceData!.node.resource,
                            );
                            parsedResource.printData.type = e;
                            const updatedResourceString = JSON.stringify(parsedResource);
                            current.instanceData!.node.resource = updatedResourceString;
                            setPrintModal(true);
                            //e是拿到的id，放到一个数据里，保存掉。然后进入模版页面
                          }}
                          itemRender={(data) => (
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                              }}>
                              <span
                                style={{
                                  whiteSpace: 'pre-wrap',
                                  wordBreak: 'break-all',
                                  wordWrap: 'break-word',
                                }}>
                                {data.name}
                              </span>
                              <CloseOutlined onClick={(e) => handleRemoveItem(e, data)} />
                            </div>
                          )}
                        />
                      )}
                      {((printLoaded && resource.print?.length > 0) ||
                        resource.print?.length == 0) && (
                        <Button
                          onClick={() => {
                            removePrintIframe();
                            const iframe = document.createElement(
                              'IFRAME',
                            ) as HTMLIFrameElement;
                            iframe.setAttribute(
                              'style',
                              'position:fixed;width:100%;height:100%;left:0px;top:0px; z-index: 1000; background: rgba(0, 0, 0, 0); display: none;',
                            );
                            iframe.setAttribute('id', 'printedIframe');
                            iframe.onload = () => {
                              let doc = iframe.contentWindow?.document;
                              const loading = () => {
                                setTimeout(() => {
                                  iframe.contentWindow?.focus();
                                  iframe.contentWindow?.print();
                                }, 1000);
                                if (navigator.userAgent.indexOf('MSIE') > 0) {
                                  document.body.removeChild(iframe);
                                }
                              };
                              createRoot(
                                doc as unknown as Element | DocumentFragment,
                              ).render(
                                <PrintTemplate
                                  printData={resource.printData}
                                  print={print}
                                  current={current}
                                  loading={loading}
                                />,
                              );
                            };
                            document.body.appendChild(iframe);
                          }}>
                          打印
                        </Button>
                      )}
                    </div>
                  }
                  key="1">
                  {current.instanceData && (
                    <WorkForm
                      allowEdit={false}
                      belong={current.belong}
                      nodeId={current.instanceData.node.id}
                      data={current.instanceData}
                      isDone={current.metadata.status >= 100}
                      service={service.current!}
                    />
                  )}
                </Panel>
              </Collapse>
            </Card>
          </Timeline.Item>
        </div>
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
              isDone={current.metadata.status >= 100}
            />
          )}
        </Card>
      );
    };
    return (
      <>
        {loadCurrentFormInfo()}
        <Typography.Title level={5} style={{ marginBottom: '29px' }}>
          审批流程：
        </Typography.Title>
        <div style={{ padding: '0px 20px' }}>
          <Timeline>
            <Space size={12} className={cls.examineProcess} direction="vertical">
              {loadBeginInfo()}
              {loadTaskInfo()}
              {loadTodoTaskInfo()}
            </Space>
            {printModalCreate && (
              <OpenFileDialog
                multiple
                title={`选择打印模板`}
                accepts={['打印模板']}
                rootKey={''}
                excludeIds={print.filter((i: any) => i.id).map((file: any) => file.id)}
                onCancel={() => setPrintModalCreate(false)}
                onOk={(files) => {
                  //保存到办事上
                  setPrint([...print, ...files]);
                  //保存
                  /* const parsedResource = JSON.parse(current.instanceData!.node.resource);
              let newAttributes = [...parsedResource.printData.attributes];
              let newPrints = [...parsedResource.print];
              files.map((file) => {
                newAttributes.push({ title: file.id });
                newPrints.push(file);
              });
              const updatedPrintData = {
                ...parsedResource.printData,
                attributes: newAttributes,
              }; */
                  setPrintModalCreate(false);
                }}
              />
            )}
            {printModal && (
              <PrintConfigModal
                refresh={(cur) => {
                  current.instanceData!.node.resource = JSON.stringify(cur);
                  setPrintModal(false);
                }}
                resource={JSON.parse(current.instanceData!.node.resource)}
                printType={printType}
                print={print}
                work={current}
                primaryForms={current.instanceData!.node.primaryForms}
                detailForms={current.instanceData!.node.detailForms}
                type={'work'}
              />
            )}
          </Timeline>
        </div>
      </>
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
              <div className={cls.examineContent}>
                <LoadTimeline current={current} />
              </div>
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
          <ProcessTree
            isEdit={false}
            isGroupWork={false}
            resource={loadResource(
              correctWorkNode(JSON.parse(current.instance?.data || '{}').node),
            )}
            onSelectedNode={(node) => setSelectNode(node)}
          />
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
