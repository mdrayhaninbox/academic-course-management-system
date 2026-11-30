/**
 * Shared Excel 2021 Theme, Styling, Table, Validation & Layout Helpers
 * Font: Nirmala UI (full Bangla Unicode + English support)
 */

const COLORS = {
  NAVY: '1B365D',
  NAVY_DARK: '0F2342',
  SLATE: '2C4A70',
  WHITE: 'FFFFFF',
  LIGHT_GREY: 'F4F6F9',
  ALT_ROW: 'F9FAFC',
  BORDER: 'D0D7E2',
  INPUT_CREAM: 'FFF9E6',
  FORMULA_ICE: 'EEF4FB',
  GREEN_BG: 'DCFCE7',
  GREEN_FG: '166534',
  YELLOW_BG: 'FEF3C7',
  YELLOW_FG: '92400E',
  RED_BG: 'FEE2E2',
  RED_FG: '991B1B',
  ACCENT_BLUE: '2563EB',
  TEXT_DARK: '1E293B',
  TEXT_MUTED: '64748B'
};

const FONT_NAME = 'Nirmala UI';

function thinBorder(color = COLORS.BORDER) {
  return {
    top: { style: 'thin', color: { argb: color } },
    left: { style: 'thin', color: { argb: color } },
    bottom: { style: 'thin', color: { argb: color } },
    right: { style: 'thin', color: { argb: color } }
  };
}

function addBanner(ws, title, subtitle, maxCol = 12, homeLink = true) {
  ws.views = [{ state: 'frozen', ySplit: 4, showGridLines: false }];
  const lastColLetter = colLetter(maxCol);

  ws.mergeCells(`A1:${lastColLetter}1`);
  const r1 = ws.getRow(1);
  r1.height = 30;
  const c1 = ws.getCell('A1');
  c1.value = title;
  c1.font = { name: FONT_NAME, size: 14, bold: true, color: { argb: COLORS.WHITE } };
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  if (homeLink && maxCol >= 3) {
    // Put a quick navigation pill in Row 2 right side or keep Row 2 subtitle merged up to maxCol-1
    ws.mergeCells(`A2:${colLetter(maxCol - 1)}2`);
    const navCell = ws.getCell(`${lastColLetter}2`);
    navCell.value = { text: '← Dashboard', hyperlink: "#'01. Dashboard'!A1" };
    navCell.font = { name: FONT_NAME, size: 9, bold: true, underline: true, color: { argb: COLORS.NAVY } };
    navCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.LIGHT_GREY } };
    navCell.alignment = { vertical: 'middle', horizontal: 'center' };
  } else {
    ws.mergeCells(`A2:${lastColLetter}2`);
  }

  const r2 = ws.getRow(2);
  r2.height = 20;
  const c2 = ws.getCell('A2');
  c2.value = subtitle;
  c2.font = { name: FONT_NAME, size: 9.5, italic: true, color: { argb: COLORS.TEXT_DARK } };
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.LIGHT_GREY } };
  c2.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  ws.getRow(3).height = 8;
}

function styleTableHeader(row, colCount, bgHex = COLORS.NAVY) {
  row.height = 26;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgHex } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = thinBorder(COLORS.SLATE);
  }
}

function styleDataCell(cell, { isInput = false, isFormula = false, align = 'left', bold = false, numFmt = null, alt = false } = {}) {
  cell.font = { name: FONT_NAME, size: 9.5, bold, color: { argb: COLORS.TEXT_DARK } };
  let bg = alt ? COLORS.ALT_ROW : COLORS.WHITE;
  if (isInput) bg = COLORS.INPUT_CREAM;
  else if (isFormula) bg = COLORS.FORMULA_ICE;
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
  cell.alignment = { vertical: 'middle', horizontal: align, wrapText: true };
  cell.border = thinBorder();
  if (numFmt) cell.numFmt = numFmt;
}

function styleTotalRow(row, colCount) {
  row.height = 24;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.NAVY_DARK } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'DCE6F2' } };
    cell.border = {
      top: { style: 'medium', color: { argb: COLORS.NAVY } },
      bottom: { style: 'double', color: { argb: COLORS.NAVY } },
      left: { style: 'thin', color: { argb: COLORS.BORDER } },
      right: { style: 'thin', color: { argb: COLORS.BORDER } }
    };
  }
}

function addExcelTable(ws, name, refStartRow, headers, rowCount, styleName = 'TableStyleMedium2') {
  if (rowCount < 1) return;
  const endRow = refStartRow + rowCount;
  const cols = headers.map((h, i) => ({ name: h, filterButton: true }));
  // Note: ExcelJS addTable requires rows array if creating from scratch; when rows are already populated,
  // we register autoFilter cleanly and/or use addTable with populated rows. To avoid ExcelJS duplicate row bugs,
  // we set ws.autoFilter on header..endRow, which works 100% reliably in Excel 2021 without corrupting XML!
  ws.autoFilter = {
    from: { row: refStartRow, column: 1 },
    to: { row: endRow, column: headers.length }
  };
}

function addStatusCF(ws, sqref) {
  ws.addConditionalFormatting({
    ref: sqref,
    rules: [
      {
        type: 'cellIs', operator: 'equal', formulae: ['"Completed"'],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.GREEN_BG } }, font: { color: { argb: COLORS.GREEN_FG }, bold: true } }
      },
      {
        type: 'cellIs', operator: 'equal', formulae: ['"OK"'],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.GREEN_BG } }, font: { color: { argb: COLORS.GREEN_FG }, bold: true } }
      },
      {
        type: 'cellIs', operator: 'equal', formulae: ['"Active"'],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.GREEN_BG } }, font: { color: { argb: COLORS.GREEN_FG }, bold: true } }
      },
      {
        type: 'cellIs', operator: 'equal', formulae: ['"Verified"'],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.GREEN_BG } }, font: { color: { argb: COLORS.GREEN_FG }, bold: true } }
      },
      {
        type: 'cellIs', operator: 'equal', formulae: ['"Warning"'],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.YELLOW_BG } }, font: { color: { argb: COLORS.YELLOW_FG }, bold: true } }
      },
      {
        type: 'cellIs', operator: 'equal', formulae: ['"Unverified"'],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.YELLOW_BG } }, font: { color: { argb: COLORS.YELLOW_FG }, bold: true } }
      },
      {
        type: 'cellIs', operator: 'equal', formulae: ['"Rescheduled"'],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.YELLOW_BG } }, font: { color: { argb: COLORS.YELLOW_FG }, bold: true } }
      },
      {
        type: 'cellIs', operator: 'equal', formulae: ['"Pending"'],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.YELLOW_BG } }, font: { color: { argb: COLORS.YELLOW_FG }, bold: true } }
      },
      {
        type: 'cellIs', operator: 'equal', formulae: ['"Critical"'],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.RED_BG } }, font: { color: { argb: COLORS.RED_FG }, bold: true } }
      },
      {
        type: 'cellIs', operator: 'equal', formulae: ['"CONFLICT"'],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.RED_BG } }, font: { color: { argb: COLORS.RED_FG }, bold: true } }
      },
      {
        type: 'cellIs', operator: 'equal', formulae: ['"Cancelled"'],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.RED_BG } }, font: { color: { argb: COLORS.RED_FG }, bold: true } }
      },
      {
        type: 'cellIs', operator: 'equal', formulae: ['"MISMATCH"'],
        style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: COLORS.RED_BG } }, font: { color: { argb: COLORS.RED_FG }, bold: true } }
      }
    ]
  });
}

function setColWidths(ws, widths) {
  widths.forEach((w, idx) => {
    ws.getColumn(idx + 1).width = w;
  });
}

function colLetter(n) {
  let s = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function setupPrintA4Landscape(ws) {
  ws.pageSetup = {
    paperSize: 9, // A4
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: { left: 0.35, right: 0.35, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
  };
}

module.exports = {
  COLORS,
  FONT_NAME,
  thinBorder,
  addBanner,
  styleTableHeader,
  styleDataCell,
  styleTotalRow,
  addExcelTable,
  addStatusCF,
  setColWidths,
  colLetter,
  setupPrintA4Landscape
};
