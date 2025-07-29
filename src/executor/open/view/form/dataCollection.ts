import { schema } from '@/ts/base';
import { ITarget, IView, XCollection } from '@/ts/core';
import { message, Modal } from 'antd';
import dayjs from 'dayjs';
import { Workbook } from 'exceljs';

interface LoadOptions {
  filter: any[];
  options: { match: Record<string, any> };
  userData: any[];
}

interface Msg {
  total: number;
  success: number;
  fail: number;
  dataTotal: number;
  currentName: string;
  maxUnits: number;
}

interface FailedUnit {
  name: string;
  totalCount: number;
  count: number;
  errorCount: number;
  errorMsg: string;
}

export interface configType {
  collName: string; //数据存放位置
  batchSize: number; //批量大小
  selectedCompany?: string[]; // 选中的单位id
}

type RedordType = {
  id: string; //集群id _ 视图id
  name: string;
  groupName: string;
  groupId: string;
  viewName: string;
  viewId: string;
  recordTime: string; //记录时间
} & schema.Xbase;
export class DataCollection {
  private static instance: DataCollection | null = null;
  private members: schema.XTarget[] = [];
  private loadInfos: Map<string, FailedUnit> = new Map([]);
  private lastId: string = '';
  private isRunning: boolean = false;
  private maxUnits: number = 0;
  private dataTime: string;
  //主要数据存储
  private summaryColl: XCollection<schema.Xbase> | null = null;
  // 存放同步记录
  private publicRecordColl: XCollection<RedordType>;
  // 获取单位卡片信息
  private thingsColl: XCollection<schema.Xbase>;
  private recordData: RedordType | null = null;

  private currentUnit: schema.XTarget | null = null;
  dataTotal: number = 0;
  nullCount: number = 0;
  successCount: number = 0;

  stop: boolean = false;
  config: configType = {
    collName: '',
    batchSize: 1000,
    selectedCompany: [],
  };

  constructor(
    private group: ITarget,
    private view: IView,
    private handler: 'form' | 'xlsx' = 'form',
  ) {
    this.dataTime = dayjs().format('YYYY-MM-DD HH:mm:00');
    this.publicRecordColl = this.group.directory.resource.genColl('-group-record');
    this.thingsColl = this.group.directory.resource.genColl('_system-things');
    if (DataCollection.instance) {
      return DataCollection.instance;
    }
    DataCollection.instance = this;
    this.getBeforeRecord();
  }
  get thingCollName() {
    return this.view.metadata.collName || '_system-things';
  }
  get groupCollName() {
    return this.thingCollName.endsWith('-group')
      ? this.thingCollName
      : this.thingCollName + '-group';
  }
  get recordId() {
    return this.group.id + '_' + this.view.id;
  }
  get currentRecord(): any {
    return {
      name: '数据同步记录',
      id: this.group.id + '_' + this.view.id, //集群id _ 视图id
      createUserName: this.group.user.name,
      groupName: this.group.name,
      groupId: this.group.id,
      viewName: this.view.name,
      viewId: this.view.id,
      recordTime: this.dataTime, //记录同步时间
      status: 200,
    };
  }
  //TODO: 支持增量 更新
  // 获取上次同步记录 时间
  async getBeforeRecord() {
    const record = await this.publicRecordColl.find([this.recordId]);
    if (record.length) {
      console.log('record', record);
      this.recordData = record[0];
    }
  }
  initConfig(config: configType) {
    this.config = config;
    const collName = config.collName || this.groupCollName;
    this.summaryColl = this.view.directory.resource.genColl(collName);
  }

  public async start(): Promise<any> {
    if (this.thingCollName.endsWith('-group')) {
      message.warning('当前视图为汇总视图，请切换到其他视图');
      return;
    }
    if (this.isRunning) {
      message.warning('任务进行中');
      return;
    }
    if (!(await this.validateMembers())) {
      console.error('校验失败');
      return;
    }

    const loadOptions = this.prepareLoadOptions();
    if (!loadOptions.filter.length) {
      message.warning('当前视图暂无查询条件，请处理后重试');
      return;
    }

    const msg: Msg = this.initializeMessage();
    this.stop = false;
    for (const member of this.members) {
      if (!this.isRunning || this.stop) {
        return message.warn({ content: '任务已取消', key: 'xxx' });
      }
      message.loading({
        content: `${member.name}`,
        key: 'xxx',
        duration: 0,
        onClick: () => this.confirmCancellation(msg),
      });
      this.currentUnit = member;
      console.log('进行单位:', member.name);
      await this.processMember(member, msg, loadOptions);
      // this.stop = true;
    }

    this.isRunning = false;
    //记录本次完成的 更新时间
    this.publicRecordColl.replace(this.currentRecord);
    this.exportReport();
    this.displaySummary(msg);
  }

  private initializeMessage(): Msg {
    return {
      total: 0,
      success: 0,
      fail: 0,
      dataTotal: 0,
      currentName: '',
      maxUnits: this.maxUnits,
    };
  }

  private prepareLoadOptions(): LoadOptions {
    return {
      filter: this.view.parseFilter([]),
      options: { match: {} },
      userData: [],
    };
  }

  private async validateMembers(): Promise<boolean> {
    message.warning('数据校验...请等待');
    if (this.group.memberCount > 1000) throw new Error('单位数量超过1000');
    message.info({
      content: '正在获取成员单位信息,应有 ' + this.group.memberCount + ' 个',
      key: 'xxx',
      duration: 0,
    });
    const res = await this.group.getPartMembers(0, 1000);
    message.info({
      content: '已获取单位信息:' + res.total + '个单位',
      key: 'xxx',
      duration: 3,
    });
    console.log('获取单位个数', res.total);

    if (res.total === 0) throw new Error('单位数量为0');
    this.maxUnits = res.total;
    this.members = res.result;
    this.isRunning = true;
    return true;
  }

  private async processMember(
    item: schema.XTarget,
    msg: Msg,
    loadOptions: LoadOptions,
  ): Promise<void> {
    this.isRunning = true;
    this.lastId = '';
    msg.currentName = item.name;
    msg.total++;

    let totalCount = 0;
    let count = 0;
    let continueLoading = true;

    while (continueLoading) {
      if (!this.isRunning || this.stop) {
        return;
      }

      const params = this.createParams(item, loadOptions);
      const result = await this.view.loadThing(params);
      if (this.handleLoadResult(result, item, msg)) break;
      if (result.success && result.data.length === 0 && !this.lastId) {
        this.handleLoadingProgress(msg, totalCount, count);
        this.recordCollection(item, '暂无数据');
      }
      msg.success++;
      if (!Array.isArray(result.data) || !result.data.length) break;

      this.lastId = result.data.at(-1)!.id;
      msg.dataTotal += result.data.length;
      count += result.data.length;
      if (params.requireTotalCount) {
        this.dataTotal += result.totalCount;
        totalCount = result.totalCount;
      }

      this.handleLoadingProgress(msg, totalCount, count);
      await this.writeData(result.data);
    }
    if (this.loadInfos.has(item.id)) {
      const info = this.loadInfos.get(item.id);
      this.loadInfos.set(item.id, { ...info, totalCount, count } as any);
    } else {
      this.loadInfos.set(item.id, { ...item, totalCount, count } as any);
    }
  }

  private handleLoadResult(result: any, item: schema.XTarget, msg: Msg): boolean {
    if (!result.success) {
      msg.fail++;
      this.recordCollection(item, result.msg);
      return true;
    }
    return false;
  }

  private recordCollection(item: schema.XTarget, errorMsg: string): void {
    const found = this.loadInfos.get(item.id);
    if (found) {
      found.errorCount++;
      this.loadInfos.set(item.id, {
        ...found,
        errorMsg,
        errorCount: found.errorCount + 1,
      });
    } else {
      this.loadInfos.set(item.id, {
        name: item.name,
        errorCount: 1,
        errorMsg,
        totalCount: 0,
        count: 0,
      });
    }
  }

  private createParams(item: schema.XTarget, loadOptions: LoadOptions): any {
    let params: any = {
      extraReations: item.id,
      ...loadOptions,
      options: {
        match: {
          isDeleted: false,
          belongId: item.id,
        },
      },
      requireTotalCount: true,
      take: 5,
      skip: 0,
      sort: [{ desc: false, selector: 'id' }],
    };

    if (this.lastId) {
      params.options.match['id'] = { _gt_: this.lastId };
      params.take = this.config.batchSize;
      params.requireTotalCount = false;
    }

    return params;
  }

  private async writeData(data: schema.XThing[]): Promise<void> {
    if (!data.length || !this.summaryColl) return;
    let insertData = data.map((item) => {
      let obj: any = {
        ...item,
        name: this.group.name,
        isDeleted: false,
        _dataTime: this.dataTime,
        _dataFlag: this.view.id,
      };
      return obj;
    });
    await this.summaryColl.replaceMany(insertData);
    this.successCount += insertData.length;
  }

  async loadFullData(datas: any[]): Promise<void> {
    const ids = datas.map((item) => item.id);
    const res = await this.thingsColl.loadResult({
      extraReations: this.currentUnit!.id,
      options: {
        match: {
          id: { _in_: ids },
        },
        project: {
          labels: 0,
          archives: 0,
        },
      },
      requireTotalCount: false,
      sort: [{ desc: false, selector: 'id' }],
    });
    if (res.success) {
      let allDatas = res.data;
      datas.forEach((item) => {
        const found = allDatas.find((v: any) => v.id === item.id);
        if (found) {
          item = { ...found, ...item };
        }
        allDatas = allDatas.filter((v: any) => v.id !== item.id);
      });
    }
  }
  private handleLoadingProgress(msg: Msg, totalCount: number, count: number): void {
    const percentage = totalCount ? Math.round((count / totalCount) * 100) : 0;
    message.loading({
      content: `(${msg.total} /${msg.maxUnits}) - ${count}  数据处理中`,
      key: 'xxx',
      duration: 0,
      onClick: () => this.confirmCancellation(msg),
    });
    console.log(
      `(${msg.total} /${msg.maxUnits}) --  ${count} / ${totalCount} -- ${percentage} % ${msg.currentName} `,
    );
  }

  private confirmCancellation(msg: Msg): void {
    Modal.confirm({
      title: ` 处理中... (${msg.total} /${msg.maxUnits}) 是否终止？`,
      onOk: () => {
        this.isRunning = false;
        this.stop = true;
        message.destroy();
      },
    });
  }

  private displaySummary(msg: Msg): void {
    message.success({
      content: `共${msg.total}个单位，成功${msg.total - msg.fail}个，失败${msg.fail}个`,
      key: 'xxx',
      duration: 3,
    });
  }

  private exportReport(): void {
    const workbook = new Workbook();
    const worksheet = workbook.addWorksheet(`${this.group.name}_${this.view.name}`);
    const titleRow = worksheet.addRow([
      '单位名称',
      '总数量',
      '成功数量',
      '异常信息',
      '失败次数',
    ]);
    titleRow.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = { bold: true, size: 13 };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9D9D9' } };
      // 设置宽度width
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };
    });
    // 添加数据行并根据失败次数设置颜色
    Array.from(this.loadInfos.values()).forEach(
      ({ name, totalCount, count, errorMsg, errorCount }) => {
        const row = worksheet.addRow([name, totalCount, count, errorMsg, errorCount]);
        if (errorCount >= 0) {
          row.eachCell((cell) => {
            cell.fill = {
              type: 'pattern',
              pattern: 'solid',
              fgColor: { argb: errorMsg !== '暂无数据' ? 'ff5252' : 'ffeeee' },
            };
          });
        }
      },
    );
    worksheet.getColumn(1).width = 40;
    workbook.xlsx.writeBuffer().then((buffer) => {
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${this.view.name}_汇总报告__${dayjs().format('MM-DD_HH:mm')}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  }
}
