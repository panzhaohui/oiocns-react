import { schema } from '../../../base';
import {
  IStandardSpaceInfo,
  StandardSpaceInfo,
} from '@/ts/core/abstractSpace/abstractSpaceInfo';
import { IAbstractSpace, ITarget } from '@/ts/core';
import { DataResource } from '@/ts/core/thing/resource';
import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
import { logger } from '@/ts/base/common';
import { XThing } from '@/ts/base/schema';
//库位
export interface IGoodsShelvesSlot extends IStandardSpaceInfo<schema.XGoodsShelvesSlot> {
  /** 当前的用户 */
  target: ITarget;
  /** 资源集合 */
  resource: DataResource;
  abstractSpace: IAbstractSpace;
  wareHousing: IWareHousing;
  /** 上架 */
  AddToInventory(things: XThing[]): Promise<boolean>;
  /** 下架 */
  RemoveFromInventory(thingId: string[]): Promise<boolean>;
  /** 加载物品 */
  loadThing(code?: string): Promise<schema.XThing[]>;
  // /** 库位下的内容 */
  // goods(): Promise<string[]>;
}

export class GoodsShelvesSlot
  extends StandardSpaceInfo<schema.XGoodsShelvesSlot>
  implements IGoodsShelvesSlot
{
  constructor(
    _metadata: schema.XGoodsShelvesSlot,
    _space: IAbstractSpace,
    _wareHousing: IWareHousing,
  ) {
    super(_metadata, _space.resource.goodsShelvesSlotColl);
    this.setEntity();
    this.abstractSpace = _space;
    this.wareHousing = _wareHousing;
    this.target = _space.target;
    this.resource = _space.resource;
    //this.currentStock = this._metadata.inventory.length ?? 0;
  }
  abstractSpace: IAbstractSpace;
  resource: DataResource;
  target: ITarget;
  wareHousing: IWareHousing;
  //currentStock: number;
  get id(): string {
    return this._metadata.id.replace('_', '');
  }
  get superior(): IWareHousing {
    return this.wareHousing;
  }
  get cacheFlag(): string {
    return 'shelvesSlots';
  }
  // goods(): string[] {
  //   const res = this.loadThing().then((things) => {
  //     return things.map((i) => i.id);
  //   });
  //   return res.;
  // }
  private judgeCapacity(things: XThing[]) {
    if (
      this._metadata.capacity <
      (this._metadata.inventory?.length ?? 0) + things.length
    ) {
      logger.warn(`库位${this._metadata.name}已满。`);
      return false;
    }
    return true;
  }

  private judgeSame(things: XThing[]): boolean {
    const { inventory = [], name: locationName } = this._metadata;
    const inventorySet = new Set(inventory);

    for (const thing of things) {
      if (inventorySet.has(thing.id)) {
        logger.warn(`物品 ${thing.code} 已存在库位 ${locationName} 中`);
        return false;
      }
    }
    return true;
  }
  /** 上架 */
  async AddToInventory(things: XThing[]): Promise<boolean> {
    if (!this.judgeCapacity(things)) {
      return false;
    }
    if (!this.judgeSame(things)) {
      console.log('物品已存在库位中');
      return false;
    }
    if (!this._metadata.inventory) {
      this._metadata.inventory = [];
    }
    const thingId = things.map((i) => i.id);
    this._metadata.inventory.push(...thingId);
    const result = await this.coll.update(this.id, {
      _set_: this._metadata,
    });
    if (result) {
      await this.notify('replace', result);
      return true;
    }
    // const result = await this.coll.replace({
    //   ...this.metadata,
    // });
    // if (result) {
    //   await this.notify('remove', this.metadata);
    //   await this.abstractSpace.resource.goodsShelvesSlotColl.notity({
    //     data: result,
    //     operate: 'insert',
    //   });
    //   return true;
    // }
    return false;
  }
  /** 下架 */
  async RemoveFromInventory(thingId: string[]): Promise<boolean> {
    this._metadata.inventory = this._metadata.inventory.filter(
      (id) => !thingId.includes(id),
    );
    const result = await this.coll.update(this.id, {
      _set_: this._metadata,
    });
    if (result) {
      this.notify('replace', result);
      return true;
    }
    return false;
  }
  async loadThing(code?: string): Promise<schema.XThing[]> {
    if (code) {
      const res = await this.resource.thingColl.loadResult({
        options: {
          match: {
            id: code,
            isDeleted: false,
          },
          project: {
            archives: 0,
          },
        },
      });
      return res.data ?? [];
    }
    const res = await this.resource.thingColl.loadResult({
      options: {
        match: {
          id: { _in_: this._metadata.inventory },
          isDeleted: false,
        },
        project: {
          archives: 0,
        },
      },
    });
    return res.data ?? [];
  }
}
