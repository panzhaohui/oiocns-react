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
import { CustomerDirectory } from './customer';
import { RelationType } from '@/ts/base/enum';
import { otherOperates } from '../../public/operates';

/** 智能体类型接口 */
export interface IAgent extends IBelong {
  /** 客户总数 */
  customerCount: number;
  /** 客户 */
  customers: schema.XTarget[];
  /** 客户目录 */
  customerDirectory: CustomerDirectory;
  // 加载智能体客户
  loadCustomer(reload?: boolean, filter?: string): Promise<schema.XTarget[]>;
  // 移除客户
  removeCustomers(customers: schema.XTarget[]): Promise<boolean>;
}
/** 智能体类型实现 */
export class Agent extends Belong implements IAgent {
  constructor(_metadata: schema.XTarget, _user: IPerson) {
    super(_metadata, [_metadata.id], _user);
    this.customerDirectory = new CustomerDirectory(this);
  }
  accepts: string[] = ['人员'];
  customerCount: number = 0;
  customerFilter: string = '';
  customers: schema.XTarget[] = [];
  customerDirectory: CustomerDirectory;
  _customerTypes: TargetType[] = [TargetType.Person, TargetType.Company];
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
      operates.unshift(
        targetOperates.JoinStorage,
        entityOperates.Update,
        entityOperates.HardDelete,
      );
    }
    if (this.metadata.createUser == this.user.id) {
      operates.unshift(otherOperates.GetAuthKey);
    }
    return operates;
  }

  async loadCustomer(reload?: boolean, filter?: string): Promise<schema.XTarget[]> {
    if (reload || (filter ?? '') != this.customerFilter) {
      this.customers = [];
      this.customerFilter = filter ?? '';
    }
    const part = await kernel.queryJoinedTargetById({
      id: this.id,
      typeNames: this._customerTypes,
      relationType: RelationType.CUSTOMER,
      page: {
        offset: this.customers.length,
        limit: 30,
        filter: this.customerFilter,
      },
    });
    if (part.success) {
      this.customers = this.customers.concat(part.data.result || []);
      this.customerCount = part.data.total || 0;
    }
    return this.customers;
  }

  async loadStorages(reload?: boolean | undefined): Promise<IStorage[]> {
    if (!this._storeageLoaded || reload) {
      const res = await kernel.queryJoinedTargetById({
        id: this.id,
        typeNames: [TargetType.Storage],
        relationType: RelationType.MEMBER,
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
    await Promise.all([this.loadSuperAuth(reload), this.loadIdentitys(reload)]);
  }

  async removeCustomers(customers: schema.XTarget[]): Promise<boolean> {
    customers = customers
      .filter((i) => this._customerTypes.includes(i.typeName as TargetType))
      .filter((i) => this.customers.some((a) => a.id == i.id));
    for (const customer of customers) {
      if (this._customerTypes.includes(customer.typeName as TargetType)) {
        const res = await kernel.removeOrExitOfTeam({
          id: customer.id,
          subId: this.id,
          relationType: RelationType.CUSTOMER,
        });
        if (!res.success) return false;
        this.customers = this.customers.filter((i) => i.id != customer.id);
      }
    }
    return true;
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
        relationType: RelationType.MEMBER,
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

  override async addJoinTarget(target: schema.XTarget): Promise<string> {
    switch (target.typeName) {
      case TargetType.Storage:
        if (this.storages.every((i) => i.id != target.id)) {
          const storage = new Storage(target, [], this);
          await storage.deepLoad();
          this.storages.push(storage);
          return `${this.name}已成功加入到${target.name}.`;
        }
        break;
    }
    return '';
  }
}
