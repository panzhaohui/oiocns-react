export enum ReportTreeNodeTypes {
  // 单户（本级）类节点 0
  /** 实体本级节点 */
  'Normal' = '单户表',
  /** 虚拟单户节点 */
  'VirtualUnit' = '虚拟单位表',
  /** 外部单位节点，境外企业，在系统中不存在或者已注销 */
  'ExternalUnit' = '外部单位表',

  // 汇总（合并）类节点 1
  /** 合并节点（财务树） */
  'Merge' = '集团合并表',
  /** 汇总节点（汇总树） */
  'Summary' = '汇总表',
  /** 完全（虚拟）汇总节点 */
  'FullSummary' = '完全汇总表',
  /** 针对涉密或其他因素，对一家单位单独开设的可填写汇总表 */
  'SingleSummary' = '单独汇总表',

  // 调整（差额）类节点 2
  /** 集团差额节点 */
  'Balance' = '集团差额表',
  /** 汇总调整节点 */
  'SummaryAdjust' = '汇总调整表',
}

// 节点类型
export enum NodeType {
  // 单户
  'Normal' = 0,
  // 汇总
  'Summary' = 1,
  // 差额
  'Balance' = 2,
}

export enum ReportTreeTypes {
  /** 普通树形 */
  'Normal' = 1,
  /** 汇总树形 */
  'Summary' = 2,
  /** 财务合并树形，带差额表 */
  'Financial' = 3,
}

export enum PeriodType {
  'Year' = '年',
  'Quarter' = '季度',
  'Month' = '月',
  'Week' = '周',
  'Day' = '日',
  'Once' = '一次',
  'Any' = '不定时',
  'Inventory' = '清查盘点',
  'PropertyInventory' = '房产清查',
  'RevitalizeReports' = '盘活报表',

}

/** 视图类型 */
export enum ViewType {
  Form = '表单',
  Chart = '图表',
  Report = '报表',
  Total = '总账',
  Summary = '汇总',
}

// 报表类型
export enum ReportType {
  // 单户表
  'Normal',
  // 汇总表
  'Summary',
}

/** 任务接收类型 */
export enum ReceptionType {
  Distribution = '分发任务',
  FillOut = '接收任务',
}

/** 分发任务类型 */
export enum AssignType {
  // 全部分发
  ALL = 'all',
  // 逐级分发
  STEP = 'step',
}

/** 分发任务状态 */
export enum AssignStatusType {
  // 未接收
  EMPTY = 'empty',
  // 已接收
  RECEIVED = 'received',
  // 已分发
  ASSIGNED = 'assigned',
  // 已上报
  SUBMITTED = 'submitted',
  // 已退回
  REJECTED = 'rejected',
  // 已完结
  FINISHED = 'finished',
  // 已变更
  CHANGED = 'changed',
}

export enum OrderStatus {
    PROCESSING = '处理中',
    PENDING_PAYMENT = '待支付',
    PAID = '已支付',
    PENDING_SHIPMENT = '待发货',
    SHIPPED = '已发货',
    COMPLETED = '已完成',
    CANCELLED = '已取消',
    RETURNED = '已退货',
    RETURN_REQUESTED = '申请退货',
    REFUNDED = '已退款'
}

export const orderStatusMap: { [key: string]: string } = Object.fromEntries(
    Object.entries(OrderStatus).map(([key, value]) => [value, key])
);


/** 关系类型 */
export enum RelationType {
  // 成员关系
  MEMBER = 'member',
  // 客户关系   
  CUSTOMER = 'customer',
  // 不区分关系
  ALL = 'all',
}

export enum GroupLoadType {
  // 加入
  JOINED = '加入',
  // 上级
  PARENT = '上级',
  // 子级
  CHILD = '子级',
}