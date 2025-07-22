import { model, schema } from '../../../base';
import {
  ISpace,
  IStandardSpaceInfo,
  StandardSpaceInfo,
} from '@/ts/core/abstractSpace/abstractSpaceInfo';
import { IAbstractSpace, ITarget } from '@/ts/core';
import { DataResource } from '@/ts/core/thing/resource';
import { spaceOperates, wareHousingOperates } from '@/ts/core/public';
import {
  GoodsShelvesSlot,
  IGoodsShelvesSlot,
} from '@/ts/core/abstractSpace/standard/goodsShelvesSlot';
import {
  XGoodsShelves,
  XGoodsRelation,
  XShelvesSlotRecord,
  XThing,
} from '@/ts/base/schema';
interface Option {
  value: string;
  label: string;
  children?: Option[];
}
//仓库
export interface IWareHousing extends IStandardSpaceInfo<schema.XWareHousingSpace> {
  /** 当前的用户 */
  target: ITarget;
  /** 资源集合 */
  resource: DataResource;
  abstractSpace: IAbstractSpace;
  shelves: XGoodsShelves[];
  /** 库位信息 */
  shelvesSlots: IGoodsShelvesSlot[];
  /** 新增货架信息 */
  addGoodsShelves(data: schema.XGoodsShelves): Promise<boolean>;
  /** 更新货架信息 */
  updateGoodsShelves(data: schema.XGoodsShelves): Promise<boolean>;
  /** 删除货架信息 */
  deleteGoodsShelves(data: schema.XGoodsShelves): Promise<boolean>;
  /** 新增货架库位信息 */
  addGoodsShelvesSlot(data: schema.XGoodsShelvesSlot[]): Promise<boolean>;
  // loadThing(slotId: string, code?: string): Promise<schema.XThing[]>;
  /** 上架 */
  AddToInventory(slotId: string, things: XThing[]): Promise<boolean>;
  /** 下架 */
  RemoveFromInventory(slotId: string, things: XThing[]): Promise<boolean>;
  selectOpt(): Option[];
  totalSlotsCapacity(): number;
  usedSlotsCapacity(): number;
  utilization(): number;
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
  selectOpt(): Option[] {
    return this.shelves.flatMap((shelf) => {
      const slots = this.shelvesSlots.filter(
        (item: IGoodsShelvesSlot) => item.metadata?.goodsShelveId === shelf.id,
      );
      return slots.map((slot) => ({
        value: slot.id,
        // 拼接货架名称和库位名称
        label: `${this._metadata.address}/${shelf.name}/${slot.name}`,
      }));
    });
  }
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
      await this.deleteSolts(data.id);
      this.notify('replace', result);
      return true;
    }
    return false;
  }

  async deleteSolts(shelfId: string) {
    this.shelvesSlots
      .filter((slot) => slot.metadata.goodsShelveId === shelfId)
      .map((slot) => {
        slot.delete();
      });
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

  async AddToInventory(slotId: string, things: XThing[]): Promise<boolean> {
    const slot = this.shelvesSlots.find((slot) => slot.id === slotId);
    if (slot) {
      const result = await slot.AddToInventory(things);
      if (result) {
        await this.record(
          slot,
          'add',
          things.map((thing) => thing.id),
        );
        things.forEach((thing) => {
          this.updateThing(thing.id, thing);
          this.recordRelation(slot, thing.id, thing.__formId, thing.__changeKey, 'add');
        });
      }
      return result;
    }
    return false;
  }

  async RemoveFromInventory(slotId: string, things: XThing[]): Promise<boolean> {
    const slot = this.shelvesSlots.find((slot) => slot.id === slotId);
    console.log(slot);
    console.log(things);
    if (slot) {
      const result = await slot.RemoveFromInventory(things.map((thing) => thing.id));
      if (result) {
        await this.record(
          slot,
          'remove',
          things.map((thing) => thing.id),
        );
        things.forEach((thing) => {
          this.updateThing(thing.id, thing);
          this.recordRelation(
            slot,
            thing.id,
            thing.__formId,
            thing.__changeKey,
            'remove',
          );
        });
      }
      return result;
    }
    return false;
  }

  async updateThing(id: string, thing: schema.XThing): Promise<boolean> {
    const key = thing.__changeKey;
    const value = thing.__changeValue;
    if (key && value !== undefined) {
      const success = await this.resource.thingColl.update(id, {
        _set_: { [key]: value },
      });
      if (success) {
        return true;
      }
    }
    return false;
  }

  async record(
    slot: IGoodsShelvesSlot,
    operate: string,
    thingId: string[],
  ): Promise<XShelvesSlotRecord[] | undefined> {
    return await this.resource.shelvesSlotRecordColl.insertMany(
      thingId.map(
        (p) =>
          ({
            operate: operate,
            wareHousingId: slot.metadata.wareHousingId,
            //归属货架
            goodsShelveId: slot.metadata.goodsShelveId,
            //库位
            goodsShelvesSlotId: slot.metadata.id,
            //物资
            goodsId: p,
          } as XShelvesSlotRecord),
      ),
    );
  }

  async recordRelation(
    slot: IGoodsShelvesSlot,
    thingId: string,
    source: string,
    fieldCode: string,
    operate: string,
  ): Promise<void> {
    switch (operate) {
      case 'add':
        await this.resource.goodsRelationColl.insert({
          //库位
          goodsShelvesSlotId: slot.metadata.id,
          //物资
          goodsId: thingId,
          formId: source,
          fieldCode: fieldCode,
        } as XGoodsRelation);
        break;
      case 'remove':
        await this.resource.goodsRelationColl.removeMatch({
          //库位
          //goodsShelvesSlotId: slot.metadata.id,
          //物资
          goodsId: thingId,
          formId: source,
          //fieldCode: fieldCode,
        });
        break;
    }
  }

  //TODO: 验证Thing重复入库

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

  /** 库位总容量 */
  totalSlotsCapacity(): number {
    return this.shelvesSlots.reduce((acc, slot) => acc + slot.metadata.capacity, 0);
  }
  /** 库位使用容量 */
  usedSlotsCapacity(): number {
    return this.shelvesSlots.reduce(
      (acc, slot) => acc + (slot.metadata?.inventory?.length ?? 0),
      0,
    );
  }
  /** 库位利用率 */
  utilization(): number {
    return this.totalSlotsCapacity() > 0
      ? Number(((this.usedSlotsCapacity() / this.totalSlotsCapacity()) * 100).toFixed(2))
      : 0;
  }

  content(): ISpace[] {
    const cnt = [...this.shelvesSlots];
    return cnt.sort((a, b) => (a.metadata.updateTime < b.metadata.updateTime ? 1 : -1));
  }

  override operates(): model.OperateModel[] {
    const operates: model.OperateModel[] = [];
    operates.push(
      wareHousingOperates.InBound,
      wareHousingOperates.Outbound,
      // wareHousingOperates.Inventory,
    );
    operates.push(spaceOperates.Refesh, ...super.operates());
    return operates;
  }

  async loadContent(reload: boolean = false): Promise<boolean> {
    this.shelves = this.metadata.goodsShelves;
    await this.loadGoodsShelvesSlots(reload);
    return true;
  }

  private async loadGoodsShelvesSlots(reload?: boolean): Promise<IGoodsShelvesSlot[]> {
    if (!this._slotsLoaded || reload) {
      const res = await this.resource.goodsShelvesSlotColl.loadResult({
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
