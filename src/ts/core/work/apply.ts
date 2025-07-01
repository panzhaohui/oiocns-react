import { kernel, model, schema } from '../../base';
import { XCollection } from '../public/collection';
import { IForm } from '../thing/standard/form';
import { IPrint, IReport, ITarget } from '..';
import { XWorkInstance } from '@/ts/base/schema';

export type InvalidItem = {
  id: string;
  formId: string;
  name: string;
  invalidMsg: string;
  rulePrompt?: string;
};
export interface IWorkApply {
  /** 类型 */
  typeName: string;
  /** 打印模板 */
  primaryPrints: IPrint[];
  /** 主表 */
  primaryForms: (IForm | IReport)[];
  /** 子表 */
  detailForms: IForm[];
  /** 发起样式类型 */
  applyType: string;
  /** 办事空间 */
  target: ITarget;
  /** 元数据 */
  metadata: model.WorkInstanceModel;
  /** 实例携带的数据 */
  instanceData: model.InstanceDataModel;
  /** 办事元数据 */
  define: schema.XWorkDefine;
  /** 报表接收 */
  reception?: schema.XReception;
  /** 任务信息 */
  assignTask?: schema.XAssignTask;
  /** 网关信息 */
  gatewayData: model.WorkGatewayInfoModel[];
  /** 发起申请 */
  createApply(
    applyId: string,
    content: string,
    gateways: Map<string, string[]>,
  ): Promise<XWorkInstance>;
  /** 暂存申请 */
  staggingApply(
    content: string,
    gateways: Map<string, string[]>,
    collection: XCollection<schema.XWorkInstance>,
    id?: string,
  ): Promise<schema.XWorkInstance | undefined>;
  /** 获取变更字段 */
  getChangedFields(afterThings: schema.XThing[], beforeThings: schema.XThing[]): schema.XThing[];
}

export class WorkApply implements IWorkApply {
  constructor(
    _metadata: model.WorkInstanceModel,
    _data: model.InstanceDataModel,
    _target: ITarget,
    _primaryPrints: IPrint[],
    _primaryForms: (IForm | IReport)[],
    _detailForms: IForm[],
    _applyType: string,
    _define: schema.XWorkDefine,
  ) {
    this.primaryPrints = _primaryPrints;
    this.primaryForms = _primaryForms;
    this.detailForms = _detailForms;
    this.metadata = _metadata;
    this.instanceData = _data;
    this.applyType = _applyType ?? '';
    this.target = _target;
    this.define = _define;
    this.gatewayData = [];
  }
  /** 类型 */
  get typeName(): string {
    return this.define.typeName;
  }
  primaryPrints: IPrint[];
  primaryForms: (IForm | IReport)[];
  detailForms: IForm[];
  applyType: string;
  target: ITarget;
  metadata: model.WorkInstanceModel;
  instanceData: model.InstanceDataModel;
  gatewayData: model.WorkGatewayInfoModel[];
  define: schema.XWorkDefine;
  get reception() {
    return this.instanceData.reception;
  }
  get assignTask() {
    return this.instanceData.assignTask;
  }
  async createApply(
    applyId: string,
    content: string,
    gateways: Map<string, string[]>,
  ): Promise<XWorkInstance> {
    gateways.forEach((v, k) => {
      this.gatewayData.push({
        nodeId: k,
        targetIds: v,
      });
    });
    const hideFormIds = this.getHideForms();
    var mark = await this.getMarkInfo(hideFormIds);
    if (content.length > 0) {
      mark += `备注:${content}`;
    }
    hideFormIds.forEach((a) => {
      delete this.instanceData.data[a];
      delete this.instanceData.fields[a];
    });
    if (this.reception) {
      for (const index of Object.keys(this.instanceData.data)) {
        const forms = this.instanceData.data[index];
        for (const form of forms) {
          for (const item of form.after) {
            item.periodType = this.reception.periodType;
            item.period = this.reception.period;
            item.taskId = this.reception.taskId;
            item.distId = this.reception.distId;
            switch (this.reception.content?.type) {
              case '报表':
                item.nodeId = this.reception.content.treeNode.id;
                item.nodeType = this.reception.content.treeNode.nodeType;
                item.targetId = this.reception.content.treeNode.targetId;
                break;
            }
          }
        }
      }
    }
    if (this.assignTask) {
      for (const index of Object.keys(this.instanceData.data)) {
        const forms = this.instanceData.data[index];
        for (const form of forms) {
          for (const item of form.after) {
            item.periodType = this.assignTask.periodType;
            item.period = this.assignTask.period;
            item.assignId = this.assignTask.id;
            item.nodeType = this.assignTask.nodeType;
            item.targetId = this.assignTask.targetId;
            item.belongId = this.assignTask.belongId;
            item.treeId = this.assignTask.treeId;
          }
        }
      }
    }
    var tempIds = await this.dealInstanceData();
    const res = await kernel.createWorkInstance({
      ...this.metadata,
      applyId: applyId,
      content: mark,
      contentType: 'Text',
      data: JSON.stringify({ ...this.instanceData, node: undefined, fields: {} }),
      gateways: JSON.stringify(this.gatewayData),
    });
    res.success && (await this.dealInstanceChangeData(res.data.id));
    if (res.success && tempIds.length > 0) {
      // 回写实例Id
      await kernel.collectionUpdate(
        this.target.id,
        this.target.belongId,
        this.target.relations,
        '-work-temp-data',
        {
          match: {
            tempId: {
              _in_: tempIds,
            },
          },
          update: {
            _set_: {
              instanceId: res.data.id,
            },
          },
        },
      );
    }
    return res.data;
  }

  private async dealInstanceChangeData(instanceId: string): Promise<void> {
    const changeItems = this.instanceData.changeItems;
    if (
      Array.isArray(changeItems) &&
      changeItems.length > 0 &&
      changeItems.every((item) => typeof item === 'object' && item !== null)
    ) {
      // 获取待处理的资产ID
      const assetIdsToProcess = new Set(
        changeItems.map((asset: any) => asset.recordId ?? asset.id),
      );
      const assetIdsToProcessArr = Array.from(assetIdsToProcess);
      await this.target.resource.thingColl.updateMany(assetIdsToProcessArr, {
        _set_: {
          locks: {
            exclusion: {
              id: instanceId,
              name: this.metadata.title,
              type: '',
            },
          },
        },
      });
    }
  }

  async staggingApply(
    content: string,
    gateways: Map<string, string[]>,
    collection: XCollection<schema.XWorkInstance>,
    id: string = 'snowId()',
  ): Promise<schema.XWorkInstance | undefined> {
    gateways.forEach((v, k) => {
      this.gatewayData.push({
        nodeId: k,
        targetIds: v,
      });
    });
    const hideFormIds = this.getHideForms();
    hideFormIds.forEach((a) => {
      delete this.instanceData.data[a];
      delete this.instanceData.fields[a];
    });
    const res = await collection.replace({
      ...this.metadata,
      id: id,
      contentType: 'Text',
      remark: content,
      data: JSON.stringify(this.instanceData),
      gateways: JSON.stringify(this.gatewayData),
    } as unknown as schema.XWorkInstance);
    return res;
  }

  private async dealInstanceData(): Promise<string[]> {
    var tempIds: string[] = [];
    let totalLength = 0; //多个子表总量超过500也要全部存储在暂存箱
    var _stagFormData = async (things: schema.XThing[]): Promise<string> => {
      var promises: Promise<model.ResultType<unknown>>[] = [];
      // 创建tempId
      var ret = await kernel.createThing(
        this.target.belongId,
        this.target.relations,
        '-work-temp-data',
      );
      if (ret.success && ret.data.length > 0) {
        var tempId = ret.data[0].id;
        var count = Math.ceil(things.length / 200);
        for (var index = 0; index < count; index++) {
          // 写入数据
          promises.push(
            kernel.collectionInsert(
              this.target.id,
              this.target.belongId,
              this.target.relations,
              '-work-temp-data',
              things.slice(index * 200, index * 200 + 200).map((a) => {
                return { ...a, tempId: tempId, thingId: a.id, id: 'snowId()' };
              }),
            ),
          );
        }
        await Promise.all(promises);
        return tempId;
      } else {
        throw new Error('创建缓存Id失败!' + ret.msg);
      }
    };
    for (const detail of this.detailForms) {
      var formDatas = this.instanceData.data[detail.id];
      if (formDatas.length > 0) {
        totalLength += formDatas[0].after.length;
        totalLength += formDatas[0].before.length;
        formDatas[0].after = this.getChangedFields(
          formDatas[0].after,
          formDatas[0].before,
        );
        if (totalLength > 500) {
          formDatas[0].afterTempId = await _stagFormData(formDatas[0].after);
          tempIds.push(formDatas[0].afterTempId);
          formDatas[0].after = [];
        }
        if (totalLength > 500) {
          formDatas[0].beforeTempId = await _stagFormData(formDatas[0].before);
          tempIds.push(formDatas[0].beforeTempId);
          formDatas[0].before = [];
        }
      }
    }
    return tempIds;
  }
  private getHideForms = () => {
    return this.instanceData.rules
      .filter((a) => a.typeName == 'visible' && !a.value && a.formId == a.destId)
      .map((a) => a.destId);
  };
  async getMarkInfo(hideFormIds: string[]): Promise<string> {
    const remarks: string[] = [];
    for (const primaryForm of this.instanceData.node.primaryForms.filter(
      (a) => !hideFormIds.includes(a.id),
    )) {
      const key = primaryForm.id;
      const data = this.instanceData.data[key];
      const fields = this.instanceData.fields[key];
      if (data && fields) {
        for (const field of fields.filter((a) => a.options && a.options.showToRemark)) {
          var value = data.at(-1)?.after[0][field.id];
          if (value) {
            switch (field.valueType) {
              case '用户型':
                value = (await this.target.user.findEntityAsync(value))?.name;
                break;
              case '选择型':
                if (Array.isArray(value)) {
                  value = field.lookups
                    ?.filter((a) => (value as string[]).includes(a.id))
                    .map((a) => a.text)
                    .join('、');
                } else {
                  value = field.lookups?.find(
                    (a) => a.id === (value as string).substring(1),
                  )?.text;
                }
                break;
              default:
                break;
            }
          }
          remarks.push(`${field.name}:${value}  `);
        }
      }
    }
    return remarks.join('');
  }
  getChangedFields(
    afterThings: schema.XThing[],
    beforeThings: schema.XThing[],
  ): schema.XThing[] {
    //直接处理after数据
    try {
      return afterThings.map((afterItem, i) => {
        const beforeItem = beforeThings[i] || {};
        const changes = Object.keys(afterItem).filter((field) => {
          const afterValue = afterItem[field];
          const beforeValue = beforeItem[field];
          return (
            !isNaN(parseInt(field)) &&
            JSON.stringify(afterValue) !== JSON.stringify(beforeValue)
          );
        });

        if (changes.length > 0) {
          afterItem.changes = changes;
        }

        return afterItem;
      });
    } catch (error) {
      return afterThings;
    }
  }
}
