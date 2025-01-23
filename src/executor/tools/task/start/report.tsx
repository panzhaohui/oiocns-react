import FormValidateMessage from '@/components/Common/Validate/FormValidateMessage';
import FormItem from '@/components/DataStandard/WorkForm/Viewer/formItem';
import Confirm from '@/executor/open/reconfirm';
import WorkForm from '@/executor/tools/workForm';
import { model, schema } from '@/ts/base';
import { FieldModel, ReportTaskTreeNodeView } from '@/ts/base/model';
import { IWork, IWorkApply, IWorkTask } from '@/ts/core';
import { loadMembers } from '@/utils/work';
import { Input, Modal, Spin, message, InputNumber, Select } from 'antd';
import 'lodash';
import React, { ReactElement, useEffect, useRef, useState } from 'react';
import './default.less';
import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import { IWorkDarft } from '@/ts/core/work/draft';
import { mapErrorToValidateInfo } from '@/ts/scripting/js/util';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import type { MutableRefObject } from 'react';

// 卡片渲染
interface IProps {
  apply: IWorkApply;
  work: IWork | IWorkTask | IWorkDarft;
  finished?: (success: boolean, instanceId?: string) => void;
  onStagging?: (instanceId: string) => void;
  staggingId?: string;
  content?: string;
  children?: ReactElement;
  splitDetailFormId?: string;
  curTreeNode?: ReportTaskTreeNodeView;
}
type Members = {
  [key: string]: schema.XTarget[];
};

/** 办事发起-默认类型 */
const DefaultWayStart: React.FC<IProps> = ({
  apply,
  work,
  finished,
  content = '',
  splitDetailFormId,
  curTreeNode,
}) => {
  const gatewayData = useRef(new Map<string, string[]>());
  const [openGatewayModal, setOpenGatewayModal] = useState<boolean>();
  const [gatewayFields, setGatewayFields] = useState<FieldModel[]>([]);
  const info: { content: string } = { content };
  const [isModalOpen, setIsModalOpen] = useState(false); //二次确认框
  const [opensplit, setOpensplit] = useState(false);
  const [splitNum, setSplitNum] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [instanceData, setInstanceData] = useState<model.InstanceDataModel>();
  const service = useRef(
    new WorkFormService(apply.target, apply.instanceData, true, apply.reception),
  );
  const [members, setMembers] = useState<Members>();
  const membersRef: MutableRefObject<Map<string, schema.XTarget[]>> = useRef(new Map());
  const memberData: MutableRefObject<Map<string, string[]>> = useRef(new Map());
  // 是否为资产合并办事

  // 是否为主子表赋值规则
  // 是否字段赋值

  // 资产拆分提交校验

  const removePrintIframe = () => {
    const oldIframe = document.getElementById('printedIframe');
    if (oldIframe) {
      oldIframe.remove();
    }
  };
  const saveStatus = useRef<boolean>(false);
  useEffect(() => {
    saveStatus.current = false;

    const ret = service.current.init();
    if (ret instanceof Error) {
      if (Array.isArray(ret.cause)) {
        service.current.handlingResult(
          ret.cause.map((e) => mapErrorToValidateInfo(e, '初始化')),
        );
      } else {
        service.current.handlingResult([mapErrorToValidateInfo(ret, '初始化')]);
      }
    }
    return () => {
      removePrintIframe();
    };
  }, []);
  useEffect(() => {
    // 获取设置默认身份后的成员
    if (gatewayFields.length) {
      Promise.all(
        gatewayFields
          .filter((field) => field.defaultRoleIds)
          .map(async (field) => {
            return [field.id, await loadMembers(field.defaultRoleIds as string[])];
          }),
      ).then((res) => {
        membersRef.current = new Map(res);
        setMembers(Object.fromEntries(membersRef.current));
      });
    }
  }, [gatewayFields]);

  // 更新自由节点的成员
  const updateMembers = (field: model.FieldModel) => {
    const data = gatewayData.current.get(field.id);
    if (data?.length) {
      loadMembers(data).then((res) => {
        membersRef.current.set(field.id, res);
        setMembers(Object.fromEntries(membersRef.current));
      });
      return;
    }
    membersRef.current.clear();
    setMembers(Object.fromEntries(membersRef.current));
  };
  return (
    <div className="workstart-default">
      <div className="workstart-content">
        <div className="workstart-content-left">
          <FormValidateMessage service={service.current} />
        </div>
        <div className="workstart-content-right">
          {loading && (
            <div className="loading-spin">
              <Spin spinning></Spin>
            </div>
          )}
          <WorkForm
            allowEdit
            belong={apply.target.space}
            data={apply.instanceData}
            nodeId={apply.instanceData.node.id}
            service={service.current}
            splitDetailFormId={splitDetailFormId}
            instanceData={instanceData}
          />
        </div>
      </div>
      <div className="workstart--toolbar">
        <div className="examineContent">
          <div>备注信息：</div>
          <div className="examineInput">
            <Input
              placeholder="请填写备注信息"
              bordered={false}
              defaultValue={content}
              onChange={(e) => {
                info.content = e.target.value;
              }}
            />
          </div>
        </div>
      </div>
      <Modal
        width={400}
        title="请选择接收单位"
        open={openGatewayModal}
        onOk={() => {
          if (gatewayData.current.size === 0 && memberData.current.size === 0)
            return message.error('请选择接收单位');
          setOpenGatewayModal(false);
          setIsModalOpen(true);
        }}
        onCancel={() => setOpenGatewayModal(false)}>
        {gatewayFields.map((field) => {
          if (field.defaultRoleIds && !gatewayData.current.get(field.id)) {
            gatewayData.current.set(field.id, field.defaultRoleIds);
          }
          return (
            <FormItem
              rules={[]}
              key={field.id}
              data={{ [field.id]: gatewayData.current.get(field.id) }}
              numStr={'1'}
              field={field}
              belong={work.directory.target.space}
              onValuesChange={(fieldId, data) => {
                if (fieldId == '1') {
                  apply.metadata.groupId = data;
                }
                if (!data || data?.length !== gatewayData.current.get(fieldId)?.length) {
                  const _data = data ? (Array.isArray(data) ? data : [data]) : [];
                  gatewayData.current.set(fieldId, _data);
                  updateMembers(field);
                }
              }}
            />
          );
        })}
        &nbsp;
        {members ? (
          <>
            {gatewayFields.map((field) => (
              <Select
                mode="multiple"
                style={{ width: '100%' }}
                placeholder="选填：选择审核人员"
                key={field.id}
                onChange={(data) => {
                  memberData.current.set(field.id, data);
                }}
                allowClear={true}
                optionFilterProp="name"
                tagRender={(item) => {
                  return <EntityIcon showName entityId={item.value} />;
                }}>
                {members[field.id]?.map((i) => {
                  return (
                    <>
                      <Select.Option name={i.name} key={i.id} value={i.id}>
                        <EntityIcon showName entityId={i.id} />
                      </Select.Option>
                    </>
                  );
                })}
              </Select>
            ))}
          </>
        ) : (
          <></>
        )}
      </Modal>
      <Modal
        width={400}
        title="拆分重新计算"
        open={opensplit}
        onOk={async () => {
          await service.current.splitRecount(splitNum);
          setOpensplit(false);
          setSplitNum(0);
        }}
        onCancel={() => setOpenGatewayModal(false)}>
        <InputNumber
          style={{ width: '150px' }}
          type="number"
          min={1}
          precision={0} // 禁止小数输入
          placeholder="请输入剩余资产的拆分份数"
          required
          onChange={(e) => {
            setSplitNum(e || 1);
          }}
        />
      </Modal>
      {isModalOpen && !saveStatus.current && (
        <Confirm
          open={isModalOpen}
          onCancel={() => setIsModalOpen(false)}
          onOk={async () => {
            if (curTreeNode?.directionChildrenComplete === false) {
              message.warn('直属下级节点存在未完结节点！');
              return null;
            }
            if (saveStatus.current) {
              message.warn('请勿重复提交单据！');
              return null;
            }
            saveStatus.current = true;
            setIsModalOpen(false);
            try {
              setLoading(true);
              const data = memberData.current.size
                ? memberData.current
                : gatewayData.current;
              const instance = await apply.createApply(
                apply.target.spaceId,
                info.content,
                data,
              );
              if (instance) {
                message.success('提交成功');
                finished?.(true, instance.id);
              } else {
                message.warn('提交失败');
                saveStatus.current = false;
              }
            } finally {
              setLoading(false);
            }
          }}
        />
      )}
    </div>
  );
};

export default DefaultWayStart;
