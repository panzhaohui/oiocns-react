import { IBelong } from '@/ts/core';
import React, { useEffect, useRef, useState } from 'react';
import { Space } from 'antd';
import PrimaryForms from '@/executor/tools/workForm/primary';
import { getNodeByNodeId } from '@/utils/work';
import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import { model } from '@/ts/base/';
import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
import DetailForms from '@/components/Space/Form/DetailForms';

interface IWorkFormProps {
  belong: IBelong;
  nodeId: string;
  data: model.InstanceDataModel;
  service: WorkFormService;
  splitDetailFormId?: string;
  wareHousing: IWareHousing;
  dataChange?: (
    data: {
      id: string;
      field: Record<string, string>;
    }[],
  ) => void;
}

const WorkForm: React.FC<IWorkFormProps> = (props) => {
  const [node, setNode] = useState<model.WorkNodeModel>();
  const service = useRef(props.service);
  useEffect(() => {
    const node = getNodeByNodeId(props.nodeId, props.data.node);
    setNode(node);
  }, [props.data]);
  if (!node || !service.current) return <></>;
  if (
    props.splitDetailFormId != undefined &&
    node.detailForms.findIndex((i) => i.id == props.splitDetailFormId) === -1
  )
    return <></>;
  return (
    <div style={{ padding: 10 }}>
      <Space size={20} direction="vertical" style={{ width: '100%' }}>
        {node.primaryForms && node.primaryForms.length > 0 && (
          <PrimaryForms service={service.current} node={node} />
        )}
        <DetailForms
          service={service.current}
          node={node}
          splitDetailFormId={props.splitDetailFormId}
          wareHousing={props.wareHousing}
          dataChange={props.dataChange}
        />
      </Space>
    </div>
  );
};

export default WorkForm;
