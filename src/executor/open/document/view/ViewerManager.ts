import HostManagerBase from '@/components/PageElement/render/HostManager';
import { IDisposable } from '@/ts/base/common';
import { XDocumentTemplate } from '@/ts/base/schema';
import { IDocumentTemplate } from '@/ts/core/thing/standard/document';
import { DocumentDataset } from '@/ts/element/standard/document/data';
import { DocumentExportModel, PaperElement } from '@/ts/element/standard/document/model';
import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import css from '@/components/PageElement/elements/document/style';

export default class DocumentViewerManager
  extends HostManagerBase<'view', XDocumentTemplate>
  implements IDisposable
{
  readonly dataset: DocumentDataset;

  constructor(pageFile: IDocumentTemplate, service: WorkFormService) {
    super('view', pageFile);
    this.dataset = new DocumentDataset(this, service);
  }

  loadData() {
    try {
      this.dataset.loadData();
      console.warn(this.dataset.data);
      return this.dataset.data;
    } catch (error) {
      this.error(error instanceof Error ? error.message : String(error));
      return {};
    }
  }

  private addPaperStyle(doc: Document, paperElement: PaperElement) {
    const style = doc.createElement('style');
  
    paperElement.props.orientation ||= 'portrait';
    paperElement.props.paperSize ||= 'A4';

    const margin = (
      paperElement.props.margin || ['25.4mm', '19.1mm', '25.4mm', '19.1mm']
    ).join(' ');
    const fullCSS =
    `
@page { 
  margin: ${margin}; 
  size: ${paperElement.props.paperSize} ${paperElement.props.orientation};
}

` + css;
    style.innerHTML = fullCSS;
    doc.body.prepend(style);
  }

  async getPrintHtml(dom: HTMLElement) {
    const pages = dom.querySelectorAll<HTMLElement>('section.document-paper');

    const doc = new DOMParser().parseFromString(
      `
<html>
  <body>
  </body>
</html>`,
      'text/html',
    );
    let hasStyle = false;

    for (const page of pages) {
      const id = page.id;
      const paperElement = this.treeManager.allElements[id] as PaperElement;
      if (!paperElement) {
        console.warn(`找不到页面元素 ${id}`);
        continue;
      }


      //#region 添加内容

      const newPage = doc.importNode(page, true);
      // 清除所有页面大小和边距信息
      newPage.style.cssText = '';
      doc.body.appendChild(newPage);

      //#endregion

      //#region 添加样式和页面尺寸
      if (!hasStyle) {
        this.addPaperStyle(doc, paperElement);
        hasStyle = true;
      }
      //#endregion

    }

    return doc.documentElement.outerHTML;
  }

  async getExportModel(dom: HTMLElement) {
    const ret: DocumentExportModel = {
      pages: [],
      setting: {},
    };

    const pages = dom.querySelectorAll<HTMLElement>('section.document-paper');

    for (const page of pages) {
      const id = page.id;
      const paperElement = this.treeManager.allElements[id] as PaperElement;
      if (!paperElement) {
        console.warn(`找不到页面元素 ${id}`);
        continue;
      }

      const doc = new DOMParser().parseFromString(
        `
<html>
  <body>
  </body>
</html>`,
        'text/html',
      );

      //#region 添加内容

      const newPage = doc.importNode(page, true);
      // 清除所有页面大小和边距信息
      newPage.style.cssText = '';
      doc.body.appendChild(newPage);

      //#endregion

      this.addPaperStyle(doc, paperElement);

      const html = doc.documentElement.outerHTML;
      ret.pages.push({
        id,
        html,
        setting: paperElement.props,
      });
    }

    return ret;
  }

  dispose() {
    console.info('ViewerManager disposed');
  }
}
