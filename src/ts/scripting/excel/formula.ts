import WorkFormService from "../core/services/WorkFormService";
import { CellReference, DepParser } from 'fast-formula-parser';

export default class ExcelFormulaContext {

  readonly service: WorkFormService;
  private static parser = new DepParser({});

  constructor(service: WorkFormService) {
    this.service = service;
  }

  static parseRefs(formula: string, cell: Required<CellReference>) {
    formula = formula.trim();
    if (formula.startsWith("=")) {
      console.warn('公式不要以=开头', formula);
      formula = formula.slice(1);
    }

    return this.parser.parse(formula, cell);
  }
}