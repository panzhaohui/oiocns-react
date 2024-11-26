import { FieldModel } from "@/ts/base/model";


export const taskFields = [
  {
    id: 'belongId',
    name: '审批单位',
    code: 'belongId',
    valueType: '用户型',
    remark: '审批单位',
  },
  {
    id: 'applyId',
    name: '发起单位',
    code: 'applyId',
    valueType: '用户型',
    remark: '发起单位',
  },


  {
    id: 'title',
    name: '任务标题',
    code: 'title',
    valueType: '描述型',
    remark: '任务标题',
  },
  {
    id: 'status',
    code: 'status',
    name: '审批状态',
    valueType: '选择型',
    remark: '状态',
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
    id: 'comment',
    code: 'comment',
    name: '审批意见',
    valueType: '描述型',
    remark: '审批意见',
  },
  {
    id: 'createUser',
    name: '审批人',
    code: 'createUser',
    valueType: '用户型',
    remark: '提交人',
  },
  {
    id: 'createTime',
    name: '审批时间',
    code: 'createTime',
    valueType: '时间型',
    remark: '提交时间',
  },
] as FieldModel[];