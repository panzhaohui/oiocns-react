

declare module 'fast-formula-parser/grammar/dependency/hooks' {

  import type { FormulaReference, CellReference } from "fast-formula-parser";

  export class DepParser {
    constructor(config: {
      onVariable?: (variable: string, sheetName?: string) => FormulaReference | null;
    })

    /**
     * Parse an excel formula and return the dependencies
     * @param inputText
     * @param position
     * @param ignoreError if true, throw FormulaError when error occurred.
     *                    if false, the parser will return partial dependencies.
     */
    parse(inputText: string, position: CellReference, ignoreError?: boolean): FormulaReference[];
  }
}

declare module 'fast-formula-parser' {
  import { DepParser as _DepParser } from "fast-formula-parser/grammar/dependency/hooks";

  class FormulaParser {
    
  }

  namespace FormulaParser {
    const DepParser: typeof _DepParser;
    export interface CellReference {
      row: number;
      col: number;
      sheet?: string;
    }
    export interface RangeReference {
      from: { row: number; col: number };
      to: { row: number; col: number };
      sheet?: string;
    }
  
    export type FormulaReference = CellReference | RangeReference;
  }


  export = FormulaParser;

}