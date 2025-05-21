import { XDomain } from '@/ts/base/schema';
import { Controller } from '.';
import { kernel } from '../base';
import { LoadOptions, PlatformDomainBinding, QueryOptions } from '../base/model';
import { domainSettingCollName } from '../core/public/consts';



// 在登录之前调用

export class DomainController extends Controller {
  readonly domain: string;

  constructor(domain: string) {
    super('domain');
    this.domain = domain;
  }

  domainBinding: PlatformDomainBinding | undefined;
  domainSetting: XDomain | undefined;

  private async getDomainBinding(domain: string): Promise<PlatformDomainBinding | undefined> {
    // TODO: 根据域名获得绑定关系
    // return null!;
    return {

    }
  }

  async init(): Promise<XDomain | undefined> {
    try {
      this.domainBinding = await this.getDomainBinding(this.domain);
    } catch (error) {
      
    }

    if (!this.domainBinding) {
      return;
    }

    debugger
    const ret2 = await kernel.collectionPublicLoad<XDomain[]>(
      this.domainBinding.targetId,
      this.domainBinding.belongId,
      [this.domainBinding.targetId],
      domainSettingCollName,
      {},
    );

    console.warn(ret2)

    const settings = ret2.data || [];
    let setting = settings.find(s => s.isEnabled);
    if (!setting) {
      setting = settings[0];
    }
    this.domainSetting = setting;

    return this.domainSetting;
  }
}


export default new DomainController(window.location.host);