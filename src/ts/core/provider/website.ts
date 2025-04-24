import { command, model, schema } from '@/ts/base';
import { IFile, IPerson, XCollection, XObject } from '..';
import { IBelong } from '../target/base/belong';
import { Xbase } from '@/ts/base/schema';
const WEBSITE_COLLNAME = '-public-home-template'; //-public-website
/** 网站方法提供者 */
export class WebSiteProvider {
  private userId: string;
  private cacheObj: XObject<Xbase>;
  private selectSpace: IBelong;
  public wensiteConfig: model.WensiteConfig;
  private cacheCommons: Map<string, IFile[]>;
  private publicTemplateColl: XCollection<schema.Xbase>;
  loaded: boolean = false;
  constructor(_target: IBelong, _user: IPerson) {
    this.userId = _user.id;
    this.cacheObj = _target.cacheObj;
    this.wensiteConfig = { bannerKey: 'website', tabs: [] };
    this.cacheCommons = new Map();
    this.selectSpace = _target;
    this.publicTemplateColl = _target.resource.genColl(WEBSITE_COLLNAME);
  }

  async switchSpace(space: IBelong) {
    this.selectSpace = space;
  }

  async loadShowPage() {
    const result: boolean | undefined = await this.cacheObj.get<boolean>('showWebsite');
    console.log('loadShowPage', result);
  }

  async loadTabs() {
    this.loaded = false;
    const options = { match: { isDeleted: false } };
    const res = await this.publicTemplateColl.loadSpace({ options });
    this.wensiteConfig.tabs = await this.searchFiles(res as unknown as schema.XWebsite[]);
    this.loaded = true;
  }

  async searchFiles(commons: schema.XWebsite[]) {
    let files: any[] = [];

    for (const common of commons) {
      const target2 = this.selectSpace.targets.find(
        (i) => i.id === common.targetId && i.spaceId === common.spaceId,
      );
      if (!target2) continue;
      const file: IFile | undefined = await target2.directory.searchComment(common);
      if (file && !file.groupTags.includes('已删除')) {
        files.push({ ...common, file });
      }
    }

    console.log('files', files);
    return [];
  }
}
