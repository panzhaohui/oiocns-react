import React, { useEffect, useState } from 'react';
import { model, schema } from '@/ts/base';
import orgCtrl from '@/ts/controller';
import { Card, Collapse, Timeline } from 'antd';
import WorkForm from '@/executor/tools/workForm';
import { InstanceDataModel } from '@/ts/base/model';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import { loadWorkStatus } from '@/utils/work';
import { Instance } from '@/ts/core/work/instance';
import useAsyncLoad from '@/hooks/useAsyncLoad';

const { Panel } = Collapse;

interface IProps {
  instances: schema.XWorkInstance[];
}
/**
 * 存储-物-归档日志
 */
const ThingArchive: React.FC<IProps> = ({ instances }) => {
  return (
    <Card bordered={false}>
      <Timeline reverse>
        {instances.map((a, index) => (
          <ArchiveItem key={`${a.id}_${index}`} instance={a} />
        ))}
      </Timeline>
    </Card>
  );
};

const ArchiveItem: React.FC<{ instance: schema.XWorkInstance }> = ({ instance }) => {
  const [task, setTask] = useState<model.AllTask[]>();
  const [data, setData] = useState<InstanceDataModel>();
  const belong =
    orgCtrl.user.companys.find((a) => a.id == instance.belongId) || orgCtrl.user;

  const [loaded, _ins] = useAsyncLoad(async () => {
    var ins = new Instance(instance, belong);
    var data = await ins.loadData();
    setData(data);
    setTask(
      (await ins.loadTasks()).map((a) => {
        return { ...a, data: data };
      }),
    );
    return ins;
  });
  function getSortedRecords(tasks: model.AllTask[]): any[] {
    let instanceList: any[] = [];
    tasks.forEach((tItem) => {
      if (!tItem.records) {
        return;
      }
      const instanceItems: any[] = tItem.records?.map((record: any) => {
        return {
          title: tItem.title,
          belongId: instance?.belongId,
          createTime: record.createTime,
          updateTime: record.updateTime,
          createUser: record.createUser,
          status: record.status,
          comment: record.comment,
        };
      });
      instanceList.push(...instanceItems);
    });
    // 使用createTime排序
    instanceList = instanceList.sort(
      (a, b) => new Date(b.createTime).getTime() - new Date(a.createTime).getTime(),
    );
    return instanceList;
  }

  const loadDeatil = (instance: schema.XWorkInstance) => {
    if (task == undefined) return <></>;
    return (
      <Timeline reverse>
        <Timeline.Item key={'begin'} color={'green'}>
          <Card>
            <div style={{ display: 'flex' }}>
              <div style={{ paddingRight: '24px' }}>起始</div>
              <div style={{ paddingRight: '24px' }}>{instance.createTime}</div>
              <div style={{ paddingRight: '24px' }}>
                发起人：
                <EntityIcon entityId={instance.createUser} showName />
              </div>
            </div>
            {data && data.node && (
              <WorkForm
                allowEdit={false}
                belong={belong}
                nodeId={data.node?.id}
                data={data}
              />
            )}
          </Card>
        </Timeline.Item>
        {loaded &&
          getSortedRecords(task)!.map((record) => {
            return (
              <div key={record.id}>
                <Timeline.Item key={record.id} color={'green'}>
                  <Card>
                    <div style={{ display: 'flex' }}>
                      <div style={{ paddingRight: '24px' }}>{record.node?.nodeType}</div>
                      <div style={{ paddingRight: '24px' }}>{record.createTime}</div>
                      <div style={{ paddingRight: '24px' }}>
                        <div style={{ paddingRight: '24px' }}>{record.title}</div>
                        审核人：
                        <EntityIcon entityId={record.createUser} showName />
                      </div>
                      <div
                        style={{
                          paddingRight: '24px',
                          color: `${record.status < 200 ? '' : 'red'}`,
                        }}>
                        审核结果：{loadWorkStatus(record.status).text}
                      </div>
                      <div>{record.comment && <div>审核意见：{record.comment}</div>}</div>
                    </div>
                    <Collapse ghost>
                      {data && (
                        <WorkForm
                          allowEdit={false}
                          belong={belong}
                          nodeId={record.nodeId}
                          data={data}
                        />
                      )}
                    </Collapse>
                  </Card>
                </Timeline.Item>
              </div>
            );
          })}
      </Timeline>
    );
  };
  return (
    <Timeline.Item key={instance.id}>
      <Collapse>
        <Panel
          key={instance.id}
          header={
            <div style={{ display: 'flex' }}>
              <span style={{ paddingRight: '24px' }}>{instance.title}</span>
              <span style={{ paddingRight: '24px' }}>
                {instance.updateTime.substring(0, instance.updateTime.length - 4)}
              </span>
              <span style={{ paddingRight: '24px' }}>
                归属用户：
                <EntityIcon entityId={instance.belongId} showName />
              </span>
              <span style={{ paddingRight: '24px' }}>
                申请用户：
                <EntityIcon entityId={instance.applyId} showName />
              </span>
              {instance.content && (
                <span style={{ paddingRight: '24px' }}>
                  {'内容：' + instance.content}
                </span>
              )}
              {instance.remark && (
                <span style={{ paddingRight: '24px' }}>{'备注：' + instance.remark}</span>
              )}
            </div>
          }>
          {loadDeatil(instance)}
        </Panel>
      </Collapse>
    </Timeline.Item>
  );
};
export default ThingArchive;
export { ArchiveItem };
