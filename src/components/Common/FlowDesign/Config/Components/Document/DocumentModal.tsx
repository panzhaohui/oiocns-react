import { DocumentPropertyMapping } from '@/ts/base/model';
import { XDocumentTemplate, XEntity } from '@/ts/base/schema';
import { IFileInfo, IForm, IWork } from '@/ts/core';
import { Button, Modal, Table, message } from 'antd';
import _ from 'lodash';
import React, { useEffect, useMemo, useState } from 'react';
import { getAllProps } from '@/ts/element/standard/document/util';

export function isForm(entity: IFileInfo<XEntity>): entity is IForm {
  return entity.typeName == '表单' || entity.typeName == '报表';
}

interface DocumentPropertyMappingView extends DocumentPropertyMapping {
  propCode: string;
  propName: string;
  formName: string;
}

interface IProps {
  current: XDocumentTemplate;
  mapping: DocumentPropertyMapping[];
  formHost: IWork | IForm;
  onOk: (mapping: DocumentPropertyMapping[]) => void;
  onCancel: () => void;
}

const DocumentModal: React.FC<IProps> = (props) => {
  const [loading, setLoading] = useState(true);
  const [mapping, setMapping] = useState<DocumentPropertyMappingView[]>([]);

  const forms = useMemo(() => {
    if (isForm(props.formHost)) {
      return {
        [props.formHost.id]: props.formHost
      };
    }
    return props.formHost.forms.reduce<Dictionary<IForm>>((a, v) => {
      a[v.id] = v;
      return a;
    }, {});
  }, [props.formHost]);

  useEffect(() => {
    loadDocumentContent();
  }, []);

  async function loadDocumentContent() {
    const [temp] = await props.formHost.directory.resource.documentColl.find([
      props.current.id,
    ]);
    if (!temp) {
      return;
    }
    const propertyList = getAllProps([temp.rootElement]);
    let mappingView: DocumentPropertyMappingView[] = [];
    let allMappings = [...props.mapping];
    for (const p of propertyList) {
      let m = allMappings.find((m) => m.propId == p.id) as DocumentPropertyMappingView;
      if (!m) {
        m = {
          propId: p.id,
          propCode: '',
          propName: p.name,
          formId: '',
          formName: '',
        };
      } else {
        const form = forms[m.formId];
        if (form) {
          m.formName = form.name;
          const attr = form.attributes.find((p) => p.propId == m.propId);
          if (attr) {
            m.propName = attr.name;
            m.propCode = attr.property!.code;
          } else {
            m.propName = m.propId;
            m.propCode = '';
          }
        } else {
          m.formName = '已移除的表单' + m.formId;
        }
      }
      mappingView.push(m);
    }

    setMapping(mappingView);
    setLoading(false);
  }

  function bindProps() {
    const mappings = [...mapping];
    const primaryForms = isForm(props.formHost) ? [props.formHost] : props.formHost.primaryForms;
    for (const form of primaryForms) {
      for (const attr of form.attributes) {
        for (const m of mappings) {
          if (m.propId == attr.propId) {
            m.formId = form.id;
            m.formName = form.name;
            m.propCode = attr.property!.code;
            mappings.splice(mappings.indexOf(m), 1);
            break;
          }
        }
      }
    }
    setMapping([...mapping]);
    message.success('匹配完成');
  }

  function handleFinish() {
    if (mapping.some((m) => !m.formId)) {
      message.warn('存在属性没有绑定表单');
      return;
    }
    props.onOk(
      mapping.map(
        (m) => _.omit(m, ['propName', 'formName', 'propCode']) as DocumentPropertyMapping,
      ),
    );
  }

  if (loading) {
    return <></>;
  }

  return (
    <Modal
      destroyOnClose
      title="属性映射"
      width={640}
      open={true}
      bodyStyle={{ border: 'none', padding: 0, marginLeft: '32px', marginRight: '32px' }}
      onOk={() => handleFinish()}
      onCancel={props.onCancel}>
      <Button type="primary" style={{ marginBottom: '8px' }} onClick={bindProps}>
        自动匹配
      </Button>

      <Table dataSource={mapping} rowKey="propId">
        <Table.Column dataIndex="propName" title="属性名称" />
        <Table.Column
          dataIndex="propCode"
          title="属性编号"
          render={(_, record: DocumentPropertyMappingView) => {
            return record.propCode;
          }}
        />
        <Table.Column
          dataIndex="formName"
          title="绑定表单"
          render={(_, record: DocumentPropertyMappingView) => {
            if (record.formId) {
              return record.formName;
            }
            return <Button type="link">选择表单</Button>;
          }}
        />
      </Table>
    </Modal>
  );
};
export default DocumentModal;
