import { model, schema } from '../../../base';
import {
  ISpace,
  IStandardSpaceInfo,
  StandardSpaceInfo,
} from '@/ts/core/abstractSpace/abstractSpaceInfo';
import { IAbstractSpace, ITarget } from '@/ts/core';
import { DataResource } from '@/ts/core/thing/resource';
import { spaceOperates } from '@/ts/core/public';
import {
  GoodsShelvesSlot,
  IGoodsShelvesSlot,
} from '@/ts/core/abstractSpace/standard/goodsShelvesSlot';
import { XGoodsShelves } from '@/ts/base/schema';
//仓库
export interface IWareHousing extends IStandardSpaceInfo<schema.XWareHousingSpace> {
  /** 当前的用户 */
  target: ITarget;
  /** 资源集合 */
  resource: DataResource;
  abstractSpace: IAbstractSpace;
  shelves: XGoodsShelves[];
  shelvesSlots: IGoodsShelvesSlot[];
  /** 新增货架信息 */
  addGoodsShelves(data: schema.XGoodsShelves): Promise<boolean>;
  /** 更新货架信息 */
  updateGoodsShelves(data: schema.XGoodsShelves): Promise<boolean>;
  /** 删除货架信息 */
  deleteGoodsShelves(data: schema.XGoodsShelves): Promise<boolean>;
  /** 新增货架库位信息 */
  addGoodsShelvesSlot(data: schema.XGoodsShelvesSlot[]): Promise<boolean>;
  loadGoodsShelvesSlots(reload?: boolean): Promise<IGoodsShelvesSlot[]>;
  //出入库
  //inslot(formid, thingid){
  //    绑定库位
  //    记录
  // }
  //outslot(formid, thingid){
  //    解绑库位
  //    记录
  // }
  //记录
  //record(formid, thingid)
}

export class WareHousing
  extends StandardSpaceInfo<schema.XWareHousingSpace>
  implements IWareHousing
{
  constructor(_metadata: schema.XWareHousingSpace, _space: IAbstractSpace) {
    super(_metadata, _space.resource.wareHousingSpaceColl);
    this.setEntity();
    this.abstractSpace = _space;
    this.target = _space.target;
    this.resource = _space.resource;
  }

  abstractSpace: IAbstractSpace;
  resource: DataResource;
  target: ITarget;
  shelves: XGoodsShelves[] = [];
  shelvesSlots: IGoodsShelvesSlot[] = [];
  private _slotsLoaded: boolean = false;

  async addGoodsShelves(data: schema.XGoodsShelves): Promise<boolean> {
    if (!this._metadata.goodsShelves) {
      this._metadata.goodsShelves = [];
    }
    this._metadata.goodsShelves.push(data);
    const result = await this.coll.replace({
      ...this.metadata,
    });
    if (result) {
      this.notify('replace', result);
      return true;
    }
    return false;
  }

  async updateGoodsShelves(data: schema.XGoodsShelves): Promise<boolean> {
    const index = this._metadata.goodsShelves.findIndex((shelf) => shelf.id === data.id);
    if (index !== -1) {
      this._metadata.goodsShelves[index] = data;
    }
    const result = await this.coll.replace({
      ...this.metadata,
    });
    if (result) {
      this.notify('replace', result);
      return true;
    }
    return false;
  }

  async deleteGoodsShelves(data: schema.XGoodsShelves): Promise<boolean> {
    this._metadata.goodsShelves = this._metadata.goodsShelves.filter(
      (shelf) => shelf.id !== data.id,
    );
    const result = await this.coll.replace({
      ...this.metadata,
    });
    if (result) {
      this.notify('replace', result);
      return true;
    }
    return false;
  }

  async addGoodsShelvesSlot(data: schema.XGoodsShelvesSlot[]): Promise<boolean> {
    const extendedData = data.map((data: schema.XGoodsShelvesSlot) => ({
      ...data,
      typeName: '库位',
      abstractSpaceId: this.abstractSpace.id,
      wareHousingId: this.id,
    }));
    const result = await this.resource.goodsShelvesSlotColl.insertMany(extendedData);
    if (result) {
      await this.resource.goodsShelvesSlotColl.notity({
        data: result,
        operate: 'insert',
      });
      return true;
    }
    return false;
  }

  get id(): string {
    return this._metadata.id;
  }

  get superior(): ISpace {
    return this.abstractSpace;
  }

  get cacheFlag(): string {
    return 'wareHousings';
  }

  get isContainer(): boolean {
    return false;
  }

  content(): ISpace[] {
    const cnt = [...this.shelvesSlots];
    return cnt.sort((a, b) => (a.metadata.updateTime < b.metadata.updateTime ? 1 : -1));
  }

  override operates(): model.OperateModel[] {
    const operates: model.OperateModel[] = [];
    operates.push(spaceOperates.Refesh, ...super.operates());
    return operates;
  }

  async loadContent(reload: boolean = false): Promise<boolean> {
    this.shelves = this.metadata.goodsShelves;
    await this.loadGoodsShelvesSlots(reload);
    return true;
  }

  async loadGoodsShelvesSlots(reload?: boolean): Promise<IGoodsShelvesSlot[]> {
    if (!this._slotsLoaded || reload) {
      var res = await this.resource.goodsShelvesSlotColl.loadResult({
        options: {
          match: {
            abstractSpaceId: this.abstractSpace.id,
            wareHousingId: this.id,
            isDeleted: false,
          },
          project: { resource: 0 },
        },
      });
      this._slotsLoaded = true;
      if (res.success) {
        this.shelvesSlots = (res.data || []).map(
          (a) => new GoodsShelvesSlot(a, this.abstractSpace, this),
        );
      }
    }
    return this.shelvesSlots;
  }

  slotReceive(operate: string, data: schema.XGoodsShelvesSlot): boolean {
    switch (operate) {
      case 'insert':
        {
          this.resource.goodsShelvesSlotColl.cache.push(data);
          this.shelvesSlots.push(new GoodsShelvesSlot(data, this.abstractSpace, this));
        }
        break;
      case 'remove':
        this.resource.goodsShelvesSlotColl.removeCache((i) => i.id !== data.id);
        this.shelvesSlots = this.shelvesSlots.filter((a) => a.id !== data.id);
        break;
      case 'delete':
      case 'replace':
        var form = this.shelvesSlots.find((a) => a.id === data.id);
        if (data && form) {
          if (operate === 'delete') {
            data = { ...data, isDeleted: true } as unknown as schema.XGoodsShelvesSlot;
          }
          form.setMetadata(data);
        }
        break;
      default:
        break;
    }
    return true;
  }

  override receive(operate: string, data: schema.XWareHousingSpace): boolean {
    if (data.shareId === this.target.id) {
      if (data.id === this.id) {
        this.coll.removeCache((i) => i.id != data.id);
        super.receive(operate, data);
        this.coll.cache.push(this._metadata);
        return true;
      } else if ('wareHousingId' in data && data.wareHousingId === this.id) {
        switch (data.typeName) {
          case '库位':
            this.slotReceive(operate, data as unknown as schema.XGoodsShelvesSlot);
            break;
          default:
            break;
        }
        this.changCallback();
        return true;
      }
    }
    return false;
  }
}
