import { WorkDocumentConfig } from '@/ts/base/model';
import { IWorkTask } from '@/ts/core';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import saveAs from 'file-saver';
import { Button, Dropdown, Space, message } from 'antd';
import { DocumentTemplate, IDocumentTemplate } from '@/ts/core/thing/standard/document';
import FullScreenModal from '@/components/Common/fullScreen';
import { DownOutlined } from '@ant-design/icons';

import cls from './index.module.less';
import { ViewerHost } from '@/executor/open/document/view/ViewerHost';
import ViewerManager from '@/executor/open/document/view/ViewerManager';
import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import _ from 'lodash';
import { $confirm } from '@/utils/react/antd';
import { PaperElement } from '@/ts/element/standard/document/model';
import { delay } from '@/ts/base/common/timer';

interface Props {
  current: IWorkTask;
  service: WorkFormService;
}

export function DocumentContent({ current, service }: Props) {
  const [docConfig, setDocConfig] = useState<WorkDocumentConfig>({
    propMapping: {},
    templates: [],
  });
  const [docs, setDocs] = useState<IDocumentTemplate[]>([]);
  const [currentDocument, setCurrentDocument] = useState<IDocumentTemplate | null>(null);
  const [loaded, setLoaded] = useState(false);

  const domRef = useRef<HTMLElement>(null);

  const manager = useMemo(() => {
    if (!currentDocument) {
      return null;
    }
    return new ViewerManager(currentDocument, service);
  }, [currentDocument]);

  async function loadDocuments() {
    try {
      if (!current.instanceData) {
        return;
      }

      // const work = (await current.findWorkById(
      //   current.taskdata.defineId,
      // )) as unknown as IWork;

      const config = current.instanceData.node.documentConfig;
      if (!config) {
        return;
      }

      setDocConfig(config);
      const docMetas = await current.belong.resource.documentColl.find(
        config.templates.map((t) => t.id),
      );
      console.warn(current.instanceData, current.belong, docMetas);
      const docs = docMetas.map((d) => new DocumentTemplate(d, current.belong.directory));

      setDocs(docs);
      setLoaded(true);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  }

  useEffect(() => {
    loadDocuments();
  }, [current.instanceData]);

  async function printDocument() {
    if (!manager) {
      return;
    }

    const content = await manager.getPrintHtml(domRef.current!);
    const papers = Object.values(manager.treeManager.allElements).filter(
      (p) => p.kind === 'paper',
    ) as PaperElement[];
    const pageInfo = papers.map((p) => `${p.props.paperSize}-${p.props.orientation}`);
    if (_.uniq(pageInfo).length > 1) {
      await $confirm({
        type: 'warning',
        content:
          '当前文档存在不同大小或方向的纸张，' +
          '由于浏览器限制直接打印可能会导致布局异常，确实要打印吗？',
      });
    }

    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.style.height = '100vh';
    iframe.style.width = '100vw';
    iframe.style.position = 'fixed';
    iframe.style.left = '0';
    iframe.style.top = '0';
    iframe.style.border = 'none';

    document.body.appendChild(iframe);
    const doc = iframe.contentWindow!.document;
    doc.open();
    doc.write(content);
    doc.close();

    await delay(1000);
    
    iframe.contentWindow!.print();
    document.body.removeChild(iframe);
  }

  async function exportPdf() {
    if (!manager) {
      return;
    }

    const content = await manager.getExportModel(domRef.current!);

    const res = await axios.request<Blob>({
      url: '/doc-api/render/pdf',
      method: 'post',
      responseType: 'blob',
      data: content,
    });
    const blob = res.data;

    const fileName = currentDocument!.name;
    saveAs(blob, fileName + '.pdf');
  }

  if (!current.instance) {
    return <></>;
  }

  return (
    <div className="flex flex-auto items-center print-content" style={{ gap: '16px' }}>
      {loaded && (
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
      {currentDocument && (
        <FullScreenModal
          open
          fullScreen
          destroyOnClose
          width={'80vw'}
          bodyHeight={'80vh'}
          title={currentDocument.name}
          footer={[]}
          onCancel={() => setCurrentDocument(null)}>
          <div className={cls['document-viewer']}>
            <Space>
              <Button type="primary" onClick={() => printDocument()}>
                打印
              </Button>
              <Button type="primary" onClick={() => exportPdf()}>
                导出PDF
              </Button>
            </Space>

            <div className={cls['content']}>
              <ViewerHost ctx={{ view: manager! }} ref={domRef} />
            </div>
          </div>
        </FullScreenModal>
      )}
    </div>
  );
}
