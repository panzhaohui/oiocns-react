import { sleep } from '@/ts/base/common';
import { model, schema } from '../../base';
import { Entity, entityOperates, IEntity } from '../public';
import { XCollection } from '@/ts/core';

/** 默认空间接口 */
export interface ISpace extends ISpaceInfo<schema.XEntity> {}
/** 空间类接口 */
export interface ISpaceInfo<T extends schema.XEntity> extends IEntity<T> {
  /** 上级 */
  superior: ISpace;
  /** 删除文件系统项 */
  delete(notity?: boolean): Promise<boolean>;
  /** 彻底删除文件系统项 */
  hardDelete(notity?: boolean): Promise<boolean>;
  /**
   * 重命名
   * @param {string} name 新名称
   */
  rename(name: string): Promise<boolean>;
  /** 加载文件内容 */
  loadContent(reload: boolean): Promise<boolean>;

  /** 目录下的内容 */
  content(args?: boolean): ISpace[];
}
/** 文件类抽象实现 */
export abstract class SpaceInfo<T extends schema.XEntity>
  extends Entity<T>
  implements ISpaceInfo<T>
{
  constructor(_metadata: T) {
    super(_metadata, [_metadata.typeName]);
  }
  override get metadata(): T {
    return this._metadata;
  }
  get superior(): ISpace {
    return this;
  }
  abstract delete(): Promise<boolean>;
  abstract hardDelete(): Promise<boolean>;
  async rename(_: string): Promise<boolean> {
    await sleep(0);
    return true;
  }
  async restore(): Promise<boolean> {
    await sleep(0);
    return true;
  }

  async loadContent(reload: boolean = false): Promise<boolean> {
    return await sleep(reload ? 10 : 0);
  }
  content(): ISpace[] {
    return [];
  }
}

export interface IStandardSpaceInfo<
  T extends schema.XAbstractSpaceStandard = schema.XAbstractSpaceStandard,
> extends ISpaceInfo<T> {
  /** 设置当前元数据 */
  setMetadata(_metadata: schema.XAbstractSpaceStandard): void;
  /** 变更通知 */
  notify(operate: string, data: T): Promise<boolean>;
  /** 更新 */
  update(data: T): Promise<boolean>;
  /** 接收通知 */
  receive(operate: string, data: schema.XAbstractSpaceStandard): boolean;
}
export interface IStandard extends IStandardSpaceInfo<schema.XAbstractSpaceStandard> {}
export abstract class StandardSpaceInfo<T extends schema.XAbstractSpaceStandard>
  extends SpaceInfo<T>
  implements IStandardSpaceInfo<T>
{
  coll: XCollection<T>;
  constructor(_metadata: T, _coll: XCollection<T>) {
    super(_metadata);
    this.coll = _coll;
  }
  override get metadata(): T {
    return this._metadata;
  }
  async update(data: T): Promise<boolean> {
    const result = await this.coll.replace({
      ...this.metadata,
      ...data,
      abstractSpaceId: this.metadata.abstractSpaceId,
      typeName: this.metadata.typeName,
    });
    if (result) {
      this.notify('replace', result);
      return true;
    }
    return false;
  }
  async delete(notify: boolean = true): Promise<boolean> {
    const data = await this.coll.delete(this.metadata);
    if (data && notify) {
      await this.notify('delete', this.metadata);
    }
    return false;
  }
  async hardDelete(notify: boolean = true): Promise<boolean> {
    const data = await this.coll.remove(this.metadata);
    if (data && notify) {
      await this.notify('remove', this.metadata);
    }
    return false;
  }
  async restore(): Promise<boolean> {
    return this.update({ ...this.metadata, isDeleted: false });
  }
  async rename(name: string): Promise<boolean> {
    return await this.update({ ...this.metadata, name });
  }
  override operates(): model.OperateModel[] {
    const operates: model.OperateModel[] = [];
    operates.unshift(entityOperates.Update, entityOperates.HardDelete);
    return operates;
  }
  async notify(operate: string, data: T): Promise<boolean> {
    return await this.coll.notity({ data, operate });
  }
  receive(operate: string, data: schema.XAbstractSpaceStandard): boolean {
    switch (operate) {
      case 'delete':
      case 'replace':
        if (data) {
          if (operate === 'delete') {
            data = { ...data, isDeleted: true } as unknown as T;
            this.setMetadata(data as T);
          } else {
            this.setMetadata(data as T);
            this.loadContent(true);
          }
        }
    }
    return true;
  }
}
