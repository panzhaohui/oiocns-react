import { XAttribute, XForm, XReport, XSheet } from "@/ts/base/schema";
import _ from "lodash";

export function isReport(form: XForm | XReport): form is XReport {
  return form.typeName === '表格';
}


export function sheetToForm(sheet: XSheet, reportId: string) {
  const form = _.cloneDeep(sheet) as any as XForm;
  delete (form as any).sheets;

  form.id = sheet.attributeId!;
  form.attributes ||= [];
  form.rule ||= [];
  
  for (const [cell, config] of Object.entries(sheet.cells)) {
    let attr = {
      id: cell,
      code: cell,
      name: '单元格' + cell,
      propId: cell,
      formId: reportId,
      options: config
    } as any as XAttribute;
    form.attributes.push(attr);
  }
  
  return form;
}

// 坐标{col, row}转成坐标A1
export const coordToCell = (obj: { row: number; col: number }) => {
  const row = obj.row + 1;
  const col = obj.col + 1;

  function colNumToLetter(num: number): string {
    let letter = '';
    while (num > 0) {
      const temp = (num - 1) % 26;
      letter = String.fromCharCode(temp + 65) + letter;
      num = Math.floor((num - 1 - temp) / 26);
    }
    return letter || 'A';
  }
  const columnLetter = colNumToLetter(col);
  const cellReference = `${columnLetter}${row}`;
  return cellReference;
};

/** 解析坐标 */
export const cellToCoord = (str: any) => {
  let columnLetters = str.match(/[A-Z]+/)[0];
  let rowNumber = Number(str.match(/\d+/)[0]);
  let columnNumber = 0;
  for (let i = 0; i < columnLetters.length; i++) {
    columnNumber *= 26;
    columnNumber += columnLetters.charCodeAt(i) - 'A'.charCodeAt(0);
  }
  return [columnNumber, rowNumber - 1];
};

/** 下标1开始的版本 */
export function coordToCell1Base(obj: { row: number; col: number }) {
  obj.row--;
  obj.col--;
  return coordToCell(obj);
}

/** 下标1开始的版本 */
export function cellToCoord1Base(cell: string) {
  let [col, row] = cellToCoord(cell);
  row++;
  col++;
  return { col, row };
}

const getColumnNumber = (colStr: any) => {
  let result = 0;
  for (let i = 0; i < colStr.length; i++) {
    result = result * 26 + (colStr.charCodeAt(i) - 'A'.charCodeAt(0) + 1);
  }
  return result;
};

/** 数字转字母 */
export const numberToLetters = (number: any) => {
  let result = '';
  while (number > 0) {
    number--; // 调整偏移
    let remainder = number % 26;
    let letter = String.fromCharCode(65 + remainder);
    result = letter + result;
    number = Math.floor(number / 26);
  }
  return result;
};

export const parseRanges = (ranges: string[]) => {
  const result: any[] = [];

  ranges.forEach((range) => {
    const [startCell, endCell] = range.split(':');
    const [startCol, startRow] = startCell.split('');
    const [endCol, endRow] = endCell.split('');
    const startColNum = getColumnNumber(startCol);
    const endColNum = getColumnNumber(endCol);
    const colspan = endColNum - startColNum + 1;
    const rowspan =
      parseInt(startRow, 10) === parseInt(endRow, 10)
        ? 1
        : Number(parseInt(endRow, 10)) - Number(parseInt(startRow, 10));
    result.push({
      row: Number(parseInt(startRow, 10)) - 1,
      col: startColNum - 1,
      rowspan: rowspan,
      colspan: colspan,
    });
  });

  return result;
};