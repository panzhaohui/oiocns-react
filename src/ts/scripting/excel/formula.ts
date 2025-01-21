import WorkFormService from '../core/services/WorkFormService';
import FormulaParser, { CellReference, DepParser } from 'fast-formula-parser';
import ReportCellRefNode from '../core/graph/node/ReportCellRefNode';
import { cellToCoord1Base, coordToCell1Base } from '../core/util/report';
import _ from 'lodash';

export default class ExcelFormulaContext {
  readonly service: WorkFormService;
  private static parser = new DepParser({});

  constructor(service: WorkFormService) {
    this.service = service;
  }

  static parseRefs(formula: string, cell: Required<CellReference>) {
    formula = formula.trim();
    if (formula.startsWith('=')) {
      console.warn('公式不要以=开头', formula);
      formula = formula.slice(1);
    }

    return this.parser.parse(formula, cell);
  }

  evalComputedCell<T>(cell: ReportCellRefNode, context: Dictionary<any> = {}): T {
    const fullContext = Object.assign(this.service.fns.resolve(), context);
    const fns = Object.fromEntries(
      Object.entries(fullContext).filter(([_, value]) => typeof value === 'function'),
    );
    const ctx = _.omit(fullContext, Object.keys(fns));
    
    return this.evalCellFormula(cell, fns, ctx) as T;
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

    return evaluater.parse(cell.expression, cellToCoord1Base(cell.ref.cell), true);
  }
}
