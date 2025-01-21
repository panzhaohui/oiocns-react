import WorkFormService from '../core/services/WorkFormService';
import FormulaParser, { CellReference, DepParser, FormulaError } from 'fast-formula-parser';
import ReportCellRefNode from '../core/graph/node/ReportCellRefNode';
import { cellToCoord1Base, coordToCell1Base } from '../core/util/report';
import _ from 'lodash';

export default class ExcelFormulaContext {
  readonly service: WorkFormService;
  private static parser = new DepParser({});

  constructor(service: WorkFormService) {
    this.service = service;
  }

  static normalize(formula: string) {
    formula = formula.trim();
    if (formula.startsWith('=')) {
      console.warn('公式不要以=开头', formula);
      formula = formula.slice(1);
    }
    formula = formula
      .replaceAll(/!==?/g, "<>")
      .replaceAll(/===?/g, "=");

    return formula;
  }

  static parseRefs(formula: string, cell: Required<CellReference>) {
    formula = ExcelFormulaContext.normalize(formula);
    return this.parser.parse(formula, cell);
  }

  evalComputedCell<T>(cell: ReportCellRefNode, context: Dictionary<any> = {}): T {
    const fullContext = Object.assign(this.service.fns.resolve(), context);
    const functionPairs = Object.entries(fullContext)
      .filter(([_, value]) => typeof value === 'function');
    const fns = Object.fromEntries(
      functionPairs.map(([key, value]) => [
        // fast-formula-parser要求函数名大写
        key.toUpperCase(), 
        // fast-formula-parser会调整参数的格式
        (...args: { value: any }[]) => value(...args.map(a => a.value)),
      ]),
    );
    const ctx = _.omit(fullContext, functionPairs.map(p => p[0]));
    
    const ret = this.evalCellFormula(cell, fns, ctx);
    if (ret instanceof FormulaError) {
      throw ret;
    }
    return ret as T;
  }

  private evalCellFormula<T>(
    cell: ReportCellRefNode,
    fns: Dictionary<AnyFunction> = {},
    data: Dictionary<any> = {},
  ): T {
    const evaluater = new FormulaParser({
      functions: fns,
      onCell: (ref) => {
        let sheet = data;
        if (ref.sheet && ref.sheet != cell.sheet.code) {
          sheet = data[ref.sheet] || {};
        }

        return sheet[ref.address];
      },
      onRange: (ref) => {
        let sheet = data;
        if (ref.sheet && ref.sheet != cell.sheet.code) {
          sheet = data[ref.sheet] || {};
        }

        const name = `${coordToCell1Base(ref.from)}:${coordToCell1Base(ref.to)}`;
        return sheet[name] || [];
      },
    });

    const formula = ExcelFormulaContext.normalize(cell.expression);
    return evaluater.parse(formula, cellToCoord1Base(cell.ref.cell), true);
  }
}
