import { WorkDocumentConfig } from '@/ts/base/model';
import { IWorkTask } from '@/ts/core';
import React, { useEffect, useState } from 'react';
import { Button, Dropdown, message } from 'antd';
import { DocumentTemplate, IDocumentTemplate } from '@/ts/core/thing/standard/document';
import { DownOutlined } from '@ant-design/icons';

import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import _ from 'lodash';
import { DocumentViewerModal } from '@/executor/open/document/DocumentViewerModal';

interface Props {
  current: IWorkTask;
  service: WorkFormService;
  isDraft?: boolean;
}

export function DocumentContent({ current, service, isDraft }: Props) {
  const [docConfig, setDocConfig] = useState<WorkDocumentConfig>({
    propMapping: {},
    nodeMapping: {},
    templates: [],
  });
  const [docs, setDocs] = useState<IDocumentTemplate[]>([]);
  const [currentDocument, setCurrentDocument] = useState<IDocumentTemplate | null>(null);
  const [loaded, setLoaded] = useState(false);


  async function loadDocuments() {
    try {
      let config;
      if(isDraft) {
        // 如果是草稿状态，特殊处理
        
      } else {
        if (!current.instanceData) {
          return;
        }
        config = current.instanceData.node.documentConfig;
        console.log(current, service);
      }
      // const work = (await current.findWorkById(
      //   current.taskdata.defineId,
      // )) as unknown as IWork;
      // let config = current.instanceData.node.documentConfig;
      console.log(current, service);
      const work = await current.loadWorkNew(
        current.taskdata?.defineId || (current.metadata as any).primaryId,
        current.taskdata?.defineShareId || current.taskdata?.shareId || current.metadata.shareId,
      );
      //强制读取办事中绑定的文档模板
      if (work) {
        const node = await work.loadNode();
        if (node) {
          config = node?.documentConfig;
        }
        console.log('办事节点',work, node);
      }
      if (!config) {
        return;
      }

      setDocConfig(config);
      let target;
      if(isDraft){
        target = current.directory.target;
      } else {
        target = current.user.targets.find((t) => t.id == current.taskdata.shareId);
      }
      
      if (!target) {
        console.warn(`找不到发起单位或者集群 ${current.taskdata.shareId}，无法加载文档模板`);
        return;
      }

      const docMetas = await target.resource.documentColl.find(
        config.templates.map((t) => t.id),
      );
      const docs = docMetas.map((d) => new DocumentTemplate(d, target.directory));

      setDocs(docs);
      setLoaded(true);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  }

  useEffect(() => {
    loadDocuments();
  }, [current.instanceData]);

  if (!current.instance && isDraft==false) {
    return <></>;
  }

  return (
    <div className="flex flex-auto items-center print-content" style={{ gap: '16px' }}>
      {loaded && docs.length > 0 && (
        <>
          <Dropdown
            trigger={['click']}
            menu={{
              items: docs.map((d) => {
                return {
                  key: d.id,
                  label: d.name,
                  value: d.id,
                  onClick: () => {
                    setCurrentDocument(d);
                  },
                };
              }),
            }}>
            <Button>
              打印文档 <DownOutlined />
            </Button>
          </Dropdown>
        </>
      )}
      {currentDocument && isDraft==false && (
        <DocumentViewerModal
          current={currentDocument}
          service={service}
          task={current}
          onCancel={() => setCurrentDocument(null)}
        />
      )}
      {currentDocument && isDraft && (
        <DocumentViewerModal
          current={currentDocument}
          service={service}
          onCancel={() => setCurrentDocument(null)}
        />
      )}
    </div>
  );
}
