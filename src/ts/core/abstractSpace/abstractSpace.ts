import { model, schema } from '../../base';
import { ITarget } from '@/ts/core';
import { DataResource } from '@/ts/core/thing/resource';
import { StandardAbstractSpaces } from '@/ts/core/abstractSpace/standard';
import { spaceOperates } from '@/ts/core/public';
import { ISpace, IStandardSpaceInfo, StandardSpaceInfo } from './abstractSpaceInfo';
export interface IAbstractSpace extends IStandardSpaceInfo<schema.XAbstractSpace> {
  /** 真实的空间Id */
  abstractSpaceId: string;
  standard: StandardAbstractSpaces;
  /** 当前的用户 */
  target: ITarget;
  /** 资源类 */
  resource: DataResource;
  /** 上级 */
  parent: IAbstractSpace | undefined;
  /** 下级 */
  children: IAbstractSpace[];
  /** 是否有权限 */
  isAuth: boolean;
  /** 空间下的内容 */
  content(store?: boolean): ISpace[];
  /** 创建空间 */
  create(data: schema.XAbstractSpace): Promise<schema.XAbstractSpace | undefined>;

  loadSpaceResource(reload?: boolean): Promise<void>;
}
export class AbstractSpace
  extends StandardSpaceInfo<schema.XAbstractSpace>
  implements IAbstractSpace
{
  constructor(
    _metadata: schema.XAbstractSpace,
    _target: ITarget,
    _parent?: IAbstractSpace,
    _spaces?: schema.XAbstractSpace[],
  ) {
    super(
      {
        ..._metadata,
        typeName: _metadata.typeName || '空间',
      },
      _target.resource.abstractSpaceColl,
    );
    this.parent = _parent;
    this.target = _target;
    this.standard = new StandardAbstractSpaces(this);
  }
  target: ITarget;
  standard: StandardAbstractSpaces;
  parent: IAbstractSpace | undefined;
  get children(): IAbstractSpace[] {
    return this.standard.abstractSpaces;
  }
  get isContainer(): boolean {
    return true;
  }
  get isShortcut(): boolean {
    return false;
  }
  get groupTags(): string[] {
    let tags: string[] = [];
    if (this.parent) {
      tags = [...super.groupTags];
    } else {
      tags = [this.target.typeName];
    }
    return tags;
  }
  get resource(): DataResource {
    return this.target.resource;
  }
  get abstractSpaceId(): string {
    return this.id;
  }
  get isAuth(): boolean {
    if (!this._metadata.applyAuths?.length || this._metadata.applyAuths[0] === '0')
      return true;
    return this.target.hasAuthoritys(this._metadata.applyAuths);
  }
  get cacheFlag(): string {
    return 'abstractSpaces';
  }
  get superior(): ISpace {
    return this.parent ?? this.target.abstractSpace;
  }
  get id(): string {
    if (!this.parent) {
      return this.target.id;
    }
    return super.id;
  }

  content(_store: boolean = false): ISpace[] {
    const cnt: ISpace[] = [...this.children];
    cnt.push(...this.standard.wareHousings);
    return cnt.sort((a, b) => (a.metadata.updateTime < b.metadata.updateTime ? 1 : -1));
  }
  async loadContent(reload: boolean = false): Promise<boolean> {
    if (reload) {
      await this.loadSpaceResource(reload);
    }
    await this.standard.loadStandardSpaces(reload);
    return true;
  }
  public async loadSpaceResource(reload: boolean = false) {
    if (this.parent === undefined || reload) {
      await this.resource.preSpaceLoad(reload);
    }
    await this.standard.loadSpaces(reload);
    await this.standard.loadWareHousings(reload);
  }
  async create(data: schema.XAbstractSpace): Promise<schema.XAbstractSpace | undefined> {
    const result = await this.resource.abstractSpaceColl.insert({
      ...data,
      abstractSpaceId: this.id,
    });
    if (result) {
      await this.notify('insert', result);
      return result;
    }
  }

  override async delete(): Promise<boolean> {
    if (this.parent) {
      await this.resource.abstractSpaceColl.delete(this.metadata);
      await this.notify('delete', this.metadata);
    }
    return false;
  }
  override async hardDelete(): Promise<boolean> {
    if (this.parent) {
      await this.resource.abstractSpaceColl.remove(this.metadata);
      await this.recursionDelete(this);
      await this.notify('reload', this.metadata);
    }
    return false;
  }
  private async recursionDelete(_space: IAbstractSpace) {
    if (!this.isShortcut) {
      for (const child of _space.children) {
        await this.recursionDelete(child);
      }
      await _space.standard.delete();
    }
  }
  // 右键操作
  override operates(): model.OperateModel[] {
    const operates: model.OperateModel[] = [];
    operates.push(spaceOperates.Refesh);
    if (this.target.hasRelationAuth()) {
      operates.push(spaceOperates.NewSpace);
    }
    if (this.parent) {
      operates.push(spaceOperates.NewWareHousingSpace);
      operates.push(...super.operates());
    }
    return operates;
  }

  override receive(operate: string, data: schema.XAbstractSpaceStandard): boolean {
    console.log(operate, data);
    this.coll.removeCache((i) => i.id != data.id);
    super.receive(operate, data);
    this.coll.cache.push(this._metadata);
    return true;
  }
}
