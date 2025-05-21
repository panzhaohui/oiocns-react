import { XCollection } from "@/utils/excel";
import { ITarget } from "../target/base/target";
import { Xbase, XDomain } from "@/ts/base/schema";
import { domainSettingCollName } from "@/ts/core/public/consts";
import { PlatformDomainBinding } from "@/ts/base/model";



export class DomainProvider {

  readonly target: ITarget;
  settingColl: XCollection<XDomain>;
  domainColl?: XCollection<PlatformDomainBinding & Xbase>;

  private oldDomain?: string;
  constructor(target: ITarget) { 
    this.target = target;
    this.settingColl = target.directory.resource.genColl<XDomain>(domainSettingCollName);
  }

  async loadDomainSetting(): Promise<XDomain> { 
    const settings = await this.settingColl.loadSpace({
      options: {
        match: {
          
        },
      },
    });

    let setting = settings.find(s => s.isEnabled);
    if (!setting) {
      setting = settings[0];
    }
    if (!setting) {
      setting = {
        belongId: this.target.belongId,
        shareId: this.target.id,
        name: `[${this.target.name}] 平台域名配置`,
        typeName: '域名配置',

        domain: '',
        theme: {
          name: '默认',
          icons: {},
          styleVars: {},
        },
        staticFiles: [],
        isEnabled: true,
      } as Partial<XDomain> as any;
    } else {
      this.oldDomain = setting.domain;
    }
    return setting!;
  }


  private async getExistDomainBinding(oldDomain?: string): Promise<(PlatformDomainBinding & Xbase) | undefined> {
    // TODO: 获取已存在的绑定
    return null!;
  }
  private async saveDomainBinding(binding: PlatformDomainBinding & Xbase): Promise<any> {
    // TODO: 保存域名绑定
    return null!;
  }

  async saveDomainSetting(setting: XDomain) {
    let exist: (PlatformDomainBinding & Xbase) | undefined = undefined!;
    if (this.oldDomain) {
      exist = await this.getExistDomainBinding(this.oldDomain);
    }

    if (exist) {
      if (exist.targetId != this.target.id) {
        throw new Error(`已在其他群 ${exist.targetId} 中绑定了域名 ${setting.domain}`);
      }
      exist.belongId = this.target.belongId;
      exist.domain = setting.domain;
    } else {
      exist = {
        domain: setting.domain,
        targetId: this.target.id,
        belongId: this.target.belongId,
      } as any;
    }

    await this.saveDomainBinding(exist!);

    await this.settingColl.replace(setting);
    this.oldDomain = setting.domain;
  }
}