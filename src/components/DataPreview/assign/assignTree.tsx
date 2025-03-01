import React, { useEffect, useMemo, useState } from 'react';
import cls from './index.module.less';
import { XAssignTask } from '@/ts/base/schema';
import { TaskContentType } from '@/ts/base/model';
import {
  getColorName,
  statusMap,
  taskAllStatus,
  taskStatus,
  TaskTreeSummary,
} from '@/ts/core/work/assign/assignTask/status';
import ReportTree from '@/executor/design/reportTreeModal/ReportTree';
import { Resizable } from 'devextreme-react';
import { Form, Input, message, Select } from 'antd';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import SchemaForm from '@/components/SchemaForm';
import { model } from '@/ts/base';
import { ProFormColumnsType } from '@ant-design/pro-components';
import { IAssignTaskTree } from '@/ts/core/work/assignTree';
import { IAssignTask } from '@/ts/core/work/assign';
import { EntityInput as _EntityInput } from '@/components/Common/EntityInput';
import { IFile, IWork } from '@/ts/core';
import orgCtrl from '@/ts/controller';
import { AssignStatusType, AssignType, NodeType } from '@/ts/base/enum';
import { DatePicker } from '@/components/Common/StringDatePickers/DatePicker';
import { deepClone } from '@/ts/base/common';

const EntityInput: any = _EntityInput;

interface SummaryReceptionStatusInfo {
  status: taskAllStatus;
  label: string;
  color: string;
}

export function AssignTree(props: {
  assignTask: IAssignTask;
  assignTree: IAssignTaskTree | undefined;
  tree: XAssignTask[];
  onNodeSelect: (node: XAssignTask) => void;
  summary?: TaskTreeSummary;
  width?: number;
  readOnly?: boolean;
}) {
  const [leftWidth, setLeftWidth] = useState(props.width ?? 430);
  const [nodeId, setNodeId] = useState('');
  const [searchText, setSearchText] = useState('');
  const [currentTag, setCurrentTag] = useState('total');
  const [open, setOpen] = useState(false);
  const [directory, setDirectory] = useState(props.assignTask.directory);
  const [value, setValue] = useState<model.ReportContent>(
    props.assignTask.distContent! as model.ReportContent,
  );
  const [assignFields, setAssignFields] = useState<any>();

  const [newForm] = Form.useForm();
  const companys = orgCtrl.user.companys;
  const company = useMemo(
    () => companys.find((item) => item.belongId === props.assignTask.belongId),
    [companys, props.assignTask.belongId],
  );
  const groupsProps = useMemo(
    () => company?.targets.filter((group) => group.typeName === '组织群'),
    [company],
  );

  useEffect(() => {
    const { assignTask } = props;
    const { distContent, taskStatus, metadata } = assignTask;

    const isTaskValid =
      distContent &&
      taskStatus !== AssignStatusType.EMPTY &&
      taskStatus !== AssignStatusType.RECEIVED &&
      taskStatus !== AssignStatusType.FINISHED;

    if (isTaskValid) {
      const assignType =
        metadata.assignType === AssignType.STEP && metadata.nodeType === NodeType.Summary
          ? AssignType.STEP
          : AssignType.ALL;

      setAssignFields({
        typeName: '任务',
        assignType,
        periodType: metadata.periodType,
        period: metadata.period,
        assignContent: deepClone(distContent),
        distContent: deepClone(distContent),
        taskStatus: AssignStatusType.EMPTY,
        assignName: metadata.assignName,
      });
    }
  }, [props.assignTask]);

  function selectNode(e: XAssignTask) {
    setNodeId(e.id);
    props.onNodeSelect(e);
  }

  function renderNode(node: XAssignTask) {
    const taskStatus = (node.taskStatus ?? 'empty') as taskStatus;
    let color = getColorName(statusMap[taskStatus]?.color);
    return (
      <>
        <span style={{ color }}>{node.name}</span>
      </>
    );
  }

  async function updateValue(v: model.ReportContent) {
    let vClone = Object.assign(value, v);
    setValue(vClone);
  }

  const workValidate = async (file: IFile[]): Promise<boolean> => {
    let work = file[0] as IWork;
    await work.loadNode();
    let flag = work.primaryForms.some((value) => {
      return value.typeName === '报表' || '表格';
    });
    if (!flag) {
      message.warning('办事主表中未存在报表类型数据');
    }
    return true;
  };

  const taskModal = () => {
    const columns: ProFormColumnsType<model.ReportContent>[] = [
      {
        title: '任务详情',
        dataIndex: 'content',
        colProps: { span: 24 },
        renderFormItem: () => {
          if (!props.assignTask || !props.assignTask.distContent) {
            return <></>;
          }

          switch (props.assignTask.distContent?.type) {
            case TaskContentType.Report:
              return (
                <div className="report-content-form" style={{ padding: '16px' }}>
                  <Form
                    initialValues={value}
                    form={newForm}
                    layout="vertical"
                    onValuesChange={(_, v) => {
                      updateValue(v);
                    }}>
                    <Form.Item name="applicationId" label="应用" required={true}>
                      <EntityInput
                        readonly={false}
                        typeName="应用"
                        directory={props.assignTask.assignGroup?.directory}
                        rootKey={'disk'}
                        onValueChange={(file: any) => {
                          if (file) {
                            setDirectory(file);
                          }
                        }}
                      />
                    </Form.Item>
                    <Form.Item name="workId" label="办事" required={true}>
                      <EntityInput
                        readonly={false}
                        typeName="办事"
                        directory={directory}
                        validate={workValidate}
                      />
                    </Form.Item>
                    <Form.Item name="sessionId" label="集群" required={true}>
                      <Select placeholder="请选择集群">
                        {groupsProps?.map((option: any, index: number) => (
                          <Select.Option key={index} value={option.id}>
                            {option.name}
                          </Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                    <Form.Item name="startDate" label="填报开始时间">
                      <DatePicker picker="date" format="YYYY-MM-DD 00:00:00" />
                    </Form.Item>
                    <Form.Item name="endDate" label="填报结束时间">
                      <DatePicker picker="date" format="YYYY-MM-DD 23:59:59" />
                    </Form.Item>
                  </Form>
                </div>
              );
            default:
              return <></>;
          }
        },
      },
    ];
    return (
      <SchemaForm<model.ReportContent>
        open={open}
        title={'任务分发'}
        width={640}
        columns={columns}
        initialValues={{}}
        rowProps={{
          gutter: [24, 0],
        }}
        layoutType="ModalForm"
        onOpenChange={(open: boolean) => {
          if (!open) {
            setOpen(open);
          }
        }}
        onFinish={async () => {
          let values = Object.assign({}, {}, value);
          values.typeName = '任务模板';
          await props.assignTask.distAssignTask(values);
          setOpen(false);
        }}
      />
    );
  };

  const renderTag = (info: SummaryReceptionStatusInfo, child = false) => {
    const sum = props.summary!;
    let tagValue = sum[info.status as taskStatus] || 0;

    const e = () => {
      return (
        <div
          key={info.status}
          className={[cls['tag'], child ? cls['is-small'] : ''].join(' ')}
          style={{
            color: info.status === currentTag ? '#FFFFFF' : getColorName(info.color),
            backgroundColor: info.status === currentTag ? '#154ad8' : '#F0F0F0',
          }}
          onClick={() => setCurrentTag(info.status)}>
          <div style={{ fontSize: '11px' }}>{info.label}</div> <strong>{tagValue}</strong>
        </div>
      );
    };

    // if (info.status == 'approving' && !child) {
    //   tagValue = sum.submitted + sum.changed;
    //   return (
    //     <div className={cls['tag-wrap']}>
    //       {e()}
    //       {renderTag(statusMap.submitted, true)}
    //       {renderTag(statusMap.changed, true)}
    //     </div>
    //   );
    // } else if (info.status == 'approved' && !child) {
    //   tagValue = sum.finished + sum.rejected;
    //   return (
    //     <div className={cls['tag-wrap']}>
    //       {e()}
    //       {renderTag(statusMap.finished, true)}
    //       {renderTag(statusMap.rejected, true)}
    //     </div>
    //   );
    // } else {
    return e();
    // }
  };

  return (
    <>
      <Resizable
        handles={'right'}
        width={leftWidth}
        maxWidth={640}
        minWidth={280}
        onResize={(e) => setLeftWidth(e.width)}>
        <div className={cls['tree-wrap']}>
          <div className={cls['search-box']}>
            <Input.Search
              placeholder="搜索节点"
              allowClear
              onSearch={(e) => setSearchText(e)}
            />
            {props.assignTask.metadata.nodeType === NodeType.Summary &&
              props.assignTask.metadata.taskStatus === 'received' &&
              (props.assignTask.metadata.assignType === 'step' ||
                props.assignTask.metadata.modelId) && (
                <div className="chat-leftBar-search_more" style={{ marginLeft: '5px' }}>
                  <OrgIcons
                    type="/operate/newWork"
                    size={22}
                    notAvatar
                    title="分发界面"
                    onClick={() => {
                      setOpen(true);
                    }}
                  />
                </div>
              )}
          </div>
          {props.assignTask.metadata.nodeType === NodeType.Summary && (
            <>
              <div
                className={cls['info'] + ' ' + cls['tree-tags']}
                style={{ marginBottom: '8px' }}>
                {renderTag({
                  status: 'total',
                  label: '全部',
                  color: '',
                })}
                {renderTag(statusMap.empty)}
                {renderTag(statusMap.received)}
                {renderTag(statusMap.submitted)}
                {renderTag(statusMap.finished)}
              </div>
            </>
          )}
          <div className={cls['tree-content']}>
            <ReportTree<any>
              nodes={props.tree}
              current={props.assignTree}
              type={'assign'}
              selectedKeys={nodeId ? [nodeId] : []}
              renderNode={renderNode}
              onSelect={(_, n) => {
                selectNode(n.node);
              }}
              checkable={
                props.assignTask.metadata.modelId != undefined ||
                props.assignTask.metadata.assignType == AssignType.STEP
              }
              currentTag={currentTag}
              searchText={searchText}
              externalField={assignFields}
            />
          </div>
        </div>
      </Resizable>
      {taskModal()}
    </>
  );
}
