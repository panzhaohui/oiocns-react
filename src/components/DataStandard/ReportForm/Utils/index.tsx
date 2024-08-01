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

/** 解析坐标 */
export const parseCoordinate = (str: any) => {
  let columnLetters = str.match(/[A-Z]+/)[0];
  let rowNumber = Number(str.match(/\d+/)[0]);
  let columnNumber = 0;
  for (let i = 0; i < columnLetters.length; i++) {
    columnNumber *= 26;
    columnNumber += columnLetters.charCodeAt(i) - 'A'.charCodeAt(0);
  }
  return [columnNumber, rowNumber - 1];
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

const getColumnNumber = (colStr: any) => {
  let result = 0;
  for (let i = 0; i < colStr.length; i++) {
    result = result * 26 + (colStr.charCodeAt(i) - 'A'.charCodeAt(0) + 1);
  }
  return result;
};

export const convertARGBToCSSColor = (argb: string, includeAlpha = false) => {
  if (typeof argb !== 'string' || argb.length !== 8) {
    throw new Error('Invalid ARGB format. Expected a string of length 8.');
  }

  const alpha = parseInt(argb.substring(0, 2), 16) / 255;
  const rgbHex = argb.substring(2);
  const rgbColorHex = '#' + rgbHex;
  if (includeAlpha) {
    return `rgba(${parseInt(rgbHex.substring(0, 2), 16)}, ${parseInt(
      rgbHex.substring(2, 4),
      16,
    )}, ${parseInt(rgbHex.substring(4, 6), 16)}, ${alpha.toFixed(2)})`;
  } else {
    return rgbColorHex;
  }
};

export const capitalizeFirstLetter = (string: string) => {
  if (!string) return '';
  return string.charAt(0).toUpperCase() + string.slice(1);
};

export const converBorder = (border: any) => {
  let borderCss: any = {};
  ['right', 'bottom', 'top', 'left'].forEach((side) => {
    if (border[side]) {
      let style =
        border[side].style === 'thin'
          ? '.5px solid'
          : border[side].style === 'thick'
          ? '2px solid'
          : 'solid';
      let color = border[side].color
        ? convertARGBToCSSColor(border[side].color.argb)
        : '#000';
      const newSide = capitalizeFirstLetter(side);
      borderCss[`border${newSide}`] = `${style} ${color}`;
    }
  });

  return borderCss;
};
