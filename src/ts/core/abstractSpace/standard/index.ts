import { schema } from '../../../base';
import { DataResource } from '@/ts/core/thing/resource';
import { AbstractSpace, IAbstractSpace } from '@/ts/core/abstractSpace/abstractSpace';
import { IStandard } from '@/ts/core/abstractSpace/abstractSpaceInfo';
import { IWareHousing, WareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
import { IGoodsShelvesSlot } from '@/ts/core/abstractSpace/standard/goodsShelvesSlot';

export class StandardAbstractSpaces {
  /** 空间对象 */
  abstractSpace: IAbstractSpace;
  /** 空间 */
  abstractSpaces: IAbstractSpace[] = [];
  wareHousings: IWareHousing[] = [];
  goodsShelvesSlots: IGoodsShelvesSlot[] = [];
  /** 加载完成标志 */
  spaceLoaded: boolean = false;
  wareHousingLoaded: boolean = false;
  goodsShelvesSlotLoaded: boolean = false;
  constructor(_abstractSpace: IAbstractSpace) {
    this.abstractSpace = _abstractSpace;
    if (this.abstractSpace.parent === undefined) {
      subscribeNotity(this.abstractSpace);
    }
  }
  get id(): string {
    return this.abstractSpace.abstractSpaceId;
  }
  get resource(): DataResource {
    return this.abstractSpace.resource;
  }

  get standardSpaces(): IStandard[] {
    return [...this.wareHousings, ...this.abstractSpaces];
  }

  async loadStandardSpaces(reload: boolean = false): Promise<IStandard[]> {
    await Promise.all([this.loadWareHousings(reload)]);
    return this.standardSpaces as IStandard[];
  }
  async loadSpaces(reload: boolean = false): Promise<IAbstractSpace[]> {
    if (!this.spaceLoaded || reload) {
      this.spaceLoaded = true;
      var spaces = this.resource.abstractSpaceColl.cache.filter(
        (i) => i.abstractSpaceId === this.id,
      );
      this.abstractSpaces = spaces.map(
        (a) => new AbstractSpace(a, this.abstractSpace.target, this.abstractSpace),
      );
      for (const space of this.abstractSpaces) {
        await space.standard.loadSpaces();
      }
    }
    return this.abstractSpaces;
  }

  // async loadGoodsShelvesSlot(reload: boolean = false): Promise<IWareHousing[]> {
  //   if (!this.goodsShelvesSlotLoaded || reload) {
  //     this.goodsShelvesSlotLoaded = true;
  //     this.goodsShelvesSlots = this.resource.goodsShelvesSlotColl.cache
  //       .filter((i) => i.abstractSpaceId === this.id)
  //       .map((i) => {
  //         return new GoodsShelvesSlot(i, this.abstractSpace);
  //       });
  //     // this.wareHousings = this.xWareHousings
  //     //   .filter((a) => !(a.parentId && a.parentId.length > 5))
  //     //   .map((i) => {
  //     //     return new WareHousing(i, this.abstractSpace);
  //     //   });
  //   }
  //   return this.wareHousings;
  // }

  async loadWareHousings(reload: boolean = false): Promise<IWareHousing[]> {
    if (!this.wareHousingLoaded || reload) {
      this.wareHousingLoaded = true;
      this.wareHousings = this.resource.wareHousingSpaceColl.cache
        .filter((i) => i.abstractSpaceId === this.id)
        .map((i) => {
          return new WareHousing(i, this.abstractSpace);
        });
      // this.wareHousings = this.xWareHousings
      //   .filter((a) => !(a.parentId && a.parentId.length > 5))
      //   .map((i) => {
      //     return new WareHousing(i, this.abstractSpace);
      //   });
    }
    return this.wareHousings;
  }
  async createWareHousing(
    data: schema.XWareHousingSpace,
  ): Promise<schema.XWareHousingSpace | undefined> {
    const result = await this.resource.wareHousingSpaceColl.insert({
      ...data,
      typeName: '仓储空间',
      abstractSpaceId: this.id,
    });
    if (result) {
      await this.resource.wareHousingSpaceColl.notity({
        data: result,
        operate: 'insert',
      });
      return result;
    }
  }

  async delete() {
    await Promise.all(this.standardSpaces.map((item) => item.hardDelete()));
  }
}
/** 订阅变更通知 */
const subscribeNotity = (space: IAbstractSpace) => {
  space.resource.abstractSpaceColl.subscribe([space.key], (data) => {
    subscribeCallback<schema.XAbstractSpace>(space, '空间', data);
  });
  space.resource.wareHousingSpaceColl.subscribe([space.key], (data) => {
    subscribeCallback<schema.XWareHousingSpace>(space, '仓储空间', data);
  });
  space.resource.goodsShelvesSlotColl.subscribe([space.key], (data) => {
    subscribeCallback<schema.XGoodsShelvesSlot>(space, '库位', data);
  });
};

/** 订阅回调方法 */
function subscribeCallback<T extends schema.XAbstractSpaceStandard>(
  space: IAbstractSpace,
  typeName: string,
  data?: { operate?: string; data?: T },
): boolean {
  if (data && data.operate && data.data) {
    const entity = data.data;
    const operate = data.operate;
    if (space.id === entity.abstractSpaceId) {
      if (
        ['库位'].includes(entity.typeName) ||
        ('wareHousingId' in entity && (entity as any).wareHousingId)
      ) {
        for (const app of space.standard.wareHousings) {
          if (app.receive(operate, entity)) {
            return true;
          }
        }
        return false;
      }
      switch (operate) {
        case 'insert':
        case 'remove':
          standardSpaceChanged(space, typeName, operate, entity);
          break;
        case 'reload':
          space.loadContent(true).then(() => {
            space.changCallback();
          });
          return true;
        default:
          space.standard.standardSpaces
            .find((i) => i.id === entity.id)
            ?.receive(operate, entity);
          break;
      }
      space.changCallback();
      return true;
    }
    for (const subspace of space.standard.abstractSpaces) {
      if (subscribeCallback(subspace, typeName, data)) {
        return true;
      }
    }
  }
  return false;
}

/** 空间的变更 */
function standardSpaceChanged(
  space: IAbstractSpace,
  typeName: string,
  operate: string,
  data: any,
): void {
  console.log(typeName);
  switch (typeName) {
    case '空间':
      space.standard.abstractSpaces = ArrayChanged(
        space.standard.abstractSpaces,
        operate,
        data,
        () => new AbstractSpace(data, space.target, space),
      );
      if (operate === 'insert') {
        space.resource.abstractSpaceColl.cache.push(data);
      } else {
        space.resource.abstractSpaceColl.removeCache((i) => i.id != data.id);
      }
      break;
    case '仓储空间':
      space.standard.wareHousings = ArrayChanged(
        space.standard.wareHousings,
        operate,
        data,
        () => new WareHousing(data, space),
      );
      if (operate === 'insert') {
        space.resource.wareHousingSpaceColl.cache.push(data);
      } else {
        space.resource.wareHousingSpaceColl.removeCache((i) => i.id != data.id);
      }
      break;
  }
}

/** 数组元素操作 */
function ArrayChanged<T extends IStandard>(
  arr: T[],
  operate: string,
  data: schema.XAbstractSpaceStandard,
  create: () => T,
): T[] {
  if (operate === 'remove') {
    return arr.filter((i) => i.id != data.id);
  }
  if (operate === 'insert') {
    const index = arr.findIndex((i) => i.id === data.id);
    if (index > -1) {
      arr[index].setMetadata(data);
    } else {
      arr.push(create());
    }
  }
  return arr;
}
