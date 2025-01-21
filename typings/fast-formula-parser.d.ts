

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

  interface FormulaParserConfig {
    functions?: Dictionary<AnyFunction>;
    functionsNeedContext?: Dictionary<(context: any, ...args: any[]) => any>;
    onVariable?: (variable: string, sheetName?: string) => FormulaParser.FormulaReference | null;
    onCell?: (ref: FormulaParser.CellReference & { address: string }) => any;
    onRange?: (ref: FormulaParser.RangeReference) => any[];
  }

  class FormulaParser {
    constructor(config: FormulaParserConfig);

    /**
     * Parse an excel formula.
     * @param inputText
     * @param position - The position of the parsed formula
     *              e.g. {row: 1, col: 1}
     * @param allowReturnArray - If the formula can return an array. Useful when parsing array formulas,
     *                           or data validation formulas.
     */
    parse(inputText: string, position: FormulaParser.CellReference, allowReturnArray?: boolean): any;
    /**
     * Parse an excel formula asynchronously.
     * Use when providing custom async functions.
     * @param inputText
     * @param position - The position of the parsed formula
     *              e.g. {row: 1, col: 1}
     * @param allowReturnArray - If the formula can return an array. Useful when parsing array formulas,
     *                           or data validation formulas.
     */
    parseAsync(inputText: string, position: FormulaParser.CellReference, allowReturnArray?: boolean): Promise<any>;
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