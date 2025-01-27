import ExcelFormulaContext from '@/ts/scripting/excel/formula';
import { parseCellRefs } from '@/ts/scripting/js/CellRefParserPlugin';
import { coordToCell1Base } from '../../util/report';

export interface SheetRef {
  cells: string[];
  ranges: {
    from: string,
    to: string,
  }[];
}

export interface ReportRefInfo {
  currentRefs: SheetRef;
  otherSheetRefs: Dictionary<SheetRef>;
}



export default class RefParser {

  /**
   * 解析公式中的单元格引用
   * @param expression 公式
   * @returns 单元格引用信息
   */
  public static cellRefs(expression: string): ReportRefInfo {
    return parseCellRefs(expression);
  }

  public static cellRefsV2(expression: string, sheet: string) {
    const ret: ReportRefInfo = {
      currentRefs: {
        cells: [],
        ranges: [],
      },
      otherSheetRefs: {},
    };

    const result = ExcelFormulaContext.parseRefs(expression, { col: 1, row: 1, sheet });
    // console.log(result)
    for (const ref of result) {
      ref.sheet ||= sheet;

      let sheetRef = ret.currentRefs;
      if (ref.sheet != sheet) {
        if (!ret.otherSheetRefs[ref.sheet]) {
          ret.otherSheetRefs[ref.sheet] = {
            cells: [],
            ranges: [],
          };
        }
        sheetRef = ret.otherSheetRefs[ref.sheet];
      }

      if ('from' in ref) {
        sheetRef.ranges.push({
          from: coordToCell1Base(ref.from),
          to: coordToCell1Base(ref.to),
        });
      } else {
        sheetRef.cells.push(coordToCell1Base(ref));
      }
    }


    return ret;
  }

}