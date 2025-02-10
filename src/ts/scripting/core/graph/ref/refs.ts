import { NodeCalcRule, NodeCodeRule } from '@/ts/base/model';

export type FormRefType = 'attribute' | 'user-param' | 'form';
export type ReportRefType = 'property' | 'report-cell' | 'report-range' | 'report-float-column';
export type RefType = FormRefType | ReportRefType | 'calc-rule' | 'code-rule';

export interface NodeRefBase<T extends RefType> {
  type: T;
  formId: string;
  name: string;
  label?: string;
}

export interface AttributeRef extends NodeRefBase<'attribute'> {
  attrId: string;
}

export interface CalcRuleRef extends NodeRefBase<'calc-rule'> {
  rule: NodeCalcRule;
}
export interface CodeRuleRef extends NodeRefBase<'code-rule'> {
  rule: NodeCodeRule;
}

export interface PropertyRef extends NodeRefBase<'property'> {
  propId: string;
}

export interface ReportCellRef extends NodeRefBase<'report-cell'> {
  cell: string;
  sheet: string;
}
export interface ReportRangeRef extends NodeRefBase<'report-range'> {
  from: string;
  to: string;
  sheet: string;
}
export interface ReportFloatColumnRef extends NodeRefBase<'report-float-column'> {
  floatRow: string;
  column: string;
  sheet: string;
  inline: boolean;
}

export interface FormRef extends NodeRefBase<'form'> {
  formId: string;
}

export type NodeRef =
  | PropertyRef
  | AttributeRef
  | ReportCellRef
  | ReportRangeRef
  | ReportFloatColumnRef
  | CalcRuleRef
  | CodeRuleRef
  | FormRef;
