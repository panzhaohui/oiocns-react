import { model, schema } from '../../../base';
import {
  ISpace,
  IStandardSpaceInfo,
  StandardSpaceInfo,
} from '@/ts/core/abstractSpace/abstractSpaceInfo';
import { IAbstractSpace, IForm, ITarget } from '@/ts/core';
import { DataResource } from '@/ts/core/thing/resource';
import { spaceOperates, wareHousingOperates } from '@/ts/core/public';
import {
  GoodsShelvesSlot,
  IGoodsShelvesSlot,
} from '@/ts/core/abstractSpace/standard/goodsShelvesSlot';
import { XGoodsShelves, XShelvesSlotRecord, XThing } from '@/ts/base/schema';
import { Form } from '@/ts/core/thing/standard/form';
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
  form: IForm | undefined;
  /** 新增货架信息 */
  addGoodsShelves(data: schema.XGoodsShelves): Promise<boolean>;
  /** 更新货架信息 */
  updateGoodsShelves(data: schema.XGoodsShelves): Promise<boolean>;
  /** 删除货架信息 */
  deleteGoodsShelves(data: schema.XGoodsShelves): Promise<boolean>;
  /** 新增货架库位信息 */
  addGoodsShelvesSlot(data: schema.XGoodsShelvesSlot[]): Promise<boolean>;
  loadThing(slotId: string, code?: string): Promise<schema.XThing[]>;
  /** 上架 */
  AddToInventory(slotId: string, things: XThing[]): Promise<boolean>;
  /** 下架 */
  RemoveFromInventory(slotId: string, thingId: string[]): Promise<boolean>;
  ///** 加载货架库位信息 */
  //loadGoodsShelvesSlots(reload?: boolean): Promise<IGoodsShelvesSlot[]>;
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
  form: IForm | undefined;
  private _slotsLoaded: boolean = false;
  get selectOpt(): Option[] {
    return this.shelves.map((shelf) => ({
      value: shelf.id,
      label: shelf.name,
      children:
        this.shelvesSlots
          .filter((item: IGoodsShelvesSlot) => item.metadata?.goodsShelveId === shelf.id)
          ?.map((slot) => ({
            value: slot.id,
            label: slot.name,
          })) || [], // 如果没有库位则返回空数组
    }));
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
      }
      return result;
    }
    return false;
  }

  async RemoveFromInventory(slotId: string, thingId: string[]): Promise<boolean> {
    const slot = this.shelvesSlots.find((slot) => slot.id === slotId);
    if (slot) {
      const result = await slot.RemoveFromInventory(thingId);
      if (result) {
        await this.record(slot, 'remove', thingId);
        // await this.record(slot, 'remove', thingId);
      }
      return result;
    }
    return false;
  }

  async loadThing(slotId: string, code?: string): Promise<schema.XThing[]> {
    const slot = this.shelvesSlots.find((slot) => slot.id === slotId);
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
          id: { _in_: slot?.metadata?.inventory },
          isDeleted: false,
        },
        project: {
          archives: 0,
        },
      },
    });
    return res.data ?? [];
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
  get totalSlotsCapacity(): number {
    return this.shelvesSlots.reduce((acc, slot) => acc + slot.metadata.capacity, 0);
  }
  /** 库位使用容量 */
  get usedSlotsCapacity(): number {
    return this.shelvesSlots.reduce(
      (acc, slot) => acc + (slot.metadata?.inventory?.length ?? 0),
      0,
    );
  }
  /** 库位利用率 */
  get utilization(): number {
    return this.totalSlotsCapacity > 0
      ? Number(((this.usedSlotsCapacity / this.totalSlotsCapacity) * 100).toFixed(2))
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
    await this.loadForms();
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

  async loadForms(): Promise<IForm | undefined> {
    const data = await this.resource.formColl.loadSpace({
      options: { match: { id: this.metadata.formId } },
    });
    if (data.length > 0) {
      this.form = new Form(data[0], this.abstractSpace.target.directory);
    }
    return this.form;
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
