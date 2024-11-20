import { logger } from '@/ts/base/common';
import { IWork, Work } from '.';
import { schema, model, kernel } from '../../base';
import { TaskStatus, entityOperates } from '../public';
import { IBelong } from '../target/base/belong';
import { DataProvider } from '../provider';
import { IWorkApply } from './apply';
import { FileInfo, IFile } from '../thing/fileinfo';
import { Acquire } from './executor/acquire';
import { IExecutor } from './executor';
import { FieldsChange } from './executor/change';
import { Webhook } from './executor/webhook';
import { CopyForm } from './executor/copyForm';
import message from '@/utils/message';
import { AcquireExecutor } from '@/ts/base/model';
import { ReceptionChange } from './executor/reception';
import { getPlatFormName } from '@/utils/tools';
import { IApplication } from '../thing/standard/application';
export type TaskTypeName = '待办' | '已办' | '抄送' | '已发起' | '已完结' | '草稿';

export interface IWorkTask extends IFile {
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
  /** 加载流程当前节点 */
  loadWorkNode(): Promise<model.WorkNodeModel | undefined>;
  /** 撤回任务 */
  recallApply(): Promise<boolean>;
  /** 创建申请(子流程) */
  createApply(): Promise<IWorkApply | undefined>;
  /** 任务审批 */
  approvalTask(
    status: number,
    comment?: string,
    fromData?: Map<string, model.FormEditData>,
    gatewayInfo?: Map<string, string[]>,
    backId?: string,
    isSkip?: boolean,
  ): Promise<boolean>;
  /** 获取办事 */
  findWorkById(wrokId: string, shareId: string): Promise<IWork | undefined>;
  /** 加载执行器 */
  loadExecutors(): Promise<IExecutor[]>;
  /** 获取该任务下一步节点 */
  loadNextNodes(): Promise<model.ResultType<model.PageResult<schema.XWorkNode>>>;
  /** 根据审批查询关联的流程实例 */
  loadAllNodes(id: string): Promise<model.RelationInstanceModel>;
  /** 发送任务审批催办 */
  sendTaskInfo(): Promise<model.ResultType<model.RelationInstanceModel>>;
}

export class WorkTask extends FileInfo<schema.XEntity> implements IWorkTask {
  private history: boolean;
  constructor(
    _metadata: schema.XWorkTask,
    _user: DataProvider,
    history: boolean = false,
  ) {
    super(_metadata as any, _user.user!.directory);
    this.taskdata = _metadata;
    this.user = _user;
    this.history = history;
  }
  user: DataProvider;
  cacheFlag: string = 'worktask';
  taskdata: schema.XWorkTask;
  instance: schema.XWorkInstance | undefined;
  instanceData: model.InstanceDataModel | undefined;
  get isHistory(): boolean {
    return this.history;
  }
  get groupTags(): string[] {
    return [this.belong.name, this.taskdata.taskType, this.taskdata.approveType];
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
    return [entityOperates.Open, entityOperates.Remark, entityOperates.QrCode];
  }
  get comment(): string {
    if (this.targets.length === 2) {
      return `${this.targets[0].name}[${this.targets[0].typeName}]申请加入${this.targets[1].name}[${this.targets[1].typeName}]`;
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
        this.instance.tasks = await kernel.LoadInstanceTask(
          this.taskdata.shareId,
          this.taskdata.belongId,
          isHistory ? this.taskdata.id : this.taskdata.instanceId,
        );
        this.instanceData = eval(`(${data.data})`);
        return this.instanceData !== undefined;
      } catch (ex) {
        logger.error(ex as Error);
      }
    }
    return false;
  }

  async loadWorkNode(): Promise<model.WorkNodeModel | undefined> {
    if (await this.loadInstance()) {
      return this.searchNodeById(this.taskdata.nodeId, this.instanceData?.node);
    }
  }

  async loadExecutors(): Promise<IExecutor<model.Executor>[]> {
    const node = await this.loadWorkNode();
    let executors: IExecutor[] = [];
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
          default:
            break;
        }
      }
    }
    return executors;
  }

  async recallApply(): Promise<boolean> {
    if ((await this.loadInstance()) && this.instance) {
      if (this.instance.createUser === this.belong.userId) {
        var recallId =
          '起始' == this.taskdata.approveType ? this.taskdata.id : this.instance.id;
        if (await kernel.recallWorkInstance({ id: recallId })) {
          return true;
        }
      }
    }
    return false;
  }

  async createApply(): Promise<IWorkApply | undefined> {
    if (this.metadata.typeName == '子流程') {
      await this.loadInstance();
      var shareId = this.taskdata.defineShareId ?? this.instance?.shareId;
      var define = await this.findWorkById(this.taskdata.defineId, shareId);
      if (define) {
        var instanceId =
          '起始' == this.taskdata.approveType ? this.taskdata.instanceId : '0';
        return await define.createApply(this.id, this.instanceData, instanceId);
      }
    }
  }

  async findWorkById(wrokId: string, shareId: string): Promise<IWork | undefined> {
    var target = this.user.targets.find((i) => i.id === shareId);
    if (target) {
      var res = await target.resource.workDefineColl.loadResult({
        options: { match: { id: wrokId, isDeleted: false } },
      });
      if (res.success && res.data && res.data && res.data.length > 0) {
        var define = res.data[0];
        if (define.applicationId != '0') {
          var app = (await target.directory.loadAllApplication()).find(
            (a) => a.id == define.applicationId,
          );
          if (app) {
            return await app.findWork(wrokId, define.applicationId);
          }
        } else {
          return new Work(define, { directory: target.directory } as IApplication);
        }
        message.warn('未办事对应的应用!请确认应用是否已被删除!');
      }
      message.warn('未找到该办事定义!请确认该办事是否已被删除!');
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
    if (this.taskdata.status < TaskStatus.ApprovalStart) {
      if (status === -1) {
        return await this.recallApply();
      }
      if (this.taskdata.taskType === '加用户') {
        return this.approvalJoinTask(status, comment);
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
        const res = await kernel.approvalTask({
          backId,
          isSkip,
          id: this.taskdata.id,
          status: status,
          comment: comment,
          data: JSON.stringify(this.instanceData),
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

  // 申请加用户审批
  private async approvalJoinTask(status: number, comment: string): Promise<boolean> {
    if (this.targets && this.targets.length === 2) {
      if (status < TaskStatus.RefuseStart) {
        const target = this.user.targets.find((a) => a.id == this.targets[1].id);
        if (target) {
          target.pullMembers([this.targets[0]]);
        } else {
          message.warn('组织加载中，请等待加载完成后再进行该任务审批');
          return false;
        }
      }
      const res = await kernel.approvalTask({
        id: this.taskdata.id,
        status: status,
        comment: comment,
        data: JSON.stringify(this.instanceData),
        gateways: '',
      });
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
  //根据审批查询关联的流程实例（子流程任务查看子流程或根据起始节点查询主流程）
  async loadAllNodes(id: string): Promise<model.RelationInstanceModel> {
    const res = await kernel.queryRelationInstance({
      id,
      shareId: this.taskdata.shareId,
    });
    return res.data;
  }
  // 发送催办短信信息
  async sendTaskInfo(): Promise<model.ResultType<model.RelationInstanceModel>> {
    const instanceId = this.instance?.id || '';
    const platName = getPlatFormName();
    return await kernel.urgeApproval({ platName, instanceId });
  }
}
