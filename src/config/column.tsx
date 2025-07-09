import React from 'react';
import { Typography } from 'antd';
import { model, schema } from '@/ts/base';
import { ProColumns } from '@ant-design/pro-components';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import { getUuid } from '@/utils/tools';

/** 人员信息列 */
export const PersonColumns: ProColumns<schema.XTarget>[] = [
  { title: '序号', valueType: 'index', width: 50 },
  {
    title: '名称',
    dataIndex: 'name',
    render: (_: any, record: schema.XTarget) => {
      return <EntityIcon entityId={record.id} showName />;
    },
  },
  { title: '账号', dataIndex: 'code' },
  { title: '手机号', dataIndex: ['team', 'code'] },
  {
    title: '座右铭',
    dataIndex: 'remark',
    render: (_: any, record: schema.XTarget) => {
      return (
        <Typography.Paragraph ellipsis={{ rows: 1, expandable: true, symbol: '更多' }}>
          {record.remark}
        </Typography.Paragraph>
      );
    },
  },
];

/** 身份信息列 */
export const IdentityColumn: ProColumns<schema.XIdentity>[] = [
  {
    title: '序号',
    valueType: 'index',
    width: 50,
  },
  {
    title: 'ID',
    dataIndex: 'id',
  },
  {
    title: '角色编号',
    dataIndex: 'code',
  },
  {
    title: '角色名称',
    dataIndex: 'name',
  },
  {
    title: '权限',
    dataIndex: 'name',
  },
  {
    title: '组织',
    dataIndex: 'shareId',
    render: (_: any, record: schema.XIdentity) => {
      return <EntityIcon entityId={record.shareId} showName />;
    },
  },
  {
    title: '备注',
    dataIndex: 'remark',
  },
];

/** 分类子项信息列 */
export const SpeciesItemColumn: ProColumns<schema.XSpeciesItem>[] = [
  // 序号下掉 影响table折叠样式
  // {
  //   title: '序号',
  //   valueType: 'index',
  //   width: 50,
  // },
  {
    title: '名称',
    dataIndex: 'name',
    key: 'name',
    width: 200,
  },
  {
    title: '编号',
    dataIndex: 'code',
    key: 'code',
    width: 200,
  },
  {
    title: '信息',
    dataIndex: 'info',
    key: 'info',
    width: 200,
  },
  {
    title: '备注',
    dataIndex: 'remark',
    key: 'remark',
    width: 150,
  },
  {
    title: '归属组织',
    dataIndex: 'belongId',
    editable: false,
    key: 'belongId',
    width: 200,
    render: (_: any, record: schema.XSpeciesItem) => {
      return <EntityIcon entityId={record.belongId} showName />;
    },
  },
  {
    title: '创建人',
    dataIndex: 'createUser',
    editable: false,
    key: 'createUser',
    width: 150,
    render: (_: any, record: schema.XSpeciesItem) => {
      return <EntityIcon entityId={record.createUser} showName />;
    },
  },
  {
    title: '创建时间',
    dataIndex: 'createTime',
    key: 'createTime',
    width: 200,
    editable: false,
  },
];

/** 人员分类 */
export const PersonTypeColumn: ProColumns<schema.XSpeciesItem>[] = [
  {
    title: '序号',
    valueType: 'index',
    width: 50,
  },
  {
    title: '头像',
    dataIndex: 'icon',
    key: 'icon',
    width: 100,
    render: (_: any, record: schema.XSpeciesItem) => {
      return <EntityIcon entityId={record.relevanceId} />;
    },
  },
  {
    title: '名称',
    dataIndex: 'name',
    key: 'name',
    width: 200,
  },
  {
    title: '手机号',
    dataIndex: 'code',
    key: 'code',
    width: 200,
  },
  {
    title: '部门编号',
    dataIndex: 'departmentCode',
    key: 'departmentCode',
    width: 200,
  },
  {
    title: '备注',
    dataIndex: 'remark',
    key: 'remark',
    width: 150,
  },
];

/** 补齐物的列 */
export const FullThingColumns = (fields: model.FieldModel[], typeName?: string) => {
  return FullEntityColumns(
    [
      {
        id: 'chainId',
        code: 'chainId',
        name: '标识',
        valueType: '描述型',
        remark: '链标识',
      },
      ...fields,
    ],
    typeName,
  );
};

/** 补齐实体的列 */
export const FullEntityColumns = (fields: model.FieldModel[], typeName?: string) => {
  let result: model.FieldModel[] = [
    {
      id: 'id',
      code: 'id',
      name: '唯一标识',
      valueType: '描述型',
      remark: '由系统生成的唯一标记,无实义.',
      options: {
        fixed: true,
        visible: fields.every((a) => a.id != 'thingId'),
      },
    } as model.FieldModel,
  ];
  if (typeName == '报表') {
    result.push({
      id: 'period',
      code: 'period',
      name: '期间',
      valueType: '描述型',
      remark: '期间',
      options: {
        fixed: true,
        visible: true,
      },
    });
  }
  [
    {
      id: 'name',
      code: 'name',
      name: '名称',
      valueType: '描述型',
      remark: '描述信息',
    },
    {
      id: 'code',
      code: 'code',
      name: '代码',
      valueType: '描述型',
      remark: '标识代码',
    },
  ].forEach((item) => {
    if (!fields.find((field) => field.id === item.id)) {
      result.push(item);
    }
  });
  result.push(...fields);
  [
    {
      id: 'belongId',
      code: 'belongId',
      name: '归属',
      valueType: '用户型',
      remark: '归属用户',
    },
    {
      id: 'createUser',
      code: 'createUser',
      name: '创建人',
      valueType: '用户型',
      remark: '创建标识的人',
    },
    {
      id: 'updateUser',
      code: 'updateUser',
      name: '变更人',
      valueType: '用户型',
      remark: '变更数据的人',
    },
    {
      id: 'createTime',
      code: 'createTime',
      name: '创建时间',
      valueType: '时间型',
      remark: '创建标识的时间',
    },
    {
      id: 'updateTime',
      code: 'updateTime',
      name: '修改时间',
      valueType: '时间型',
      remark: '最新修改时间',
    },
  ].forEach((item) => {
    if (!fields.find((field) => field.id === item.id)) {
      result.push(item);
    }
  });
  return result;
};

export const FullProperties = (typeName: string, form: schema.XForm) => {
  var propertys: schema.XProperty[] = [];
  switch (typeName) {
    case '虚拟商品':
      propertys = ProductProperties();
      break;
    case '实体商品':
      propertys = PhysicalProperties(ProductProperties());
      break;
    case '大仪商品':
      propertys = InstrumentProperties(ProductProperties());
      break;
    case '报表数据':
      propertys = ReportProperties();
      break;
    case '办事数据':
      propertys = WorkProperties();
      break;
    case '空间场地数据':
      propertys = SpeacProperties();
      break;
    case '空间上架数据':
      propertys = SpeacTimeProperties();
      break;
    case '虚拟列':
      propertys = VirtualColumn();
      break;
    case '订单同步':
      propertys = OrderSyncProperties();
      break;
    default:
      propertys = [];
      break;
  }
  return propertys.map((a) => {
    return {
      ...a,
      createTime: form.createTime,
      updateTime: form.updateTime,
      createUser: form.createUser,
      updateUser: form.updateUser,
      version: form.version,
    };
  });
};

/** 订单同步属性 */
export const OrderSyncProperties = () => {
  return [
    {
      id: 'orderNumber',
      name: '订单编号',
      code: 'orderNumber',
      valueType: '描述型',
      remark: '订单编号',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'mallName',
      name: '商城名称',
      code: 'mallName',
      valueType: '描述型',
      remark: '商城名称',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'mallId',
      name: '商城ID',
      code: 'mallId',
      valueType: '描述型',
      remark: '商城ID',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'platform',
      name: '平台方',
      code: 'platform',
      valueType: '描述型',
      remark: '平台方',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'groupId',
      name: '集群ID',
      code: 'groupId',
      valueType: '描述型',
      remark: '集群ID',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'seller',
      name: '卖方单位ID',
      code: 'seller',
      valueType: '描述型',
      remark: '卖方单位ID',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'sellerName',
      name: '卖方单位名称',
      code: 'sellerName',
      valueType: '描述型',
      remark: '卖方单位名称',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'buyer',
      name: '买方单位ID',
      code: 'buyer',
      valueType: '描述型',
      remark: '买方单位ID',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'buyerName',
      name: '买方单位名称',
      code: 'buyerName',
      valueType: '描述型',
      remark: '买方单位名称',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'actualPaidPrice',
      name: '实付价',
      code: 'actualPaidPrice',
      valueType: '货币型',
      remark: '实付价',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'originalPrice',
      name: '原价',
      code: 'originalPrice',
      valueType: '货币型',
      remark: '原价',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'discountAmount',
      name: '优惠金额',
      code: 'discountAmount',
      valueType: '货币型',
      remark: '优惠金额',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'discount',
      name: '商品折扣',
      code: 'discount',
      valueType: '数值型',
      remark: '商品折扣',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'totalCount',
      name: '商品总数',
      code: 'totalCount',
      valueType: '数值型',
      remark: '商品总数',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'pendingCount',
      name: '待处理数量',
      code: 'pendingCount',
      valueType: '数值型',
      remark: '待处理数量',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'totalPrice',
      name: '实付金额',
      code: 'totalPrice',
      valueType: '数值型',
      remark: '实付金额',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'itemList',
      name: '商品集合',
      code: 'itemList',
      valueType: '描述型',
      remark: '商品集合',
      options: {
        visible: false,
        isRequired: false,
      },
    },
    {
      id: 'orderStatus',
      name: '订单状态',
      code: 'orderStatus',
      valueType: '选择型',
      remark: '订单状态',
      options: {
        isRequired: false,
      },
      lookups: [
        {
          id: 0,
          text: '处理中',
          value: 'PROCESSING',
        },
        {
          id: 1,
          text: '待支付',
          value: 'PENDING_PAYMENT',
        },
        {
          id: 2,
          text: '已支付',
          value: 'PAID',
        },
        {
          id: 3,
          text: '待发货',
          value: 'PENDING_SHIPMENT',
        },
        {
          id: 4,
          text: '已发货',
          value: 'SHIPPED',
        },
        {
          id: 5,
          text: '已完成',
          value: 'COMPLETED',
        },
        {
          id: 6,
          text: '已取消',
          value: 'CANCELLED',
        },
        {
          id: 7,
          text: '已退货',
          value: 'RETURNED',
        },
        {
          id: 8,
          text: '申请退货',
          value: 'RETURN_REQUESTED',
        },
        {
          id: 9,
          text: '已退款',
          value: 'REFUNDED',
        },
      ],
    },
    {
      id: 'orderTime',
      name: '下单时间',
      code: 'orderTime',
      valueType: '时间型',
      remark: '下单时间',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'paymentMethod',
      name: '支付方式',
      code: 'paymentMethod',
      valueType: '选择型',
      remark: '支付方式',
      options: {
        isRequired: false,
      },
      lookups: [
        {
          id: 1,
          text: '支付宝',
          value: 'ALIPAY',
        },
        {
          id: 2,
          text: '微信支付',
          value: 'WECHAT_PAY',
        },
        {
          id: 3,
          text: '银行转账',
          value: 'BANK_TRANSFER',
        },
        {
          id: 4,
          text: '信用卡',
          value: 'CREDIT_CARD',
        },
        {
          id: 5,
          text: '货到付款',
          value: 'COD',
        },
        {
          id: 6,
          text: '数字人民币',
          value: 'DIGITAL_YUAN',
        },
      ],
    },
    {
      id: 'transactionId',
      name: '支付交易编号',
      code: 'transactionId',
      valueType: '描述型',
      remark: '支付交易编号',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'paymentTime',
      name: '支付时间',
      code: 'paymentTime',
      valueType: '时间型',
      remark: '支付时间',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'buyerUserId',
      name: '购买用户ID',
      code: 'buyerUserId',
      valueType: '描述型',
      remark: '购买用户ID',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'buyerUserName',
      name: '购买用户名称',
      code: 'buyerUserName',
      valueType: '描述型',
      remark: '购买用户名称',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'recipientName',
      name: '收货人姓名',
      code: 'recipientName',
      valueType: '描述型',
      remark: '收货人姓名',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'recipientPhone',
      name: '收货人电话',
      code: 'recipientPhone',
      valueType: '描述型',
      remark: '收货人电话',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'deliveryAddress',
      name: '收货地址',
      code: 'deliveryAddress',
      valueType: '描述型',
      remark: '收货地址',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'buyerRemarks',
      name: '下单方留言',
      code: 'buyerRemarks',
      valueType: '描述型',
      remark: '下单方留言',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'createUser',
      code: 'createUser',
      name: '创建人',
      valueType: '用户型',
      remark: '创建标识的人',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'updateUser',
      code: 'updateUser',
      name: '变更人',
      valueType: '用户型',
      remark: '变更数据的人',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'createdTime',
      name: '创建时间',
      code: 'createdTime',
      valueType: '时间型',
      remark: '创建时间',
      options: {
        isRequired: false,
      },
    },
    {
      id: 'updatedTime',
      name: '更新时间',
      code: 'updatedTime',
      valueType: '时间型',
      remark: '更新时间',
      options: {
        isRequired: false,
      },
    },
  ] as schema.XProperty[];
};

export const PhysicalProperties = (props: schema.XProperty[]) => {
  return [
    {
      id: 'images',
      name: '缩略图',
      code: 'images',
      valueType: '附件型',
      remark: '缩略图',
    },
    {
      id: 'count',
      name: '实体商品数量',
      code: 'count',
      valueType: '数值型',
      remark: '实体商品数量',
    },
    ...props,
  ] as schema.XProperty[];
};
export const InstrumentProperties = (props: schema.XProperty[]) => {
  return [
    {
      id: 'images',
      name: '缩略图',
      code: 'images',
      valueType: '附件型',
      remark: '缩略图',
    },
    {
      id: 'count',
      name: '实体商品数量',
      code: 'count',
      valueType: '数值型',
      remark: '实体商品数量',
    },
    {
      id: 'timeArray',
      name: '时间段',
      code: 'timeArray',
      valueType: '时间段型',
      remark: '时间段',
    },
    ...props,
  ] as schema.XProperty[];
};
/** 商品属性 */
const ProductProperties = () => {
  return [
    {
      id: 'icons',
      name: '图标组',
      code: 'icons',
      valueType: '附件型',
      remark: '图标组',
    },
    {
      id: 'title',
      name: '商品名称',
      code: 'title',
      valueType: '描述型',
      remark: '商品名称',
    },
    {
      id: 'typeName',
      name: '商品类型',
      code: 'typeName',
      valueType: '描述型',
      remark: '商品类型',
    },
    {
      id: 'mode',
      name: '模式（共享、交易）',
      code: 'mode',
      valueType: '描述型',
      remark: '模式（共享、交易）',
    },
    {
      id: 'brand',
      name: '品牌',
      code: 'brand',
      valueType: '描述型',
      remark: '品牌',
    },
    {
      id: 'price',
      name: '商品价格',
      code: 'price',
      valueType: '数值型',
      remark: '商品价格',
    },
    {
      id: 'supplier',
      code: 'supplier',
      name: '供给方',
      valueType: '用户型',
      remark: '供给方',
    },
    {
      id: 'remark',
      name: '商品描述',
      code: 'remark',
      valueType: '描述型',
      remark: '商品描述',
    },
    {
      id: 'status',
      name: '商品状态',
      code: 'status',
      valueType: '描述型',
      remark: '商品状态',
    },
    {
      id: 'introduceInfo',
      name: '商品概括',
      code: 'introduceInfo',
      valueType: '描述型',
      remark: '商品概括',
    },
    {
      id: 'isMultiple',
      name: '是否能购买多件',
      code: 'isMultiple',
      valueType: '描述型',
      remark: '是否能购买多件',
    },
    {
      id: 'purchaseQuantity',
      name: '购买数量',
      code: 'purchaseQuantity',
      valueType: '数值型',
      remark: '购买数量',
    },
    {
      id: 'pendingCount',
      name: '待处理数量',
      code: 'pendingCount',
      valueType: '数值型',
      remark: '待处理数量',
    },
    {
      id: 'useInfo',
      name: '功能介绍',
      code: 'useInfo',
      valueType: '描述型',
      remark: '功能介绍',
    },
    {
      id: 'introduceImage',
      name: '商品概括图',
      code: 'introduceImage',
      valueType: '附件型',
      remark: '商品概括图',
    },
    {
      id: 'useInfoImage',
      name: '功能介绍图',
      code: 'useInfoImage',
      valueType: '附件型',
      remark: '功能介绍图',
    },
    {
      id: 'latitudeAndLongitude',
      name: '经纬度',
      code: 'latitudeAndLongitude',
      valueType: '地图型',
      remark: '经纬度',
    },
  ] as schema.XProperty[];
};
/** 报表属性 */
const ReportProperties = () => {
  return [
    {
      id: 'period',
      name: '期间',
      code: 'period',
      valueType: '描述型',
      remark: '期间',
    },
  ] as schema.XProperty[];
};
/** 办事属性 */
const WorkProperties = () => {
  return [
    {
      id: 'title',
      name: '标题',
      code: 'title',
      valueType: '描述型',
      remark: '标题',
    },
    {
      id: 'defineId',
      name: '办事名称',
      code: 'defineId',
      valueType: '办事流程',
      remark: '办事流程',
    },
    {
      id: 'status',
      code: 'status',
      name: '状态',
      valueType: '选择型',
      remark: '状态',
      options: {
        visible: true,
      },
      /** 字典(字典项/分类项) */
      lookups: [
        {
          id: 1,
          text: '审核中',
          value: 1,
        },
        {
          id: 100,
          text: '通过',
          value: 100,
        },
        {
          id: '200',
          text: '驳回',
          value: 200,
        },
        {
          id: '240',
          text: '流程重置',
          value: 240,
        },
      ],
    },
    {
      id: 'content',
      code: 'content',
      name: '摘要',
      valueType: '描述型',
      remark: '摘要',
      options: {
        visible: true,
      },
    },
    {
      id: 'remark',
      code: 'remark',
      name: '备注',
      valueType: '描述型',
      remark: '备注',
      options: {
        visible: true,
      },
    },
    {
      id: 'createUser',
      name: '提交人',
      code: 'createUser',
      valueType: '用户型',
      remark: '提交人',
    },
    {
      id: 'createTime',
      name: '提交时间',
      code: 'createTime',
      valueType: '时间型',
      remark: '提交时间',
    },
    {
      id: 'updateTime',
      name: '更新时间',
      code: 'updateTime',
      valueType: '时间型',
      remark: '更新时间',
    },
  ] as schema.XProperty[];
};
const SpeacProperties = () => {
  return [
    {
      id: 'title',
      name: '场地名称',
      code: 'title',
      valueType: '描述型',
      remark: '上架名称',
    },
    {
      id: 'latitudeAndLongitude',
      name: '经纬度',
      code: 'latitudeAndLongitude',
      valueType: '地图型',
      remark: '经纬度',
    },
    {
      id: 'images',
      name: '缩略图',
      code: 'images',
      valueType: '附件型',
      remark: '缩略图',
    },
    {
      id: 'introduceInfo',
      name: '商品概括',
      code: 'introduceInfo',
      valueType: '描述型',
      remark: '商品概括',
    },
    {
      id: 'useInfo',
      name: '功能介绍',
      code: 'useInfo',
      valueType: '描述型',
      remark: '功能介绍',
    },
    {
      id: 'introduceImage',
      name: '商品概括图',
      code: 'introduceImage',
      valueType: '附件型',
      remark: '商品概括图',
    },
    {
      id: 'useInfoImage',
      name: '功能介绍图',
      code: 'useInfoImage',
      valueType: '附件型',
      remark: '功能介绍图',
    },
    {
      id: 'paymentMethod',
      name: '付款方式',
      code: 'paymentMethod',
      valueType: '描述型',
      remark: '付款方式',
    },
    {
      id: 'paymentInformation',
      name: '付款信息',
      code: 'paymentInformation',
      valueType: '附件型',
      remark: '付款信息',
    },
  ] as schema.XProperty[];
};
const SpeacTimeProperties = () => {
  return [
    {
      id: 'price',
      name: '场地价格',
      code: 'price',
      valueType: '数值型',
      remark: '场地价格',
    },
    {
      id: 'startHours',
      name: '开始时间',
      code: 'startHours',
      valueType: '时间型',
      remark: '开始时间',
    },
    {
      id: 'endHours',
      name: '结束时间',
      code: 'endHours',
      valueType: '时间型',
      remark: '结束时间',
    },
    {
      id: 'openingHoursImage',
      name: '开放时间介绍图',
      code: 'openingHoursImage',
      valueType: '附件型',
      remark: '开放时间介绍图',
    },
    {
      id: 'fieldId',
      name: '场地属性ID',
      code: 'fieldId',
      valueType: '描述型',
      remark: '场地属性ID',
    },
    {
      id: 'remarks',
      name: '备注信息',
      code: 'remarks',
      valueType: '描述型',
      remark: '备注信息',
    },
    {
      id: 'mode',
      name: '模式（空间共享）',
      code: 'mode',
      valueType: '描述型',
      remark: '模式（空间共享）',
    },
  ] as schema.XProperty[];
};
const VirtualColumn = () => {
  return [
    {
      id: 'virtualColumn' + getUuid(),
      name: '虚拟列',
      code: getUuid(),
      valueType: '描述型',
      remark: '虚拟列',
    },
  ] as schema.XProperty[];
};
