import { logger } from '@/ts/base/common';
import { IWork, Work } from '.';
import { schema, model, kernel } from '../../base';
import { OperateType, TaskStatus, entityOperates } from '../public';
import { IBelong } from '../target/base/belong';
import { DataProvider } from '../provider';
import { IWorkApply } from './apply';
import { FileInfo, IFile } from '../thing/fileinfo';
import { Acquire } from './executor/acquire';
import { IExecutor } from './executor';
import { FieldsChange } from './executor/change';
import { Webhook } from './executor/webhook';
import { CopyForm } from './executor/copyForm';
import { MallGoodsSync } from './executor/mallGoodsSync';
import { ThingsSync } from './executor/thingsSync';
import message from '@/utils/message';
import { AcquireExecutor, FileItemShare } from '@/ts/base/model';
import { ReceptionChange } from './executor/reception';
import { getPlatFormName } from '@/utils/tools';
import { IApplication } from '../thing/standard/application';
import { getNodeByNodeId, FillChangedFields } from '@/utils/work';
import { PageAll } from '@/ts/core/public/consts';
import { ITarget } from '../target/base/target';
import { Instance } from './instance';
import orgCtrl from '@/ts/controller';
export type TaskTypeName = '待办' | '已办' | '抄送' | '已发起' | '已完结' | '草稿';

export interface IPressedParams {
  // 实例id
  instanceId?: string;
  // 催办人员id
  targetIds?: string[];
  // 催办短信内容
  message?: string;
}

export interface IWorkTask extends IFile {
  /** 是否允许发起 */
  allowInitiate: boolean;
  /** 帮助文档 */
  helpDoc: FileItemShare[];
  /** 审核意见 */
  approvalRemark: string;
  /** 内容 */
  comment: string;
  /** 当前用户 */
  user: DataProvider;
  /** 归属空间 */
  belong: IBelong;
  /** 任务元数据 */
  taskdata: schema.XWorkTask;
  /** 流程实例 */
  instance: schema.XWorkInstance | undefined;
  /** 实例携带的数据 */
  instanceData: model.InstanceDataModel | undefined;
  /** 加用户任务信息 */
  targets: schema.XTarget[];
  /** 是否为历史对象 */
  isHistory: boolean;
  /** 是否为指定的任务类型 */
  isTaskType(type: TaskTypeName): boolean;
  /** 是否满足条件 */
  isMatch(filter: string): boolean;
  /** 任务更新 */
  updated(_metadata: schema.XWorkTask): Promise<boolean>;
  /** 加载流程实例数据 */
  loadInstance(reload?: boolean): Promise<boolean>;
  /** 撤回任务 */
  recallApply(): Promise<boolean>;
  /** 创建申请(子流程) */
  createApply(): Promise<IWorkApply | undefined>;
  /** 任务审核 */
  approvalTask(
    status: number,
    comment?: string,
    fromData?: Map<string, model.FormEditData>,
    gatewayInfo?: Map<string, string[]>,
    backId?: string,
    isSkip?: boolean,
  ): Promise<boolean>;
  /** 加载办事 */
  loadWork(wrokId: string, shareId: string, getNew?: boolean): Promise<IWork | undefined>;
  /** 加载执行器 */
  loadExecutors(): Promise<IExecutor[]>;
  /** 获取该任务下一步节点 */
  loadNextNodes(): Promise<model.ResultType<model.PageResult<schema.XWorkNode>>>;
  /** 根据审核查询关联的流程实例 */
  loadAllNodes(
    id: string,
    shareId?: string,
  ): Promise<
    (model.RelationInstanceModel & { data: model.InstanceDataModel }) | undefined
  >;
  /** 发送任务审核催办 */
  sendTaskInfo(
    pressedParams?: IPressedParams,
  ): Promise<model.ResultType<model.RelationInstanceModel>>;
  /** 递归存储流程数据 */
  loadTasksData(): Promise<model.AllTask[]>;
  /** 按照时间线排序展示 */
  getSortedRecords(tasks: model.AllTask[]): model.WorkRecordView[];
  /** 通过身份id查询成员 */
  loadMembers(identityId: string): Promise<schema.XTarget[]>;
  /** 加载表单临时数据 */
  loadFormTempData(): Promise<void>;
  /** 清除临时数据 */
  clearFormTempData(): Promise<void>;
  loadWorkNew(workId: string, shareId: string): Promise<IWork | undefined>;
}

export class WorkTask extends FileInfo<schema.XEntity> implements IWorkTask {
  private history: boolean;
  constructor(
    _metadata: schema.XWorkTask,
    _user: DataProvider,
    history: boolean = false,
  ) {
    var target =
      _user.user?.targets.find((a) => a.id == _metadata.shareId) ??
      [_user.user!, ..._user.user!.companys].find(
        (a) => a.id == _metadata.belongId,
      ) ??
      _user.user;
    super(_metadata as any, target!.directory);
    this.taskdata = _metadata;
    this.user = _user;
    this.history = history;
  }
  user: DataProvider;
  cacheFlag: string = 'worktask';
  approvalRemark: string = '';
  taskdata: schema.XWorkTask;
  allowInitiate: boolean = true;
  helpDoc: FileItemShare[] = [];
  instance: schema.XWorkInstance | undefined;
  instanceData: model.InstanceDataModel | undefined;
  get isHistory(): boolean {
    return this.history;
  }
  get groupTags(): string[] {
    const approveType =
      this.taskdata.approveType !== '审批' ? this.taskdata.approveType : '';
    return [this.belong.name, this.taskdata.taskType, approveType];
  }
  get metadata(): schema.XEntity {
    let typeName = this.taskdata.taskType;
    if (
      ['子流程', '网关', '起始'].includes(this.taskdata.approveType) &&
      this.taskdata.identityId &&
      this.taskdata.identityId.length > 5
    ) {
      typeName = '子流程';
    }
    if (this.taskdata.approveType == '起始') {
      typeName = '起始';
    }
    if (this.targets.length === 2) {
      typeName = '加' + this.targets[1].typeName;
    }
    return {
      ...this.taskdata,
      icon: '',
      typeName,
      belong: undefined,
      name: this.taskdata.title,
      code: this.taskdata.instanceId,
      remark: this.comment || '暂无信息',
    };
  }
  delete(): Promise<boolean> {
    throw new Error('Method not implemented.');
  }
  operates(): model.OperateModel[] {
    if (
      this.taskdata.status < TaskStatus.ApprovalStart &&
      this.taskdata.createUser == this.userId
    ) {
      return [
        entityOperates.Open,
        entityOperates.Remark,
        entityOperates.QrCode,
        entityOperates.WithDrawWorkTask,
        entityOperates.CorrectWorkTask,
      ];
    } else {
      return [entityOperates.Open, entityOperates.Remark, entityOperates.QrCode];
    }
  }
  get comment(): string {
    if (this.targets.length === 2) {
      var relationType = '';
      if (this.taskdata.remark && this.taskdata.remark.length > 0) {
        relationType = `[关系类型:${this.taskdata.remark}]`;
      }
      if (this.taskdata.applyId == this.targets[0].id) {
        return `${relationType}${this.targets[0].name}[${this.targets[0].typeName}]申请加入${this.targets[1].name}[${this.targets[1].typeName}]`;
      } else {
        return `${relationType}${this.targets[1].name}[${this.targets[1].typeName}]请求${this.targets[0].name}[${this.targets[0].typeName}]加入`;
      }
    }
    return this.taskdata.content;
  }
  get belong(): IBelong {
    for (const company of this.user.user!.companys) {
      if (company.id === this.taskdata.belongId) {
        return company;
      }
    }
    return this.user.user!;
  }
  get targets(): schema.XTarget[] {
    if (this.taskdata.taskType == '加用户') {
      try {
        return JSON.parse(this.taskdata.content) || [];
      } catch (ex) {
        logger.error(ex as Error);
      }
    }
    return [];
  }
  isMatch(filter: string): boolean {
    return JSON.stringify(this.taskdata).includes(filter);
  }
  isTaskType(type: TaskTypeName): boolean {
    switch (type) {
      case '已办':
        return (
          this.taskdata.status >= TaskStatus.ApprovalStart &&
          this.taskdata.createUser !== this.userId
        );
      case '已发起':
      case '已完结':
        return this.taskdata.createUser == this.userId;
      case '待办':
        return this.taskdata.status < TaskStatus.ApprovalStart;
      case '抄送':
        return this.taskdata.approveType === '抄送';
      case '草稿':
        return false;
    }
  }
  async updated(_metadata: schema.XWorkTask): Promise<boolean> {
    if (this.taskdata.id === _metadata.id) {
      this.taskdata = _metadata;
      await this.loadInstance(true);
      return true;
    }
    return false;
  }
  async loadInstance(reload: boolean = false, isHistory = false): Promise<boolean> {
    if (this.instanceData !== undefined && !reload) return true;
    if (this.taskdata.taskType === '加用户') return false;
    const data = await kernel.findInstance(
      this.taskdata.shareId,
      this.taskdata.belongId,
      isHistory ? this.taskdata.id : this.taskdata.instanceId,
    );
    if (data) {
      try {
        this.instance = data;
        var ins = new Instance(
          data,
          this.user.targets.find((a) => a.id == data.defineShareId) ?? this.belong,
        );
        await ins.loadTasks();
        this.instanceData = await ins.loadData();
        this.helpDoc = this.instanceData?.helpDoc;
        return this.instanceData !== undefined;
      } catch (ex) {
        logger.error(ex as Error);
      }
    }
    return false;
  }

  async loadExecutors(): Promise<IExecutor<model.Executor>[]> {
    let executors: IExecutor[] = [];
    if (await this.loadInstance()) {
      const node = this.searchNodeById(this.taskdata.nodeId, this.instanceData?.node);
      if (node && node.executors) {
        for (const item of node.executors) {
          switch (item.funcName) {
            case '资产领用':
            case '数据申领':
              executors.push(new Acquire(item as AcquireExecutor, this));
              break;
            case '字段变更':
              executors.push(new FieldsChange(item, this));
              break;
            case 'Webhook':
              executors.push(new Webhook(item, this));
              break;
            case '任务状态变更':
              executors.push(
                new ReceptionChange(
                  item,
                  this,
                  this.instance!.belongId == this.instance!.applyId,
                ),
              );
              break;
            case '复制表到子表':
              executors.push(new CopyForm(item, this));
              break;
            case '商品信息同步':
              executors.push(new MallGoodsSync(item, this));
              break;
            case '台账信息同步':
              executors.push(new ThingsSync(item, this));
              break;
            default:
              break;
          }
        }
      }
    }
    return executors;
  }

  async recallApply(): Promise<boolean> {
    await this.dealInstanceChangeData();
    if ((await this.loadInstance()) && this.instance) {
      if (this.instance.createUser === this.belong.userId) {
        var recallId =
          '起始' == this.taskdata.approveType ? this.taskdata.id : this.instance.id;
        let res = await kernel.recallWorkInstance({ id: recallId });
        if (!res.success) {
          message.warn(res.msg);
        }
        return res.success;
      }
    }
    return false;
  }

  private async dealInstanceChangeData(): Promise<void> {
    const changeItems = this.instanceData?.changeItems;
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
      await this.belong.resource.thingColl.updateMany(assetIdsToProcessArr, {
        _unset_: {
          locks: '',
        },
      });
    }
  }

  async createApply(): Promise<IWorkApply | undefined> {
    var work = await this.loadWork(
      this.taskdata.defineId,
      this.taskdata.defineShareId,
      true,
    );
    if (work) {
      if (this.instanceData) {
        for (var formId of Object.keys(this.instanceData.data)) {
          const formData = this.instanceData!.data[formId]?.at(-1);
          if (formData) {
            var afterData: schema.XThing[] = formData.after;
            var beforeData: schema.XThing[] = formData.before;
            if (formData.afterTempId != undefined && formData.afterTempId.length > 0) {
              afterData = await this.loadTempData(formData.afterTempId);
            }
            if (formData.beforeTempId != undefined && formData.beforeTempId.length > 0) {
              beforeData = await this.loadTempData(formData.beforeTempId);
            }
            this.instanceData!.data[formId] = [
              {
                ...formData,
                after: afterData,
                before: beforeData,
                afterTempId: '',
                beforeTempId: '',
              },
            ];
            FillChangedFields(this.instanceData);
          }
        }
      }
      return await work.createApply(this.id, this.instanceData, '0');
    }
  }
  async loadWork(
    id: string,
    shareId: string,
    getNew: boolean = false,
  ): Promise<IWork | undefined> {
    await this.loadInstance();
    switch (this.metadata.typeName) {
      case '子流程':
        if (this.instance && this.instance.typeName == '集群模板') {
          return await this.findWorkById(id, shareId, getNew);
        }
        return await this.findWorkByPrimaryId(id, shareId);
      case '起始':
        return await this.findWorkById(id, shareId, getNew);
      case '事项':
        return await this.findWorkById(id, shareId, getNew);
    }
  }

  async findWorkByPrimaryId(id: string, shareId: string): Promise<IWork | undefined> {
    var target = this.user.targets.find((i) => i.id === shareId);
    if (target) {
      var res = await target.resource.workDefineColl.loadResult({
        options: {
          project: {
            resource: 0,
          },
          match: {
            primaryId: id,
            isDeleted: false,
            applicationId: {
              _gt_: '0',
            },
          },
        },
      });
      if (res.success && res.data && res.data.length > 0) {
        return new Work(res.data[0], { directory: target.directory } as IApplication);
      }
      message.warn('未找到该关联办事!');
    } else {
      message.warn('未找到办事对应组织!');
    }
  }
  async findWorkById(
    id: string,
    shareId: string,
    getNew: boolean = false,
  ): Promise<IWork | undefined> {
    var target = this.user.targets.find((i) => i.id === shareId);
    if (target) {
      var res = await target.resource.workDefineColl.loadResult({
        options: {
          project: {
            resource: 0,
          },
          match: {
            id: id,
            isDeleted: false,
          },
        },
      });
      if (res.success && res.data && res.data.length > 0) {
        if (getNew) {
          return this.findWorkByPrimaryId(res.data[0].primaryId, shareId);
        }
        return new Work(res.data[0], { directory: target.directory } as IApplication);
      }
      message.warn('未找到该关联办事!');
    } else {
      message.warn('未找到办事对应组织!');
    }
  }

  async approvalTask(
    status: number,
    comment: string,
    fromData: Map<string, model.FormEditData>,
    gateways?: Map<string, string[]>,
    backId?: string,
    isSkip?: boolean,
  ): Promise<boolean> {
    if (comment) {
      this.approvalRemark = comment;
    }
    if (this.taskdata.status < TaskStatus.ApprovalStart) {
      if (status === -1) {
        return await this.recallApply();
      }
      if (this.taskdata.taskType === '加用户') {
        return this.approvalJoinTask(status, this.approvalRemark);
      } else {
        fromData?.forEach((data, k) => {
          if (this.instanceData) {
            if (this.instanceData.data[k]) {
              this.instanceData.data[k].push(
                ...this.instanceData.data[k].filter((s) => s.nodeId != data.nodeId),
                data,
              );
            }
            this.instanceData.data[k] = [data];
          }
        });
        var gatewayInfos: model.WorkGatewayInfoModel[] = [];
        gateways?.forEach((v, k) => {
          gatewayInfos.push({
            nodeId: k,
            targetIds: v,
          });
        });
        var json = '';
        if (this.instanceData) {
          FillChangedFields(this.instanceData);
          for (var formId of Object.keys(this.instanceData.data)) {
            var formData = this.instanceData!.data[formId].sort((a, b) =>
              a.createTime < b.createTime ? 1 : -1,
            )[0];
            if (formData.afterTempId && formData.afterTempId.length > 0) {
              var count = Math.ceil(formData.after.length / 200);
              var promises: Promise<model.ResultType<unknown>>[] = [];
              for (var index = 0; index < count; index++) { 
                //写入数据
                promises.push(
                  kernel.collectionReplace(
                    this.target.id,
                    this.target.belongId,
                    this.target.relations,
                    '-work-temp-data',
                    formData.after.slice(index * 200, index * 200 + 200),
                  ),
                );
              }
              await Promise.all(promises);
              formData.after = [];
            }
            if (formData.beforeTempId && formData.beforeTempId.length > 0) {
              formData.before = [];
            }
          }
          if (this.instanceData.isNew) {
            json = JSON.stringify({ ...this.instanceData, node: undefined, fields: {} });
          } else {
            json = JSON.stringify(this.instanceData);
          }
        }
        const res = await kernel.approvalTask({
          backId,
          isSkip,
          id: this.taskdata.id,
          status: status,
          comment: this.approvalRemark,
          data: json,
          gateways: JSON.stringify(gatewayInfos),
        });
        return res.data === true;
      }
    }
    return false;
  }

  async loadNextNodes(): Promise<model.ResultType<model.PageResult<schema.XWorkNode>>> {
    return await kernel.queryNextNodes({ id: this._metadata.id });
  }

  private async loadTempData(
    tempId: string,
    deletedThingId: boolean = true,
  ): Promise<schema.XThing[]> {
    var skip = 0;
    var result: schema.XThing[] = [];
    while (true) {
      var ret = await kernel.collectionLoad<schema.XThing[]>(
        this.instance!.defineShareId,
        this.instance!.belongId,
        this.target.relations,
        '-work-temp-data',
        {
          take: 200,
          skip: skip,
          options: {
            match: {
              tempId: tempId,
            },
            sort: {
              id: 1,
            },
          },
        },
      );
      if (ret.success) {
        if (ret.data.length > 0) {
          skip += ret.data.length;
          result.push(
            ...ret.data.map((a) => {
              if ('thingId' in a && deletedThingId) {
                a.id = a.thingId;
                delete a.thingId;
                delete a.tempId;
              }
              return a;
            }),
          );
        } else {
          break;
        }
      } else {
        message.warn('加载子表数据失败!' + ret.msg);
        break;
      }
    }
    return result;
  }

  // 申请加用户审核
  private async approvalJoinTask(status: number, comment: string): Promise<boolean> {
    if (this.targets && this.targets.length === 2) {
      const res = await kernel.approvalTask({
        id: this.taskdata.id,
        status: status,
        comment: comment,
        data: JSON.stringify(this.instanceData),
        gateways: '',
      });
      if (res.success && status < TaskStatus.RefuseStart) {
        var target: ITarget | undefined;
        if (this.taskdata.applyId == this.targets[0].id) {
          target = this.user.targets.find((a) => a.id == this.targets[1].id);
        } else {
          const subTarget = this.user.targets.find((a) => a.id == this.targets[0].id);
          if (subTarget) {
            subTarget.addJoinTarget(this.targets[1]);
            target = subTarget.targets.find((a) => a.id == this.targets[1].id);
          }
        }
        if (target) {
          target.sendTargetNotity(OperateType.Add, this.targets[0], this.targets[0].id);
        }
      }
      return res.success;
    }
    return false;
  }

  // 遍历流程节点，查找特定节点
  private searchNodeById(
    nodeId: string,
    node: model.WorkNodeModel | undefined,
  ): model.WorkNodeModel | undefined {
    if (node) {
      if (nodeId === node.id) return node;
      const find = this.searchNodeById(nodeId, node.children);
      if (find) return find;
      for (const subNode of node?.branches ?? []) {
        const find = this.searchNodeById(nodeId, subNode.children);
        if (find) return find;
      }
    }
  }
  //根据审核查询关联的流程实例（子流程任务查看子流程或根据起始节点查询主流程）
  async loadAllNodes(
    id: string,
    shareId: string = this.taskdata.shareId,
  ): Promise<
    (model.RelationInstanceModel & { data: model.InstanceDataModel }) | undefined
  > {
    const res = await kernel.queryRelationInstance({
      id,
      shareId,
    });
    if (res.success && res.data && res.data.instance) {
      var target =
        orgCtrl.targets.find((a) => a.id == res.data.instance.defineShareId) ??
        orgCtrl.user;
      var ins = new Instance(res.data.instance, target);
      return { ...res.data, data: await ins.loadData() };
    }
    return undefined;
  }
  // 发送催办短信信息
  async sendTaskInfo(
    pressedParams?: IPressedParams,
  ): Promise<model.ResultType<model.RelationInstanceModel>> {
    const instanceId = pressedParams?.instanceId || this.instance?.id || '';
    const targetIds = pressedParams?.targetIds || [];
    const message = pressedParams?.message || '';
    const platName = getPlatFormName();
    return await kernel.urgeApproval({ platName, instanceId, targetIds, message });
  }

  // 判断是否有子流程
  private isExtraNode(tasks: model.AllTask[]): boolean {
    return !!tasks.find((task) => task.approveType === '子流程');
  }

  // 向上查找主流程
  async findMainProcess(
    _tasks: model.AllTask[],
    instance?: schema.XWorkInstance,
  ): Promise<model.AllTask[]> {
    if (!instance) return _tasks;
    const startTask = _tasks?.find((i) => i.approveType == '起始');
    if (startTask) {
      const res = await this.loadAllNodes(startTask?.id, instance.shareId);
      if (!res) {
        startTask.private = '主流程未开放';
        return _tasks;
      }
      if (!res.instance) {
        startTask.private = '主流程查询失败';
        return _tasks;
      }
      _tasks =
        res.instance.tasks?.map((task) => {
          return {
            ...task,
            tasks: task.id === instance.taskId ? _tasks : [],
            instance: res.instance,
            data: res.data,
          };
        }) || [];
      if (res.instance.taskId && res.instance.taskId.length > 10) {
        _tasks = await this.findMainProcess(_tasks, res.instance);
      }
    }
    return _tasks;
  }

  // 向下查找子流程
  async findSubProcess(
    _tasks: model.AllTask[],
    instance?: schema.XWorkInstance,
  ): Promise<model.AllTask[]> {
    _tasks = await Promise.all(
      _tasks.map(async (task) => {
        if (task.approveType === '子流程') {
          const res = await this.loadAllNodes(task?.id, instance?.shareId);
          if (!res) {
            return {
              ...task,
              private: '子流程未开放',
            };
          } else if (!res.instance) {
            return {
              ...task,
              private: '子流程未提交',
            };
          } else {
            let childrenTasks: model.AllTask[] =
              res.instance?.tasks?.map((task) => {
                return {
                  ...task,
                  instance: res.instance,
                  data: res.data,
                };
              }) || [];
            if (childrenTasks?.length) {
              if (this.isExtraNode(childrenTasks)) {
                childrenTasks = await this.findSubProcess(childrenTasks, res.instance);
              }
              return {
                ...task,
                tasks: childrenTasks,
                instance: res.instance,
                data: res.data,
              };
            }
            return task;
          }
        }
        return {
          ...task,
          instance,
        };
      }),
    );
    return _tasks;
  }

  async loadTasksData(): Promise<model.AllTask[]> {
    let _tasks: model.AllTask[] = [];
    if ((await this.loadInstance()) && this.instance) {
      _tasks =
        this.instance!.tasks?.map((a) => {
          return { ...a, data: this.instanceData! };
        }) ?? [];
    }
    if (!_tasks || !this.instance) return [];
    _tasks = await this.findSubProcess(_tasks, this.instance);
    if (this.instance.taskId && this.instance.taskId.length > 10) {
      _tasks = await this.findMainProcess(_tasks, this.instance);
    }
    return _tasks || [];
  }

  getSortedRecords(tasks: model.AllTask[]): model.WorkRecordView[] {
    let inApprovalRecord: model.WorkRecordView[] = [];
    const records = this.getAllRecords(tasks, inApprovalRecord).sort((a, b) =>
      a.createTime < b.createTime ? -1 : 1,
    );
    records.push(...inApprovalRecord);
    return records;
  }

  private getAllRecords(
    tasks: model.AllTask[],
    inApprovalRecord: model.WorkRecordView[],
    flag: string = '',
  ) {
    const records: model.WorkRecordView[] = [];
    tasks?.forEach((task) => {
      if (task.tasks?.length ?? 0 > 0) {
        records.push(...this.getAllRecords(task.tasks!, inApprovalRecord, '子流程-'));
      } else {
        const node = getNodeByNodeId(task.nodeId, this.instanceData?.node);
        if (task.records) {
          task.records.forEach((item) => {
            records.push({
              ...item,
              destName:
                flag +
                (item.status >= 200
                  ? '[驳回重批]-' + node?.destName
                  : task.title || node?.destName || ''),
              approveType: task.approveType,
            });
          });
        }
        if (task.status === TaskStatus.InApproval) {
          inApprovalRecord.push({
            ...task,
            destName: flag + task.title,
            taskId: task.id,
          } as any);
        }
      }
    });
    return records;
  }
  async loadMembers(identityId: string): Promise<schema.XTarget[]> {
    const res = await kernel.queryIdentityTargets({
      id: identityId,
      page: PageAll,
    });
    if (res.success) {
      return res.data.result;
    }
    return [];
  }
  async loadFormTempData(): Promise<void> {
    const node = this.instanceData?.node;
    const data = this.instanceData?.data;

    if (node && node.detailForms && node.detailForms.length > 0 && data) {
      const promises = node.detailForms.map(async (element: any) => {
        if (
          data[element.id][0].after.length === 0 &&
          data[element.id][0].before.length === 0
        ) {
          if (data[element.id][0].afterTempId) {
            data[element.id][0].after = await this.loadTempData(
              data[element.id][0].afterTempId,
              false,
            );
          }
        }
      });
      const filteredPromises = promises.filter((p) => p !== undefined);
      if (filteredPromises.length > 0) {
        await Promise.all(filteredPromises);
      }
    }
  }
  // 清理临时数据的函数
  async clearFormTempData(): Promise<void> {
    const node = this.instanceData?.node;
    const data = this.instanceData?.data;

    if (node && node.detailForms && node.detailForms.length > 0 && data) {
      node.detailForms.forEach((element: any) => {
        if (data[element.id]?.[0]?.afterTempId) {
          data[element.id][0].after = [];
        }
      });
    }
  }
  async loadWorkNew(id: string, shareId: string): Promise<IWork | undefined> {
    switch (this.metadata.typeName) {
      default:
        return await this.findWorkNew(id, shareId);
    }
  }
  async findWorkNew(id: string, shareId: string): Promise<IWork | undefined> {
    var target = this.user.targets.find((i) => i.id === shareId);
    if (target) {
      var res1 = await target.resource.workDefineColl.loadResult({
        options: {
          match: {
            id: id,
            isDeleted: false,
          },
        },
      });
      var res2 = await target.resource.workDefineColl.loadResult({
        options: {
          match: {
            primaryId: res1.data[0].primaryId,
            isDeleted: false,
          },
        },
      });
      if (res2.data.length > 0) {
        return new Work(res2.data[res2.data.length - 1], {
          directory: target.directory,
        } as IApplication);
      } else {
        message.warn('未找到办事相关的定义!');
      }
    } else {
      message.warn('未找到办事!');
    }
  }
}
