import { Distribution, IDistribution } from '.';
import { ITreeHolder, TreeHolder } from '../reporttree/TreeHolder';
import { kernel, model, schema } from '../../../../base';
import { IDistributionTask } from '../../../thing/standard/distributiontask';
import {
  IReceptionProvider,
  IReceptionStatus,
  ReportReceptionInfo,
} from '../reception/IReceptionProvider';
import { Workbook } from 'exceljs';
import _ from 'lodash';
import { ISession, XCollection } from '@/ts/core';
import { getStatus, statusMap } from '../reception/status';
import { NodeType } from '@/ts/base/enum';
import { nextTick } from '@/ts/base/common/timer';
import { PageAll } from '@/ts/core/public';
import { Person } from '@/ts/core/target/person';
import pLimit from 'p-limit';
import { XReception } from '@/ts/base/schema';

export interface IReportDistribution
  extends IDistribution<model.ReportDistributionContent>,
    IReceptionProvider,
    IReceptionStatus {
  /** 持有树 */
  holder: ITreeHolder;
  /** 通过会话接收任务 */
  receive(
    session: ISession,
    nodes: schema.XReportTreeNode[],
    isAuto: Boolean,
  ): Promise<[schema.XReception[], model.ValidateErrorInfo[]]>;
  /**
   * 获取根节点
   * @param belongId 当前单位id，不传查完整树
   */
  findReportRootNode(belongId?: string): Promise<schema.XReportTreeNode[]>;
  /** 导出上报状态 */
  exportReceptionStatus(): Promise<File>;
  /** 返回一个查群私有集合的`IReceptionProvider` */
  getPrivateProvider(): IReceptionProvider;
}

export class ReportDistribution
  extends Distribution<model.ReportDistributionContent>
  implements IReportDistribution
{
  constructor(task: IDistributionTask, metadata: schema.XDistribution) {
    super(task, metadata);
    this.holder = new TreeHolder(this.data.treeId, metadata, this.target.directory);
  }
  holder: ITreeHolder;
  get data() {
    return this.metadata.content as model.ReportDistributionContent;
  }

  async autoReceive(session: ISession, nodes: schema.XReportTreeNode[]) {
    const work = await this.findWorkAuto(session);
    const limit = pLimit(20);
    const receptionColl = this.target.space.resource.receptionColl;
    const publicColl = this.target.resource.genTargetColl<schema.XReception>(
      '-' + this.target.resource.receptionColl.collName,
    );
    // 批量查询 belongId
    const belongIds = nodes.map((node) => node.belongId);
    const uniqueBelongIds = Array.from(new Set(belongIds)); // 去重
    // 批量查询所属单位信息
    const result = await kernel.queryTargetById({
      ids: uniqueBelongIds,
      page: PageAll,
    });
    const personMap: Map<string, Person> = new Map();
    if (result.success && Array.isArray(result.data?.result)) {
      result.data.result.forEach((item) => {
        const person = new Person(item);
        personMap.set(item.id, person);
      });
    }
    // 使用 map 来处理多个请求，并且控制并发数量
    const promises = nodes.map((node) =>
      limit(async () => {
        let autoUserId: string = '';
        try {
          const person = personMap.get(node.belongId); // 从缓存中获取对应的 Person 实例

          if (person) {
            const superAuth = await person.loadSuperAuth();
            if (superAuth) {
              let find = superAuth?.children.find((auth) => auth.code === 'YBSB');
              if (find) {
                const res = await kernel.queryAuthorityTargets({
                  id: find.id,
                  subId: node.belongId,
                });
                if (res.success && res.data.result) {
                  autoUserId = res.data.result[0].id;
                }
              }
            }
          }
          if (autoUserId === '') return;
          // 准备任务匹配信息
          const match = {
            taskId: this.task.id,
            period: this.period,
          } as schema.XReception;
          let reception = await receptionColl.insert({
            ...match,
            sessionId: work.metadata.shareId,
            belongId: this.task.spaceId,
            periodType: this.periodType,
            distId: this.id,
            typeName: '接收任务',
            name: `[${node.name}] - ${this.metadata.name}`,
            receiveUserId: autoUserId === '' ? this.target.userId : autoUserId,
            content: {
              type: model.TaskContentType.Report,
              directoryId: work.application.directory.directoryId,
              workId: work.metadata.primaryId ?? work.metadata.id,
              treeNode: {
                id: node.id,
                treeId: node.treeId,
                nodeType: node.nodeType,
                targetId: this.target.id,
              },
            },
          });
          if (reception) {
            await publicColl.replace(reception);
          }
        } catch (error) {
          console.error('Error during async operation for node', node.id, error);
        }
      }),
    );

    // 等待所有操作完成
    await Promise.all(promises);
  }

  async receive(session: ISession, nodes: schema.XReportTreeNode[], isAuto: Boolean) {
    const work = await this.findWork(session);
    const receptions: schema.XReception[] = [];
    const errors: Error[] = [];
    let autoUserId: string = '';
    for (const node of nodes) {
      if (isAuto) {
        // 节点所属单位
        const result = await kernel.queryTargetById({
          ids: [node.belongId],
          page: PageAll,
        });
        if (result.success && Array.isArray(result.data?.result)) {
          let person = new Person(result.data.result[0]);
          await person?.loadSuperAuth().then(async (superAuth) => {
            // 根据超级管理员权限找到用户
            superAuth?.loadMembers().then((adminAuth) => {
              autoUserId = adminAuth[0].id;
            });
          });
        } else {
          break;
        }
      }
      let match = {
        taskId: this.task.id,
        period: this.period,
      } as schema.XReception;
      const receptionColl = this.target.space.resource.receptionColl;
      const result = await receptionColl.loadSpace({
        options: { match: { ...match, 'content.treeNode.id': node.id } },
      });
      if (result.length > 0) {
        const userId = result[0].receiveUserId;
        if (userId != this.target.userId) {
          const user = this.target.user.user!.findShareById(userId)?.name || userId;
          console.warn(`节点 ${node.name} 的任务已被用户 ${user} 接收`);
        } else {
          console.warn(`任务接收 ${this.task.name} ${this.period} 已存在`);
        }
      }
      const application = work.application.metadata;
      let reception = await receptionColl.replace({
        ...(result.length > 0 && result[0]),
        ...match,
        sessionId: work.metadata.shareId,
        belongId: this.task.spaceId,
        periodType: this.periodType,
        distId: this.id,
        typeName: '接收任务',
        name: `[${node.name}] - ${this.metadata.name}`,
        receiveUserId: autoUserId === '' ? this.target.userId : autoUserId,
        content: {
          type: model.TaskContentType.Report,
          directoryId: application.directoryId,
          workId: work.metadata.primaryId ?? work.metadata.id,
          treeNode: {
            id: node.id,
            treeId: node.treeId,
            nodeType: node.nodeType,
            targetId: this.target.id,
          },
        },
      });
      if (reception) {
        receptions.push(reception);
        await receptionColl.notity({ data: reception, operate: 'replace' });

        const publicColl = this.target.resource.genTargetColl<schema.XReception>(
          '-' + this.target.resource.receptionColl.collName,
        );
        await publicColl.replace(reception);
      }
    }

    const validateInfo = errors.map((e) => {
      return {
        errorCode: 'ERROR',
        message: e.message,
        errorLevel: 'error',
      } as model.ValidateErrorInfo;
    });
    return [receptions, validateInfo] as [schema.XReception[], model.ValidateErrorInfo[]];
  }

  async findReportRootNode(belongId?: string): Promise<schema.XReportTreeNode[]> {
    const allows = [model.TaskContentType.Report, model.TaskContentType.Closing];
    if (!allows.includes(this.metadata.content.type)) {
      return [];
    }

    const options: model.LoadOptions<schema.XReportTreeNode> = {
      options: {
        match: {
          treeId: this.treeId,
        },
      },
    };

    if (!belongId) {
      Object.assign(options.options!.match!, {
        _or_: [
          // 找出parentId不存在的视为根节点
          { parentId: '' },
          { parentId: null },
          { parentId: { _exists_: false } },
        ],
      });
    } else {
      Object.assign(options.options!.match!, {
        belongId,
      });
    }

    await this.holder.loadTree();
    if (!this.holder.tree) {
      return [];
    }
    const roots = await this.holder.tree.nodeColl.loadSpace(options);
    if (roots.length == 0) {
      console.warn(`${belongId} 不在当前树形中`);
      return [];
    }

    // 尝试找出最顶级的那个汇总节点（如果有汇总）
    let root = roots[0];
    let summaryNodes = roots.filter((n) => n.nodeType == NodeType.Summary);
    if (summaryNodes.length > 0) {
      let find = summaryNodes.find((node) => {
        return node.id === this.holder.tree?.metadata.rootNodeId;
      });
      if (find) {
        root = find;
      } else {
        root = summaryNodes[0];
      }
      const others = summaryNodes.slice(1);
      for (const other of others) {
        if (root.parentId == other.id) {
          root = other;
        }
      }
    }

    return [root];
  }

  async findReportReceptions(
    nodeIds: string[],
    fromPrivate = false,
  ): Promise<Dictionary<schema.XReception | null>> {
    if (this.metadata.content.type != model.TaskContentType.Report) {
      return {};
    }

    const ret: Dictionary<schema.XReception | null> = {};

    const coll = fromPrivate
      ? this.target.resource.receptionColl
      : this.target.resource.genTargetColl<schema.XReception>(
          '-' + this.target.resource.receptionColl.collName,
        );

    let res: schema.XReception[] = [];
    const chunks = _.chunk(nodeIds, 5000);
    for (const chunk of chunks) {
      res = res.concat(
        await coll.loadSpace({
          options: {
            match: {
              'content.treeNode.id': {
                _in_: chunk,
              },
              period: this.metadata.period,
              taskId: this.metadata.taskId,
              status: 1,
            },
          },
        }),
      );
      // 该接口请求非常非常慢，等待浏览器空闲
      await nextTick();
    }

    let ids = [...nodeIds];
    for (const reception of res) {
      const nodeId = (reception.content as model.ReportStatus).treeNode.id;
      ids.splice(ids.indexOf(nodeId), 1);
      ret[nodeId] = reception;
    }
    for (const nodeId of ids) {
      ret[nodeId] = null;
    }
    return ret;
  }

  async findReportReceptionInfo(
    nodeIds: string[],
  ): Promise<Dictionary<ReportReceptionInfo | null>> {
    if (this.metadata.content.type != model.TaskContentType.Report) {
      return {};
    }

    const ret: Dictionary<ReportReceptionInfo | null> = {};

    const coll = this.target.resource.genTargetColl<schema.XReception>(
      '-' + this.target.resource.receptionColl.collName,
    );

    let res: ReportReceptionInfo[] = [];
    const chunks = _.chunk(nodeIds, 2000);
    const result = await Promise.all(
      chunks.map(async (chunk) => {
        const data = await coll.loadSpace<ReportReceptionInfo>({
          options: {
            match: {
              'content.treeNode.id': {
                _in_: chunk,
              },
              period: this.metadata.period,
              taskId: this.metadata.taskId,
            },
            project: {
              receiveUserId: 1,
              instanceId: 1,
              previousInstanceId: 1,
              isReject: 1,
              thingId: 1,
              isAutoFill: 1,

              // 简化返回内容，丢掉不需要的信息
              nodeId: '$content.treeNode.id',
            },
          },
        });
        return data;
      }),
    );
    res = result.flat(1);

    let ids = [...nodeIds];
    for (const reception of res) {
      const nodeId = reception.nodeId;
      ids.splice(ids.indexOf(nodeId), 1);
      ret[nodeId] = reception;
    }
    for (const nodeId of ids) {
      ret[nodeId] = null;
    }
    return ret;
  }

  getPrivateProvider(): IReceptionProvider {
    return {
      findReportReceptions: (nodeIds) => {
        return this.findReportReceptions(nodeIds, true);
      },
    };
  }

  async exportReceptionStatus(belongId?: string): Promise<File> {
    const roots = await this.findReportRootNode(belongId);
    if (roots.length == 0) {
      throw new Error('找不到树根节点！');
    }

    let workbook = new Workbook();
    const sheet = workbook.addWorksheet('上报状态');
    sheet.addRow(['节点名称', '节点类型', '上报状态']);

    const t = await this.holder.loadTree();
    if (t) {
      let [tree] = await t.loadDistributionTree(roots[0], this);

      function dfs(node: model.ReportTaskTreeNodeView, level = 0) {
        const indent = level > 0 ? _.repeat('　', level) : '';
        let row = [indent + node.name, node.nodeTypeName, '未接收'];

        let status = node.taskStatus || getStatus(node.reception);
        row[2] = statusMap[status].label;

        sheet.addRow(row);

        for (const child of node.children) {
          dfs(child, level + 1);
        }
      }

      for (const node of tree) {
        dfs(node);
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const fileName = `${this.metadata.period} ${this.task.name}上报状态.xlsx`;
    return new File([buffer], fileName, { type: 'application/octet-stream' });
  }
}
