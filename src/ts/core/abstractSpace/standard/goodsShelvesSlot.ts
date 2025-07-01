import { schema } from '../../../base';
import {
  IStandardSpaceInfo,
  StandardSpaceInfo,
} from '@/ts/core/abstractSpace/abstractSpaceInfo';
import { IAbstractSpace, ITarget } from '@/ts/core';
import { DataResource } from '@/ts/core/thing/resource';
import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
//库位
export interface IGoodsShelvesSlot extends IStandardSpaceInfo<schema.XGoodsShelvesSlot> {
  /** 当前的用户 */
  target: ITarget;
  /** 资源集合 */
  resource: DataResource;
  abstractSpace: IAbstractSpace;
  wareHousing: IWareHousing;
  //内容
  //content();
  //限制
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
  }
  abstractSpace: IAbstractSpace;
  resource: DataResource;
  target: ITarget;
  wareHousing: IWareHousing;
  get id(): string {
    return this._metadata.id.replace('_', '');
  }
  get superior(): IWareHousing {
    return this.wareHousing;
  }
  get cacheFlag(): string {
    return 'shelvesSlots';
  }
  // override async update(data: schema.XGoodsShelvesSlot): Promise<boolean> {
  //   const result = await this.coll.update(this.id, {
  //     _set_: data,
  //   });
  //   if (result) {
  //     await this.notify('replace', result);
  //     return true;
  //   }
  //   return false;
  // }
}
