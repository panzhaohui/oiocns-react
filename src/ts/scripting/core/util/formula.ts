import _ from 'lodash';
import { FormulaCellInfo } from '@/ts/base/model';
import FormulaParser, {
  FormulaHelpers,
  Types,
  FormulaError,
  DepParser,
} from 'fast-formula-parser';
import Handsontable from 'handsontable/base';
import { CellChange } from 'handsontable/common';
import { schema } from '@/ts/base';
import FormServiceBase from '@/ts/scripting/core/services/FormServiceBase';

export function isFormula(value: any) {
  return _.isString(value) && value.slice(0, 1) === '=' && value.length > 1;
}

export class FormulaCache {
  // 表单对象
  report: schema.XReport;
  // 服务
  service: FormServiceBase;
  // 公式转换执行器
  parser: any;
  // 表单实例
  hotIntsnaces: { [key: string]: Handsontable };
  // 表格公式集合
  formulaCellInfos: FormulaCellInfo[];
  constructor(_report: schema.XReport, _service: FormServiceBase) {
    this.hotIntsnaces = {};
    this.formulaCellInfos = [];
    this.report = _report;
    this.service = _service;
    const depParser = new DepParser({
      // 如果公式包含变量，则仅需提供 onVariable
      onVariable: (variable: any) => {
        return 'VAR1' === variable
          ? { from: { row: 1, col: 1 }, to: { row: 2, col: 2 } }
          : { row: 1, col: 1 };
      },
    });
    this.parser = new FormulaParser({
      // 外部函数，会覆盖同名内置函数
      functions: {
        CHAR: (number: any) => {
          number = FormulaHelpers.accept(number, Types.NUMBER);
          if (number > 255 || number < 1) throw FormulaError.VALUE;
          return String.fromCharCode(number);
        },
      },

      // 公式中使用的变量（定义名称）
      // 应返回范围引用或单元格引用
      onVariable: (name: any, sheetName: any) => {
        // 如果是范围引用（如 A1:B2）
        return {
          sheet: 'sheet name',
          from: {
            row: 1,
            col: 1,
          },
          to: {
            row: 2,
            col: 2,
          },
        };
        // 如果是单元格引用（如 A1）
        return {
          sheet: 'sheet name',
          row: 1,
          col: 1,
        };
      },

      // 获取单元格值
      onCell: (ref: { address: string; row: number; col: number; sheet: string }) => {
        var hot = this.hotIntsnaces[ref.sheet];
        if (hot) {
          var value = hot.getDataAtCell(ref.row - 1, ref.col - 1);
          if (value != undefined && value != '') {
            return value;
          }
        }
        // 使用 1 基础索引
        // 返回单元格值，见下文可能的类型。
        return 0;
      },

      // 获取范围值
      onRange: (ref: {
        from: { row: number; col: number };
        to: { row: number; col: number };
        sheet: string;
      }) => {
        var hot = this.hotIntsnaces[ref.sheet];
        if (hot) {
          const arr = [];
          var colCount = Math.min(hot.countCols(), ref.to.col);
          var rowCount = Math.min(hot.countRows(), ref.to.row);
          for (let row = ref.from.row; row <= rowCount; row++) {
            const innerArr = [];
            for (let col = ref.from.col; col <= colCount; col++) {
              var value = hot.getDataAtCell(row - 1, col - 1);
              if (value != undefined && value != '') {
                let num = Number(value);
                if (!isNaN(num)) {
                  innerArr.push(num);
                } else {
                  innerArr.push(value);
                }
              }
            }
            arr.push(innerArr);
          }
          return arr;
        }
        return [];
      },
    });
    var sheetCodes = Object.values(this.report.sheets).map((a) => a.code);
    for (var sheet of Object.values(this.report.sheets)) {
      // 公式集合初始化
      Object.values(sheet.cells)
        .filter((a) => a.rule.value?.type == '函数型')
        .forEach((s) => {
          if (
            s.rule.value?.valueString != undefined &&
            s.rule.value?.valueString.length > 0
          ) {
            var formula = this._fixFormula(s.rule.value?.valueString, sheetCodes);
            try {
              var Dependency = depParser.parse(formula, {
                row: s.row,
                col: s.col,
                sheet: sheet.code,
              });
              // TODO 判断公式解析是否正常
              this.formulaCellInfos.push({
                code: sheet.code,
                r: s.row,
                c: s.col,
                calc_funcStr: formula,
                formulaDependency: Dependency,
              });
            } catch (error) {}
          }
        });
    }
  }
  _fixFormula(formula: string, sheetCodes: string[]): string {
    for (var code of sheetCodes) {
      formula = formula.replaceAll(code + '.', code + '!');
    }
    return formula;
  }
  // 更新表单值
  updateCellValue(sheetCode: string, changedData: CellChange[]) {
    changedData.forEach((change) => {
      var sheetKeys = Object.keys(this.hotIntsnaces);
      let [row, _col, _value, label] = change;
      var col = _col as number;
      // 查找关联公式
      var formulas = this.formulaCellInfos.filter((a) => {
        return (
          a.formulaDependency.every((a) => sheetKeys.includes(a.sheet)) &&
          a.formulaDependency.some((s) => {
            var isSelected = s.sheet == sheetCode;
            if (s.from != undefined && s.to != undefined) {
              return (
                isSelected &&
                s.from.col - 1 <= col &&
                s.from.row - 1 <= row &&
                col <= s.to.col &&
                row <= s.to.row
              );
            }
            return isSelected && s.col - 1 == col && s.row - 1 == row;
          })
        );
      });
      for (var formula of formulas) {
        try {
          var result = this.parser.parse(formula.calc_funcStr, {
            row: formula.r,
            col: formula.c,
            sheet: formula.code,
          });
          var hot = this.hotIntsnaces[formula.code];
          if (hot) {
            hot.setDataAtCell(formula.r, formula.c, result);
            this.updateCellValue(formula.code, [
              [formula.r, formula.c, result, undefined],
            ]);
            //TODO 更新流程实例数据
          }
        } catch (error) {}
      }
    });
  }
  // 手动执行跨sheet表的公式
  execlSpanSheetFormulas() {
    //TODO: 初始化表格的时候手动执行一次;
  }
}
