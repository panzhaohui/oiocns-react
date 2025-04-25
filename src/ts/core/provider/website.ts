import { command, model, schema } from '@/ts/base';
import { IFile, IPerson, ITarget, XCollection, XObject } from '..';
import { IBelong } from '../target/base/belong';
import { Xbase } from '@/ts/base/schema';
const WEBSITE_COLLNAME = '-public-home-template'; //-public-website
/** 网站方法提供者 */
export class WebSiteProvider {
  private userId: string;
  private cacheObj: XObject<Xbase>;
  private selectSpace: ITarget;
  public wensiteConfig: model.WensiteConfig;
  private cacheCommons: Map<string, IFile[]>;
  private publicTemplateColl: XCollection<schema.XWebsite & schema.Xbase>;
  loaded: boolean = false;
  private tabs: schema.XWebsite[] = [];
  constructor(_target: ITarget, _user: IPerson) {
    this.userId = _user.id;
    this.cacheObj = _target.cacheObj;
    this.cacheCommons = new Map();
    this.selectSpace = _target;
    this.publicTemplateColl = _target.resource.genColl(WEBSITE_COLLNAME);
  }
  get bannerKey() {
    return 'website';
  }

  async switchSpace(space: ITarget) {
    this.selectSpace = space;
    await this.loadShowPage();
    this.loadTabs();
  }

  async loadShowPage() {
    const result: boolean | undefined = await this.cacheObj.get<boolean>('showWebsite');
    console.log('loadShowPage', result);
  }

  async loadTabs(reload: boolean = false) {
    if (this.tabs.length > 0 && !reload) {
      return this.tabs;
    }
    this.loaded = false;
    const options = { match: { isDeleted: false } };
    this.tabs = await this.publicTemplateColl.loadSpace({ options });
    // this.tabs = await this.searchFiles(res as unknown as schema.XWebsite[]);

    console.log('loadTabs', this.tabs);
    this.loaded = true;
    return this.tabs;
  }

  async updateTabs(data: schema.XWebsite[]) {
    const res = await this.publicTemplateColl.replace(data as any);
    if (res && res.id) {
      await this.loadTabs(true);
    }
  }
  async removeTabs(data: schema.XWebsite) {
    const res = await this.publicTemplateColl.remove(data as any);
    if (res) {
      this.tabs = this.tabs.filter((item) => item.id !== data.id);
    }
  }

  async searchFiles(commons: schema.XWebsite[]) {
    let files: any[] = [];

    for (const common of commons) {
      const target = this.selectSpace.targets.find(
        (i) => i.id === common.targetId && i.spaceId === common.spaceId,
      );
      if (!target) continue;
      const file: IFile | undefined = await target.directory.searchComment(common);
      if (file && !file.groupTags.includes('已删除')) {
        files.push({ ...common, file });
      }
    }

    console.log('files', files);
    return files;
  }
}
