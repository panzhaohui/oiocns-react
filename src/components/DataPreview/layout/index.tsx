import { List, Popover, Tag, Drawer } from 'antd';
import React, { useEffect, useState } from 'react';
import {
  shareOpenLink,
} from '@/utils/tools';
import css from './index.module.less';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import { IDEntity, ISession } from '@/ts/core';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import { AssignTask } from '@/ts/core/work/assign';
import { statusMap as statusMapNew } from '@/ts/core/work/assign/assignTask/status';
import SelectFilesItem from '@/components/DataStandard/WorkForm/Viewer/customItem/fileItem';
// import { FileItemShare } from '@/ts/base/model';
import { QuestionCircleFilled } from '@ant-design/icons';
import OfficeView from '@/components/DataPreview/office/index';
import ImageView from '../image';
interface IProps {
  height?: string;
  entity: IDEntity | ISession;
  actions?: {
    key: string;
    label: string;
  }[];
  selectKey?: string;
  number?: number;
  children?: React.ReactNode; // 子组件
  onActionChanged?: (key: React.Key) => void;
  HelpDoc: string[]
}
type ActionItemType = {
  label: string;
  key: React.Key;
};

const PreviewLayout: React.FC<IProps> = (props) => {
  let arr: any[] = []
  if (props.HelpDoc && props.HelpDoc.length) {
    props.HelpDoc.forEach(item => {
      arr.push(JSON.parse(item))
    })
  }
  const content = (
    <div>
      <SelectFilesItem
        value={JSON.stringify(arr)}
        height={30}
        readOnly={true}></SelectFilesItem>
    </div>
  );
  const [open, setOpen] = useState(false);
  const showDrawer = () => {
    setOpen(true);
  };
  const onClose = () => {
    setOpen(false);
  };
  const [actions, setActions] = useState<ActionItemType[]>([]);
  const nameNumber = props.number ?? 0;
  const extraName = ['办事', '集群模板'].includes(props.entity.typeName)
    ? `v${props.entity.metadata.version}`
    : '';
  useEffect(() => {
    if (props.entity.typeName == '订单') return;
    const id = props.entity?.subscribe((_, cmd, typeName, actions: ActionItemType[]) => {
      if (cmd === 'action' && typeName === '任务' && actions?.length > 0) {
        setActions(actions);
      }
    });
    return () => props.entity?.unsubscribe(id);
  }, []);

  const renderDesc = () => {
    if (props.entity.typeName === '任务') {
      const entity: AssignTask = props.entity as AssignTask;
      const [reportType, _, dataType, received] = props.entity.groupTags;
      return (
        <div>
          <Tag color={statusMapNew[entity.taskStatus].color}>
            {statusMapNew[entity.taskStatus].label}
          </Tag>
          {entity.assignGroup && (
            <Tag color="processing">{entity.assignGroup?.space.name}</Tag>
          )}
          {entity.assignContent && (
            <Tag color="warning">{entity.assignContent?.type}</Tag>
          )}
          <Tag color="processing">{dataType}</Tag>
          <Tag color="success">{reportType}</Tag>
          <Tag color="processing">{received}</Tag>
          <span>{entity.period}</span>
        </div>
      );
    } else {
      return props.entity.groupTags
        .filter((i) => i?.length > 0)
        .map((label) => {
          return (
            <Tag key={label} color="processing">
              {label}
            </Tag>
          );
        });
    }
  };
  return (
    <>
      <div style={{ height: props.height || '100%' }} className={css.groupDetail}>
        <List.Item
          className={css.header}
          actions={(actions.length ? actions : props.actions)?.map((action) => {
            const selected = action.key === props.selectKey;
            return (
              <a
                key={action.key}
                title={action.label}
                onClick={() => {
                  if (props.onActionChanged) {
                    props.onActionChanged(action.key);
                  }
                }}>
                <OrgIcons
                  type={`/topbar/${action.key}`}
                  selected={selected}
                  size={26}
                  css={{ backgroundColor: selected ? '#F2F3FF' : '' }}
                />
              </a>
            );
          })}>
          <List.Item.Meta
            title={
              <>
                <span style={{ marginRight: 10 }}>
                  {props.entity.name} {extraName}
                </span>
                {nameNumber > 0 && <span className={css.number}>({nameNumber})</span>}
              </>
            }
            avatar={<EntityIcon entity={props.entity.metadata} size={42} />}
            description={renderDesc()}
          />
          <div style={{ marginRight: '-24px' }}>
            {(props.HelpDoc && props.HelpDoc.length >= 2 &&
              <Popover
                content={content}
                title="文件预览"
              >
                <QuestionCircleFilled style={{ color: '#000000', fontSize: '26px' }} />
              </Popover>
            )}
          </div>
          <div style={{ marginRight: '-24px' }}>
            {(props.HelpDoc && props.HelpDoc.length == 1 &&
              <QuestionCircleFilled onMouseEnter={showDrawer} style={{ color: '#000000', fontSize: '26px' }} />
            )}
            {(props.HelpDoc && JSON.parse(props.HelpDoc[0]).length == 1 &&
              <Drawer
                title="文件预览"
                onClose={onClose}
                open={open}
                width={1000}
              >
                <span
                  style={{ color: '#4984E4', cursor: 'pointer' }}
                  onClick={() => {
                    window.open(shareOpenLink(JSON.parse(props.HelpDoc[0]).shareLink, true));
                  }}>
                  点击下载
                </span>
                {(props.HelpDoc && JSON.parse(props.HelpDoc[0]).contentType != 'image/png' &&
                  <OfficeView share={JSON.parse(props.HelpDoc[0])} ></OfficeView>
                )}
                {(props.HelpDoc && JSON.parse(props.HelpDoc[0]).contentType == 'image/png' &&
                  <ImageView share={JSON.parse(props.HelpDoc[0])} ></ImageView>
                )}

              </Drawer>
            )}
          </div>
        </List.Item >
        <div
          style={{
            height: '100%',
            overflowY: 'scroll',
          }}
          className={css.groupDetailContent}>
          {props.children && props.children}
        </div>
      </div >
    </>
  );
};

export default PreviewLayout;
