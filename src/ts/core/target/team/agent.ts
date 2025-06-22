import { kernel, schema } from '@/ts/base';
import { IBelong, Belong } from '../base/belong';
import { IPerson } from '../person';
import { ITarget, TargetType } from '@/utils/excel';
import { IActivity } from '../../chat/activity';
import { ISession } from '../../chat/session';
import { OperateModel } from '@/ts/base/model';
import { entityOperates, PageAll, targetOperates } from '../../public';
import { IFile } from '../../thing/fileinfo';
import { IStorage, Storage } from '../outTeam/storage';

/** 人员类型接口 */
export interface IAgent extends IBelong {}
/** 智能体类型实现 */
export class Agent extends Belong implements IAgent {
  constructor(_metadata: schema.XTarget, _user: IPerson) {
    super(_metadata, [_metadata.id], _user);
  }
  _storeageLoaded: boolean = false;
  get activitys(): IActivity[] {
    return [this.session.activity];
  }

  get chats(): ISession[] {
    return [this.session];
  }

  get targets(): ITarget[] {
    return [this];
  }

  get subTarget(): ITarget[] {
    return [];
  }

  get parentTarget(): ITarget[] {
    return [];
  }

  get shareTarget(): ITarget[] {
    return [this];
  }

  content(): IFile[] {
    return [...this.storages];
  }
  
  override operates(): OperateModel[] {
    const operates = [entityOperates.Remark, entityOperates.QrCode];
    if (this.hasSuperAuth()) {
      operates.unshift(targetOperates.JoinStorage, entityOperates.Update, entityOperates.HardDelete);
    }
    return operates;
  }

  async loadStorages(reload?: boolean | undefined): Promise<IStorage[]> {
    if (!this._storeageLoaded || reload) {
      const res = await kernel.queryJoinedTargetById({
        id: this.id,
        typeNames: [TargetType.Storage],
        page: PageAll,
      });
      if (res.success) {
        this._storeageLoaded = true;
        this.cohorts = [];
        this.storages = [];
        (res.data.result || []).forEach((i) => {
          switch (i.typeName) {
            case TargetType.Storage:
              this.storages.push(new Storage(i, [], this));
              break;
          }
        });
      }
    }
    return this.storages;
  }

  async deepLoad(reload?: boolean): Promise<void> {
    await this.loadStorages(reload);
    await this.loadMembers(reload);
  }

  async exit(): Promise<boolean> {
    if (await this.removeMembers([this.user.metadata])) {
      this.user.companys = this.user.companys.filter((i) => i.key != this.key);
      this.user.changCallback();
      return true;
    }
    return false;
  }

  async applyJoin(members: schema.XTarget[]): Promise<boolean> {
    members = members.filter(
      (i) => [TargetType.Storage].includes(i.typeName as TargetType) && i.id != this.id,
    );
    for (const member of members) {
      if (member.typeName === TargetType.Person) {
        await super.pullMembers([member]);
      }
      await kernel.applyJoinTeam({
        id: member.id,
        subId: this.id,
      });
    }
    return true;
  }

  override async delete(notity: boolean = false): Promise<boolean> {
    const success = await super.delete(notity);
    if (success) {
      this.user.agents = this.user.agents.filter((i) => i.key != this.key);
      this.user.changCallback();
    }
    return success;
  }
}
