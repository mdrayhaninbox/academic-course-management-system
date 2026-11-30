/**
 * Main Excel 2021 Workbook Generator
 * Reads data/academic_db.json and produces Complete_Academic_Management_System.xlsx (32 Sheets)
 */

const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const { buildPart1 } = require('./build_excel_part1');
const { buildPart2 } = require('./build_excel_part2');

const ROOT = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT, 'data', 'academic_db.json');
const OUT_XLSX = path.join(ROOT, 'Complete_Academic_Management_System.xlsx');

function sanitizeWorkbookForExcel2021(wb) {
  for (const ws of wb.worksheets) {
    ws.eachRow({ includeEmpty: false }, row => {
      row.eachCell({ includeEmpty: false }, cell => {
        const val = cell.value;
        if (val && typeof val === 'object') {
          // 1. Strip leading '=' from formula strings (OpenXML <f> must NOT begin with '=')
          if (typeof val.formula === 'string' && val.formula.startsWith('=')) {
            val.formula = val.formula.slice(1);
          }
          // 2. Convert internal sheet hyperlinks (#...) into native Excel HYPERLINK() formulas
          //    to avoid ExcelJS's broken TargetMode="External" .rels bug for '#' links.
          if (typeof val.hyperlink === 'string' && val.hyperlink.startsWith('#')) {
            const safeTarget = val.hyperlink.replace(/"/g, '""');
            const safeText = String(val.text || val.hyperlink).replace(/"/g, '""');
            cell.value = { formula: `HYPERLINK("${safeTarget}","${safeText}")` };
          }
        }
      });
    });
  }
}

async function main() {
  console.log('Loading academic_db.json...');
  const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Academic Management System Architect';
  wb.created = new Date('2026-11-30T00:00:00Z');
  wb.calcProperties.fullCalcOnLoad = true;

  console.log('Building Sheets 01-13...');
  buildPart1(wb, db);

  console.log('Building Sheets 14-32...');
  buildPart2(wb, db);

  console.log('Sanitizing formulas & internal hyperlinks for Excel 2021 OpenXML...');
  sanitizeWorkbookForExcel2021(wb);

  console.log(`Writing ${OUT_XLSX}...`);
  await wb.xlsx.writeFile(OUT_XLSX);
  const stats = fs.statSync(OUT_XLSX);
  console.log(`Done! Generated ${wb.worksheets.length} worksheets (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
