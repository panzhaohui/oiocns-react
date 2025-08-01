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
import { GroupLoadType, RelationType } from '@/ts/base/enum';

/** 组织集群接口 */
export interface IGroup extends ITarget {
  /** 集群的加载逻辑 */
  loadType: GroupLoadType;
  /** 父级组织集群  */
  parent?: IGroup;
  /** 最顶级父集群 */
  topTargets: ITarget[];
  /** 父级组织集群  */
  parents?: IGroup[];
  /** 子组织集群 */
  children: IGroup[];
  /** 激活的数据核 */
  activated: IStorage | undefined;
  /** 加载集群 */
  loadGroup(reload?: boolean): Promise<IGroup[]>;
  /** 加载父集群 */
  loadParent(reload?: boolean): Promise<IGroup[]>;
  /** 加载子集群 */
  loadChildren(reload?: boolean): Promise<IGroup[]>;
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
    _loadType: GroupLoadType = GroupLoadType.JOINED,
  ) {
    super(_keys, _metadata, [..._relations, _metadata.id], _company, _company.user, [
      TargetType.Company,
    ]);
    this.space = _company;
    this.parent = _parent;
    this.keys = [..._keys, this.key];
    this.relations = [..._relations, _metadata.id];
    this.loadType = _loadType;
  }
  space: ICompany;
  parent?: IGroup | undefined;
  topParents: IGroup[] = [];
  parents: IGroup[] = [];
  children: IGroup[] = [];
  groups: IGroup[] = [];
  keys: string[];
  relations: string[];
  accepts: string[] = ['单位', '智能体'];
  loadType: GroupLoadType;
  private _gropLoaded: boolean = false;
  get filterTags(): string[] {
    return ['集群', this.loadType];
  }
  get groupTags(): string[] {
    if (this.loadType == GroupLoadType.PARENT) {
      return [...super.groupTags, GroupLoadType.PARENT];
    }
    return super.groupTags;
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

  async loadGroup(reload?: boolean | undefined): Promise<IGroup[]> {
    if (!this._gropLoaded || reload) {
      this._gropLoaded = true;
      switch (this.loadType) {
        case GroupLoadType.PARENT:
          this.groups = await this.loadParent(true);
          break;
        case GroupLoadType.CHILD:
          this.groups = await this.loadChildren(true);
          break;
        case GroupLoadType.JOINED:
          this.groups = [
            ...(await this.loadParent(true)),
            ...(await this.loadChildren(true)),
          ];
      }
    }
    return this.groups;
  }
  async loadParent(reload?: boolean | undefined): Promise<IGroup[]> {
    if (reload) {
      const res = await kernel.queryJoinedTargetById({
        id: this.id,
        typeNames: [TargetType.Group],
        relationType: RelationType.MEMBER,
        page: PageAll,
      });
      if (res.success) {
        this.parents = [];
        for (var group of res.data.result || []) {
          if (!this.relations.includes(group.id)) {
            var parent = new Group(
              this.keys,
              group,
              this.relations,
              this.space,
              undefined,
              GroupLoadType.PARENT,
            );
            await parent.loadParent(reload);
            await parent.deepLoad(reload);
            this.parents.push(parent);
          }
        }
      }
    }
    return this.parents;
  }
  async loadTopParent(reload: boolean = false): Promise<IGroup[]> {
    if (!reload && this.topParents.length) return this.topParents;
    this.topParents = [];
    const visited = new Set<string>([this.id]);

    let frontier: string[] = [this.id];
    let topParents: schema.XTarget[] = [];

    // 逐层向上查，直到没有更高层
    while (frontier.length) {
      const queries = await Promise.all(
        frontier.map((fid) =>
          kernel.queryJoinedTargetById({
            id: fid,
            typeNames: [TargetType.Group],
            relationType: RelationType.MEMBER,
            page: PageAll,
          }),
        ),
      );

      const nextFrontier: string[] = [];
      for (const res of queries) {
        if (res.success) {
          const nextLevel = (res.data.result || []) as schema.XTarget[];
          if (nextLevel.length) {
            // 还有更高层，继续向上
            nextLevel.forEach(g => {
              if (!visited.has(g.id)) {
                visited.add(g.id);
                nextFrontier.push(g.id);
              }
            });
            topParents = nextLevel;
          }
        }
      }
      frontier = nextFrontier;
    }

    for (const g of topParents) {
      const parent = new Group(
        this.keys,
        g,
        this.relations,
        this.space,
        undefined,
        GroupLoadType.PARENT,
      );
      await parent.deepLoad();
      this.topParents.push(parent);
    }
    return this.topParents;
  }
  async loadChildren(reload?: boolean | undefined): Promise<IGroup[]> {
    if (reload) {
      const res = await kernel.querySubTargetById({
        id: this.id,
        subTypeNames: [TargetType.Group],
        relationType: RelationType.MEMBER,
        page: PageAll,
      });
      if (res.success) {
        this.children = [];
        for (var group of res.data.result || []) {
          if (!this.relations.includes(group.id)) {
            var child = new Group(
              this.keys,
              group,
              this.relations,
              this.space,
              this,
              GroupLoadType.CHILD,
            );
            await child.deepLoad();
            this.children.push(child);
          }
        }
      }
    }
    return this.children;
  }
  async createChildren(data: model.TargetModel): Promise<IGroup | undefined> {
    data.typeName = TargetType.Group;
    const metadata = await this.create(data);
    if (metadata) {
      const group = new Group(
        this.keys,
        metadata,
        this.relations,
        this.space,
        this,
        GroupLoadType.CHILD,
      );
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
    if (
      this.loadType == GroupLoadType.JOINED &&
      this.metadata.belongId !== this.space.id
    ) {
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

  get topTargets(): ITarget[] {
    const targets: ITarget[] = [this];
    for (const item of this.parents) {
      targets.push(...item.topTargets);
    }
    return targets;
  }

  content(): IFile[] {
    return this.groups;
  }
  override async loadContent(reload?: boolean): Promise<boolean> {
    await super.loadContent(reload);
    await this.loadGroup(reload);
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
