import { kernel, model, parseAvatar, schema } from '@/ts/base';
import { IBelong, Belong } from './base/belong';
import { ICohort, Cohort } from './outTeam/cohort';
import { departmentTypes, PageAll } from '../public/consts';
import { OperateType, TargetType } from '../public/enums';
import { Company, ICompany } from './team/company';
import { ITarget } from './base/target';
import { ITeam, Team } from './base/team';
import { IStorage, Storage } from './outTeam/storage';
import { personJoins, targetOperates } from '../public';
import { IFile } from '../thing/fileinfo';
import { ISession } from '../chat/session';
import { IActivity } from '../chat/activity';
import { IAgent, Agent } from './team/agent';
import { RelationType } from '@/ts/base/enum';

/** 人员类型接口 */
export interface IPerson extends IBelong {
  /** 加入/管理的智能体 */
  agents: IAgent[];
  /** 加入/管理的单位 */
  companys: ICompany[];
  /** 加入的部门 */
  departments: schema.XTarget[];
  /** 赋予人的身份(角色)实体 */
  givedIdentitys: schema.XIdProof[];
  /** 拷贝的文件 */
  copyFiles: Map<string, IFile>;
  /** 判断是否已加入 部门 */
  hasJoinedTeam(teamId: string): boolean;
  /** 根据ID查询共享信息 */
  findShareById(id: string): model.ShareIcon;
  /** 根据Id查询共享信息 */
  findEntityAsync(id: string): Promise<schema.XEntity | undefined>;
  /** 判断是否拥有某些用户的权限 */
  authenticate(orgIds: string[], authIds: string[]): boolean;
  /** 加载赋予人的身份(角色)实体 */
  loadGivedIdentitys(reload?: boolean): Promise<schema.XIdProof[]>;
  /** 赋予身份 */
  giveIdentity(identitys: schema.XIdentity[], teamId?: string): void;
  /** 移除赋予人的身份(角色) */
  removeGivedIdentity(identityIds: string[], teamId?: string): void;
  /** 创建单位 */
  createCompany(data: model.TargetModel): Promise<ICompany | undefined>;
  /** 搜索用户 */
  searchTargets(filter: string, typeNames: string[]): Promise<schema.XTarget[]>;
  /** 查询totp二维码 */
  QueryOtpPrivateQrCode(): Promise<string>;
  /** 查询totp二维码 */
  DeleteOtpPrivate(): Promise<boolean>;
  /** 筛选实体 */
  filterEntity(files: IFile[], tag: string): IFile[];
}
/** 人员类型实现 */
export class Person extends Belong implements IPerson {
  constructor(_metadata: schema.XTarget) {
    super(_metadata, []);
    this.copyFiles = new Map();
  }
  agents: IAgent[] = [];
  companys: ICompany[] = [];
  departments: schema.XTarget[] = [];
  givedIdentitys: schema.XIdProof[] = [];
  copyFiles: Map<string, IFile>;
  private _companyLoaded: boolean = false;
  private _cohortLoaded: boolean = false;
  private _givedIdentityLoaded: boolean = false;

  async loadGivedIdentitys(reload: boolean = false): Promise<schema.XIdProof[]> {
    if (!this._givedIdentityLoaded || reload) {
      const res = await kernel.queryGivedIdentitys();
      if (res.success) {
        this._givedIdentityLoaded = true;
        this.givedIdentitys = res.data?.result || [];
      }
    }
    return this.givedIdentitys;
  }

  giveIdentity(identitys: schema.XIdentity[], teamId: string = ''): void {
    for (const identity of identitys) {
      if (
        !this.givedIdentitys.some(
          (a) => a.identityId == identity.id && a.teamId == teamId,
        )
      ) {
        this.givedIdentitys.push({
          ...identity,
          identity: identity,
          teamId: teamId || '',
          identityId: identity.id,
          targetId: this.id,
          target: this.metadata,
        });
      }
    }
  }

  removeGivedIdentity(identityIds: string[], teamId?: string): void {
    let idProofs = this.givedIdentitys.filter((a) => identityIds.includes(a.identityId));
    if (teamId) {
      idProofs = idProofs.filter((a) => a.teamId == teamId);
    } else {
      idProofs = idProofs.filter((a) => (a.teamId?.length ?? 0) < 10);
    }
    this.givedIdentitys = this.givedIdentitys.filter((a) =>
      idProofs.every((i) => i.identityId !== a.identityId),
    );
  }
  async loadCompanys(reload?: boolean | undefined): Promise<ICompany[]> {
    if (!this._companyLoaded || reload) {
      const res = await kernel.queryJoinedTargetById({
        id: this.id,
        typeNames: [TargetType.Company],
        relationType: RelationType.MEMBER,
        page: PageAll,
      });
      if (res.success) {
        this._companyLoaded = true;
        this.companys = [];
        (res.data.result || []).forEach((i) => {
          this.companys.push(new Company(i, this));
        });
      }
    }
    return this.companys;
  }
  async loadTeams(reload?: boolean | undefined): Promise<ICohort[]> {
    if (!this._cohortLoaded || reload) {
      const res = await kernel.queryJoinedTargetById({
        id: this.id,
        typeNames: [
          TargetType.Cohort,
          TargetType.Agent,
          TargetType.Storage,
          ...departmentTypes,
        ],
        relationType: RelationType.MEMBER,
        page: PageAll,
      });
      if (res.success) {
        this._cohortLoaded = true;
        this.cohorts = [];
        this.storages = [];
        this.departments = [];
        (res.data.result || []).forEach((i) => {
          switch (i.typeName) {
            case TargetType.Agent:
              this.agents.push(new Agent(i, this));
              break;
            case TargetType.Cohort:
              this.cohorts.push(new Cohort(i, this, i.id));
              break;
            case TargetType.Storage:
              this.storages.push(new Storage(i, [], this));
              break;
            default:
              if (departmentTypes.includes(i.typeName as TargetType)) {
                this.departments.push(i);
              }
          }
        });
      }
    }
    return this.cohorts;
  }

  async createCompany(data: model.TargetModel): Promise<ICompany | undefined> {
    data.public = false;
    data.typeName = TargetType.Company;
    data.teamCode = data.teamCode || data.code;
    data.teamName = data.teamName || data.name;
    const res = await this.create(data, true);
    if (res && res.id) {
      const company = new Company(res, this);
      this.companys.push(company);
      await company.pullMembers([this.metadata]);
      await company.deepLoad();
      return company;
    }
  }

  async createStorage(data: model.TargetModel): Promise<IStorage | undefined> {
    data.typeName = TargetType.Storage;
    const metadata = await this.create(data);
    if (metadata) {
      const storage = new Storage(metadata, [], this);
      this.storages.push(storage);
      await storage.pullMembers([this.user.metadata]);
      await storage.deepLoad();
      return storage;
    }
  }

  async createAgent(data: model.TargetModel): Promise<IAgent | undefined> {
    data.typeName = TargetType.Agent;
    const metadata = await this.create(data, true);
    if (metadata) {
      const agent = new Agent(metadata, this);
      this.agents.push(agent);
      await agent.pullMembers([this.user.metadata]);
      await agent.deepLoad();
      await this.pullCustomer([metadata]);
      return agent;
    }
  }

  async createTarget(data: model.TargetModel): Promise<ITeam | undefined> {
    switch (data.typeName) {
      case TargetType.Agent:
        return this.createAgent(data);
      case TargetType.Cohort:
        return this.createCohort(data);
      case TargetType.Storage:
        return this.createStorage(data);
      default:
        return this.createCompany(data);
    }
  }

  authenticate(orgIds: string[], authIds: string[]): boolean {
    return (
      this.givedIdentitys
        .filter((i) => i.identity)
        .filter((i) => orgIds.includes(i.identity!.shareId))
        .filter((i) => authIds.includes(i.identity!.authId)).length > 0
    );
  }

  async applyJoin(members: schema.XTarget[]): Promise<boolean> {
    members = members.filter(
      (i) =>
        [
          TargetType.Person,
          TargetType.Cohort,
          TargetType.Storage,
          TargetType.Company,
          TargetType.Department,
        ].includes(i.typeName as TargetType) && i.id != this.id,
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

  async searchTargets(filter: string, typeNames: string[]): Promise<schema.XTarget[]> {
    const res = await kernel.searchTargets({
      name: filter,
      typeNames: typeNames,
      page: PageAll,
    });
    if (res.success) {
      return res.data.result || [];
    }
    return [];
  }

  async exit(): Promise<boolean> {
    return false;
  }

  override async delete(notity: boolean = false): Promise<boolean> {
    if (notity) {
      // TODO 退出
    } else {
      await this.sendTargetNotity(OperateType.Remove, this.metadata, this.id);
      const res = await kernel.deleteTarget({
        id: this.id,
      });
      return res.success;
    }
    return true;
  }

  get subTarget(): ITarget[] {
    return [];
  }

  get shareTarget(): ITarget[] {
    return [this, ...this.cohorts];
  }

  get parentTarget(): ITarget[] {
    return [...this.cohorts, ...this.companys];
  }

  get chats(): ISession[] {
    const chats: ISession[] = [this.session];
    const companyChatIds: string[] = [];
    this.companys.forEach((company) => {
      company.cohorts.forEach((item) => {
        companyChatIds.push(item.session.chatdata.fullId);
      });
    });
    for (const item of this.cohorts) {
      if (!companyChatIds.includes(item.session.chatdata.fullId)) {
        chats.push(...item.chats);
      }
    }
    chats.push(...this.memberChats);
    return chats;
  }

  get activitys(): IActivity[] {
    const activitys: IActivity[] = [this.session.activity];
    for (const item of this.cohorts) {
      activitys.push(item.session.activity);
    }
    for (const item of this.memberChats) {
      activitys.push(item.activity);
    }
    return activitys;
  }

  get targets(): ITarget[] {
    const targets: ITarget[] = [this, ...this.agents, ...this.storages];
    for (const item of this.cohorts) {
      targets.push(...item.targets);
    }
    return targets;
  }

  async deepLoad(reload: boolean = false): Promise<void> {
    await this.cacheObj.all();
    await Promise.all([
      this._loadCommons(),
      this.loadCompanys(reload),
      this.directory.loadDirectoryResource(reload),
      this.abstractSpace.loadSpaceResource(reload),
    ]);
    setTimeout(async () => {
      await Promise.all([
        this.loadTeams(reload),
        this.loadMembers(reload),
        this.loadSuperAuth(reload),
        this.loadIdentitys(reload),
        this.loadGivedIdentitys(reload),
      ]);
      await Promise.all(this.companys.map((company) => company.deepLoad(reload)));
      await Promise.all(this.cohorts.map((cohort) => cohort.deepLoad(reload)));
      await Promise.all(this.storages.map((storage) => storage.deepLoad(reload)));
      await Promise.all(this.agents.map((agent) => agent.deepLoad(reload)));
      await this.manager.loadSubscriptions();
      await this.superAuth?.deepLoad(reload);
      this.deepLoaded = true;
    }, 2000);
  }

  override operates(): model.OperateModel[] {
    const operates = super.operates().filter((i) => i.cmd != 'hardDelete');
    operates.unshift(
      ...personJoins.menus,
      targetOperates.JoinStorage,
      targetOperates.NewCompany,
      targetOperates.NewStorage,
      targetOperates.NewAgent,
    );
    return operates;
  }

  content(): IFile[] {
    return [...this.cohorts, ...this.agents, ...this.storages];
  }
  findShareById(id: string): model.ShareIcon {
    const metadata = this.findMetadata<schema.XEntity>(id);
    if (metadata === undefined) {
      this.findEntityAsync(id);
    }
    return {
      name: metadata?.name ?? '请稍后...',
      typeName: metadata?.typeName ?? '未知',
      avatar: parseAvatar(metadata?.icon),
    };
  }

  async QueryOtpPrivateQrCode(): Promise<string> {
    return (await kernel.QueryOtpPrivateKey()).data;
  }
  /** 查询totp二维码 */
  async DeleteOtpPrivate(): Promise<boolean> {
    return (await kernel.DeleteOtpPrivateKey()).success;
  }

  hasJoinedTeam(id: string): boolean {
    return [...this.companys, ...this.departments, ...this.cohorts].some(
      (i) => i.id === id,
    );
  }
  override async _removeJoinTarget(target: schema.XTarget): Promise<string> {
    var find = [...this.cohorts, ...this.companys, ...this.storages].find(
      (i) => i.id === target.id,
    );
    if (find) {
      await find.delete(true);
      return `您已被从${target.name}移除.`;
    }
    return '';
  }

  override async addJoinTarget(target: schema.XTarget): Promise<string> {
    switch (target.typeName) {
      case TargetType.Cohort:
        if (this.cohorts.every((i) => i.id != target.id)) {
          const cohort = new Cohort(target, this, target.id);
          await cohort.deepLoad();
          this.cohorts.push(cohort);
          return `您已成功加入到${target.name}.`;
        }
        break;
      case TargetType.Storage:
        if (this.storages.every((i) => i.id != target.id)) {
          const storage = new Storage(target, [], this);
          await storage.deepLoad();
          this.storages.push(storage);
          return `您已成功加入到${target.name}.`;
        }
        break;
      case TargetType.Company:
        if (this.companys.every((i) => i.id != target.id)) {
          const company = new Company(target, this);
          await company.deepLoad();
          this.companys.push(company);
          return `您已成功加入到${target.name}.`;
        }
        break;
    }
    return '';
  }

  filterEntity(files: IFile[], tag: string): IFile[] {
    if (files.length == 0) {
      return [];
    }
    switch (tag) {
      case '我创建的':
        return files.filter((f) => f.metadata.createUser == this.id);
      case '我加入的':
        return files.filter((f) => this.hasJoinedTeam(f.id));
      case '我管理的':
        return files.filter((f) => {
          if (f instanceof Team) {
            return f.hasSuperAuth();
          } else return false;
        });

      case '全部':
      default:
        return files;
    }
  }
}
