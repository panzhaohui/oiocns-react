import { kernel, model, schema } from '@/ts/base';
import { ITarget, Target } from '../base/target';
import { PageAll } from '../../public/consts';
import { TargetType } from '../../public/enums';
import { ICompany } from '../team/company';
import { ITeam } from '../base/team';
import { targetOperates } from '../../public';
import { ISession } from '../../chat/session';
import { IFile } from '../../thing/fileinfo';
import { IStorage } from './storage';
import { IReception, Reception } from '../../work/assign/reception';
import { ReportReception } from '../../work/assign/reception/report';
import { RelationType } from '@/ts/base/enum';

/** 组织集群接口 */
export interface IGroup extends ITarget {
  /** 父级组织集群  */
  parent?: IGroup;
  /** 上级组织集群Id集合 */
  parentIds: string[];
  /** 子组织集群 */
  children: IGroup[];
  /** 激活的数据核 */
  activated: IStorage | undefined;
  /** 获取根节点组织集群 */
  getRootGroup(reload?: boolean): Promise<IGroup | undefined>;
  /** 加载上级组织集群Id */
  loadParentIds(reload?: boolean): Promise<string[]>;
  /** 加载子组织集群 */
  loadChildren(reload?: boolean, index?: number): Promise<IGroup[]>;
  /** 设立子组织集群 */
  createChildren(data: model.TargetModel): Promise<IGroup | undefined>;
  /** 加载接收任务 */
  loadPublicTasks(taskId: string): Promise<IReception[]>;
}

/** 组织集群实现 */
export class Group extends Target implements IGroup {
  constructor(
    _keys: string[],
    _metadata: schema.XTarget,
    _relations: string[],
    _company: ICompany,
    _parent?: IGroup,
  ) {
    super(_keys, _metadata, [..._relations, _metadata.id], _company, _company.user, [
      TargetType.Company,
    ]);
    this.space = _company;
    this.parent = _parent;
    this.keys = [..._keys, this.key];
    this.relations = [..._relations, _metadata.id];
  }
  space: ICompany;
  parent?: IGroup | undefined;
  children: IGroup[] = [];
  parentIds: string[] = [];
  keys: string[];
  relations: string[];
  accepts: string[] = ['单位', '智能体'];
  private _childrenLoaded: boolean = false;
  get filterTags(): string[] {
    return ['集群'];
  }
  findChat(id: string): ISession | undefined {
    return this.user.companys.find((i) => i.id === id)?.session;
  }
  get activated(): IStorage | undefined {
    return this.space.storages.find((i) => i.metadata.id === this.metadata.storeId);
  }
  get superior(): IFile {
    return this.parent ?? this.space;
  }
  get isMyTeam(): boolean {
    return (
      this.hasDataAuth() ||
      this.hasRelationAuth() ||
      this.space.hasDataAuth() ||
      this.space.hasRelationAuth()
    );
  }
  async getRootGroup(reload: boolean = false): Promise<IGroup | undefined> {
    if (this.parent) {
      return await this.parent.getRootGroup();
    } else if (reload) {
      const res = await kernel.queryJoinedTargetById({
        id: this.id,
        typeNames: [TargetType.Group],
        relationType: RelationType.MEMBER,
        page: {
          offset: 0,
          limit: 1,
          filter: '',
        },
      });
      if (res.success && res.data.result?.length == 1) {
        if (this.spaceId == res.data.result[0].belongId) {
          return undefined;
        }
        var target = this.space.groups.find((s) =>
          s.relations.includes(res.data.result[0].id),
        );
        if (target) {
          this.parent = target.targets.find(
            (a) => a.id == res.data.result[0].id,
          ) as IGroup;
          if (this.parent) {
            this.parent.children.push(this);
            return undefined;
          }
        }
        this.parent = new Group(
          this.keys,
          res.data.result[0],
          this.relations,
          this.space,
        );
        this.parent.children.push(this);
        return await this.parent.getRootGroup(true);
      }
    }
    return this;
  }
  async loadChildren(reload?: boolean | undefined, index: number = 0): Promise<IGroup[]> {
    if (!this._childrenLoaded || reload) {
      const res = await kernel.querySubTargetById({
        id: this.id,
        subTypeNames: [TargetType.Group],
        relationType: RelationType.MEMBER,
        page: PageAll,
      });
      if (res.success) {
        this.children = [];
        this._childrenLoaded = true;
        for (var group of res.data.result || []) {
          var child = new Group(this.keys, group, this.relations, this.space, this);
          child.deepLoad();
          this.children.push(child);
        }
      }
    }
    if (index < 2) {
      for (var g of this.children) {
        g.loadChildren(reload, index + 1);
      }
    }
    return this.children;
  }
  /** 加载上级组织集群Id */
  async _loadParentIds(id: string): Promise<string[]> {
    var ids: string[] = [];
    const res = await kernel.queryJoinedTargetById({
      id: id,
      typeNames: [TargetType.Group],
      relationType: RelationType.MEMBER,
      page: PageAll,
    });
    if (res.success && res.data && res.data.result && res.data.result.length == 1) {
      ids.push(res.data.result[0].id);
      ids.push(...(await this._loadParentIds(res.data.result[0].id)));
    }
    return ids;
  }
  /** 加载上级组织集群Id */
  async loadParentIds(reload?: boolean): Promise<string[]> {
    if (reload || this.parentIds.length == 0) {
      this.parentIds = await this._loadParentIds(this.id);
      this.parentIds.unshift(this.id);
    }
    return this.parentIds;
  }
  async createChildren(data: model.TargetModel): Promise<IGroup | undefined> {
    data.typeName = TargetType.Group;
    const metadata = await this.create(data);
    if (metadata) {
      const group = new Group(this.keys, metadata, this.relations, this.space, this);
      if (await this.pullSubTarget(group)) {
        this.children.push(group);
        return group;
      }
    }
  }
  async createTarget(data: model.TargetModel): Promise<ITeam | undefined> {
    return this.createChildren(data);
  }
  async exit(): Promise<boolean> {
    if (this.metadata.belongId !== this.space.id) {
      if (await this.removeMembers([this.space.metadata])) {
        if (this.parent) {
          this.parent.children = this.parent.children.filter((i) => i.key != this.key);
          this.parent.changCallback();
        } else {
          this.space.groups = this.space.groups.filter((i) => i.key != this.key);
          this.space.changCallback();
        }
        return true;
      }
    }
    return false;
  }
  override async delete(notity: boolean = false): Promise<boolean> {
    const success = await super.delete(notity);
    if (success) {
      if (this.parent) {
        this.parent.children = this.parent.children.filter((i) => i.key != this.key);
        this.parent.changCallback();
      } else {
        this.space.groups = this.space.groups.filter((i) => i.key != this.key);
        this.space.changCallback();
      }
    }
    return success;
  }
  get subTarget(): ITarget[] {
    return this.children;
  }
  get chats(): ISession[] {
    return this.targets.map((a) => a.session);
  }
  get targets(): ITarget[] {
    const targets: ITarget[] = [this];
    for (const item of this.children) {
      targets.push(...item.targets);
    }
    return targets;
  }
  content(): IFile[] {
    return this.children;
  }
  override async loadContent(reload?: boolean): Promise<boolean> {
    await super.loadContent(reload);
    await this.loadChildren(reload, 0);
    return true;
  }
  async deepLoad(reload: boolean = false): Promise<void> {
    await this.loadIdentitys(reload);
    await this.directory.loadDirectoryResource(reload);
  }
  override operates(): model.OperateModel[] {
    const operates = super.operates();
    if (this.hasRelationAuth()) {
      operates.unshift(targetOperates.NewGroup);
      operates.unshift(targetOperates.GenTree);
      operates.unshift(targetOperates.TransferBelong);
    }
    return operates;
  }
  override async _addSubTarget(target: schema.XTarget): Promise<string> {
    switch (target.typeName) {
      case TargetType.Group:
        if (this.children.every((i) => i.id != target.id)) {
          const group = new Group(this.keys, target, this.relations, this.space, this);
          await group.deepLoad();
          this.children.push(group);
          return `${this.name}创建了${target.name}.`;
        }
        break;
    }
    return '';
  }

  protected convert(result: schema.XReception[]) {
    const data: IReception[] = [];
    for (const item of result) {
      switch (item.content.type) {
        case '报表':
          data.push(new ReportReception(item, this));
          break;
        default:
          data.push(new Reception(item, this));
          break;
      }
    }
    return data;
  }
  async loadPublicTasks(taskId: string): Promise<IReception[]> {
    const taskResults = await this.resource.publicTaskReceptionColl.loadSpace({
      options: {
        match: {
          isDeleted: false,
          receiveUserId: this.userId,
          'content.treeNode.belongId': this.space.id,
          sessionId: this.id,
          taskId,
        },
      },
    });
    return this.convert(taskResults);
  }
}
