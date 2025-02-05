import { XCells, XFloatRowsInfo, XSheet } from "@/ts/base/schema";
import { RefGraph } from "..";
import { NodeRef, ReportFloatColumnRef } from "../ref/refs";
import { GraphNodeBase } from "./GraphNodeBase";
import { IFormDataHost } from "../../types/service";
import { getSubData } from "@/components/DataStandard/NewReportForm/Utils";

export default class ReportFloatColumnRefNode extends GraphNodeBase<'report-float-column'> {
  get name() {
    return `${this.ref.floatRow}$${this.ref.column}`;
  }
  get label() {
    return `[浮动行列] ${this.ref.sheet} ${this.name}`;
  }

  refs: NodeRef[] = [];
  
  get value() {
    const form = this.model.formData.primary[this.ref.formId] || {};
    const data = getSubData(this.floatRow, form);
    return data.map(d => d[this.ref.column]);
  }
  set value(_: any) {
    throw new Error('无法修改浮动行列引用');
  }

  readonly ref: ReportFloatColumnRef;
  readonly model: IFormDataHost;
  readonly graph: RefGraph;

  readonly floatRowKey: string;
  readonly floatRow: XFloatRowsInfo;
  readonly formId: string;
  needCalculate = false;
  expression = '';

  constructor(ref: ReportFloatColumnRef, graph: RefGraph, model: IFormDataHost) {
    super('report-float-column');
    this.ref = ref;
    this.model = model;
    this.graph = graph;

    const sheet = graph.service.formInfo[ref.sheet];
    if (!sheet || sheet.typeName !== '工作表') {
      throw new ReferenceError(`表 ${ref.sheet} 不存在！`);
    }

    const floatRows = sheet.form.sheetConfig.floatRowsSetting || [];
    const floatRow = floatRows.find(f => f.floatRowCode == ref.floatRow);
    if (!floatRow) {
      throw new ReferenceError(`浮动行 ${ref.floatRow} 不存在！`);
    }


    this.floatRowKey = floatRow.attributeId!;
    this.floatRow = floatRow;
    this.formId = sheet.reportId!;
    
    this.parseRef();
  }

  protected parseRef() {

  }
}