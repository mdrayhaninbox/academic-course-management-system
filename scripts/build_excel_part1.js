/**
 * Excel 2021 Workbook Builder - Part 1 (Sheets 01 to 13)
 */

const {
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
} = require('./excel_styles');

const SESS_MAX_ROW = 3350;

function buildPart1(wb, db) {
  const SESS = `'19. Class Sessions'`;
  const SETUP = `'03. Setup'`;
  const tLastRow = 4 + db.teachers.length;
  const tTotRow = tLastRow + 1;

  // =========================================================================
  // 01. DASHBOARD
  // =========================================================================
  const ws01 = wb.addWorksheet('01. Dashboard', { properties: { tabColor: { argb: COLORS.NAVY } } });
  addBanner(
    ws01,
    '৬ মাসের ACADEMIC & COURSE MANAGEMENT SYSTEM — EXECUTIVE DASHBOARD',
    'Planning Period: 01 Nov 2026 – 30 Apr 2027 (181 Days) | 5 Main Courses + 2 Short Courses | Excel 2021 Dynamic Architecture',
    14,
    false
  );
  setColWidths(ws01, [20, 14, 14, 14, 14, 14, 14, 3, 18, 14, 14, 14, 14, 14]);
  setupPrintA4Landscape(ws01);

  // Quick Navigation Strip (Row 3)
  ws01.getRow(3).height = 22;
  const navLinks = [
    ['User Guide', "#'02. User Guide'!A1"],
    ['Setup', "#'03. Setup'!A1"],
    ['Weekly Routine', "#'14. Weekly Routine'!A1"],
    ['Daily Routine', "#'15. Daily Routine'!A1"],
    ['Class Sessions', "#'19. Class Sessions'!A1"],
    ['Class Distribution', "#'12. Class Distribution'!A1"],
    ['Conflict Report', "#'26. Conflict Report'!A1"],
    ['Data Dictionary', "#'32. Data Dictionary'!A1"]
  ];
  navLinks.forEach(([label, link], i) => {
    const c = ws01.getRow(3).getCell(i + 1);
    c.value = { text: label, hyperlink: link };
    c.font = { name: FONT_NAME, size: 8.5, bold: true, underline: true, color: { argb: COLORS.NAVY } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'E2E8F0' } };
    c.alignment = { vertical: 'middle', horizontal: 'center' };
    c.border = thinBorder();
  });

  // Interactive Dashboard Filters (Rows 5-6)
  ws01.mergeCells('A5:N5');
  const fHdr = ws01.getCell('A5');
  fHdr.value = 'DASHBOARD INTERACTIVE FILTERS (ফিল্টার নির্বাচন করুন — "All" রাখলে সব দেখাবে)';
  fHdr.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: COLORS.WHITE } };
  fHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.SLATE } };
  fHdr.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws01.getRow(5).height = 20;

  const filterLabels = [
    ['Course:', 'B6', 'All', `'30. Validation Lists'!$H$5:$H$12`],
    ['Subject:', 'D6', 'All', `'30. Validation Lists'!$I$5:$I$17`],
    ['Teacher:', 'F6', 'All', `'30. Validation Lists'!$J$5:$J$${5 + db.teachers.length}`],
    ['Month:', 'I6', 'All', `'30. Validation Lists'!$L$5:$L$11`],
    ['Room:', 'K6', 'All', `'30. Validation Lists'!$K$5:$K$${5 + db.rooms.length}`],
    ['Status:', 'M6', 'All', `'30. Validation Lists'!$A$5:$A$10`]
  ];
  ws01.getRow(6).height = 22;
  const labelCols = [1, 3, 5, 8, 10, 12];
  filterLabels.forEach(([lbl, cellRef, defVal, listRef], i) => {
    const lc = ws01.getRow(6).getCell(labelCols[i]);
    lc.value = lbl;
    lc.font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.NAVY } };
    lc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.LIGHT_GREY } };
    lc.alignment = { vertical: 'middle', horizontal: 'right' };
    lc.border = thinBorder();

    const vc = ws01.getCell(cellRef);
    vc.value = defVal;
    styleDataCell(vc, { isInput: true, align: 'center', bold: true });
    vc.dataValidation = { type: 'list', allowBlank: false, formulae: [`=${listRef}`] };
  });
  ws01.getCell('N6').value = { formula: `=COUNTIFS(${SESS}!$Y$5:$Y$${SESS_MAX_ROW},IF(B6="All","*",B6),${SESS}!$Z$5:$Z$${SESS_MAX_ROW},IF(D6="All","*",D6),${SESS}!$AA$5:$AA$${SESS_MAX_ROW},IF(F6="All","*",F6),${SESS}!$AD$5:$AD$${SESS_MAX_ROW},IF(I6="All","*",I6),${SESS}!$AB$5:$AB$${SESS_MAX_ROW},IF(K6="All","*",K6),${SESS}!$S$5:$S$${SESS_MAX_ROW},IF(M6="All","*",M6))` };
  styleDataCell(ws01.getCell('N6'), { isFormula: true, align: 'center', bold: true, numFmt: '#,##0' });

  // KPI Summary Cards (Rows 8-11: 10 Cards in 2 rows of 5)
  ws01.getRow(7).height = 8;
  const kpiTop = [
    [1, 'Total Courses (মোট কোর্স)', `=COUNTA('04. Course Database'!A5:A11)`, COLORS.NAVY],
    [3, 'Total Teachers (শিক্ষক)', `=COUNTA('06. Teacher Database'!A5:A${tLastRow})`, COLORS.NAVY],
    [5, 'Total Subjects (বিষয়)', `=COUNTA('05. Subject Database'!A5:A44)`, COLORS.NAVY],
    [9, 'Total Books (বই)', `=COUNTA('09. Book Database'!A15:A${14 + db.books.length})`, COLORS.SLATE],
    [12, 'Chapters / Topics', `=COUNTA('11. Chapter & Topic Database'!A5:A${4 + db.chapters.length})&" / "&COUNTA('10. Table of Contents'!A5:A${4 + Math.max(db.tocEntries.length, db.topics.length)})`, COLORS.SLATE]
  ];
  ws01.getRow(8).height = 18;
  ws01.getRow(9).height = 24;
  kpiTop.forEach(([col, title, formula, bg]) => {
    const endC = col === 9 ? 11 : (col === 12 ? 14 : col + 1);
    ws01.mergeCells(`${colLetter(col)}8:${colLetter(endC)}8`);
    ws01.mergeCells(`${colLetter(col)}9:${colLetter(endC)}9`);
    const hc = ws01.getCell(`${colLetter(col)}8`);
    hc.value = title;
    hc.font = { name: FONT_NAME, size: 8.5, bold: true, color: { argb: COLORS.WHITE } };
    hc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    hc.alignment = { vertical: 'middle', horizontal: 'center' };

    const vc = ws01.getCell(`${colLetter(col)}9`);
    vc.value = { formula };
    vc.font = { name: FONT_NAME, size: 13, bold: true, color: { argb: COLORS.NAVY_DARK } };
    vc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.LIGHT_GREY } };
    vc.alignment = { vertical: 'middle', horizontal: 'center' };
    vc.border = thinBorder();
  });

  const kpiBot = [
    [1, 'Main Planned (৬ মাস)', `=COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"CLS-*",${SESS}!$S$5:$S$${SESS_MAX_ROW},"Planned")`, COLORS.ACCENT_BLUE],
    [3, 'Completed (সম্পন্ন)', `=COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"CLS-*",${SESS}!$S$5:$S$${SESS_MAX_ROW},"Completed")`, COLORS.GREEN_FG],
    [5, 'Remaining (বাকি)', `=COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"CLS-*",${SESS}!$S$5:$S$${SESS_MAX_ROW},"Planned")+COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"CLS-*",${SESS}!$S$5:$S$${SESS_MAX_ROW},"Pending")+COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"CLS-*",${SESS}!$S$5:$S$${SESS_MAX_ROW},"Rescheduled")`, '0369A1'],
    [9, 'Cancelled (বাতিল)', `=COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"CLS-*",${SESS}!$S$5:$S$${SESS_MAX_ROW},"Cancelled")`, COLORS.RED_FG],
    [12, 'Critical Conflicts', `='26. Conflict Report'!B5`, COLORS.YELLOW_FG]
  ];
  ws01.getRow(10).height = 18;
  ws01.getRow(11).height = 24;
  kpiBot.forEach(([col, title, formula, bg]) => {
    const endC = col === 9 ? 11 : (col === 12 ? 14 : col + 1);
    ws01.mergeCells(`${colLetter(col)}10:${colLetter(endC)}10`);
    ws01.mergeCells(`${colLetter(col)}11:${colLetter(endC)}11`);
    const hc = ws01.getCell(`${colLetter(col)}10`);
    hc.value = title;
    hc.font = { name: FONT_NAME, size: 8.5, bold: true, color: { argb: COLORS.WHITE } };
    hc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    hc.alignment = { vertical: 'middle', horizontal: 'center' };

    const vc = ws01.getCell(`${colLetter(col)}11`);
    vc.value = { formula };
    vc.font = { name: FONT_NAME, size: 13, bold: true, color: { argb: COLORS.NAVY_DARK } };
    vc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.WHITE } };
    vc.alignment = { vertical: 'middle', horizontal: 'center' };
    vc.numFmt = '#,##0';
    vc.border = thinBorder();
  });

  // Filtered Summary Bar (Row 12)
  ws01.mergeCells('A12:F12');
  ws01.getCell('A12').value = { formula: `="Filtered Selection Matches: "&TEXT(N6,"#,##0")&" Sessions | Period: "&TEXT(${SETUP}!C5,"dd mmm yyyy")&" – "&TEXT(${SETUP}!C6,"dd mmm yyyy")&" ("&${SETUP}!C7&" Days)"` };
  ws01.getCell('A12').font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.NAVY } };
  ws01.mergeCells('I12:N12');
  ws01.getCell('I12').value = { formula: `="Distribution Check: "&IF('12. Class Distribution'!E13="OK","ALL COURSES BALANCED (3,258)","MISMATCH — CHECK CLASS DISTRIBUTION!")` };
  ws01.getCell('I12').font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.NAVY } };
  ws01.getRow(12).height = 20;

  // Course-wise Overview Table (Rows 14-20, Cols A-G) & Monthly Overview Table (Rows 14-21, Cols I-N)
  ws01.mergeCells('A14:G14');
  ws01.getCell('A14').value = 'Course-wise 6-Month Overview (কোর্সভিত্তিক সারসংক্ষেপ)';
  ws01.getCell('A14').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws01.getCell('A14').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };

  ws01.mergeCells('I14:N14');
  ws01.getCell('I14').value = 'Monthly Class Progress (মাসভিত্তিক অগ্রগতি)';
  ws01.getCell('I14').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws01.getCell('I14').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws01.getRow(14).height = 22;

  const cHdrs = ['Course', 'Daily', 'Weekly', '6M Planned', 'Completed', 'Remaining', '% Done'];
  cHdrs.forEach((h, i) => {
    const c = ws01.getRow(15).getCell(i + 1);
    c.value = h;
  });
  styleTableHeader(ws01.getRow(15), 7, COLORS.SLATE);

  const mHdrs = ['Month', 'Scheduled', 'Planned', 'Completed', 'Cancelled', '% Done'];
  mHdrs.forEach((h, i) => {
    const c = ws01.getRow(15).getCell(i + 9);
    c.value = h;
    c.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.SLATE } };
    c.alignment = { vertical: 'middle', horizontal: 'center' };
    c.border = thinBorder(COLORS.SLATE);
  });

  for (let i = 0; i < 5; i++) {
    const r = ws01.getRow(16 + i);
    const cr = 5 + i;
    r.height = 20;
    const cells = [
      `='22. Course Report'!B${cr}`,
      `='22. Course Report'!C${cr}`,
      `='22. Course Report'!D${cr}`,
      `='22. Course Report'!E${cr}`,
      `='22. Course Report'!G${cr}`,
      `='22. Course Report'!J${cr}`,
      `='22. Course Report'!K${cr}`
    ];
    cells.forEach((f, ci) => {
      const cell = r.getCell(ci + 1);
      cell.value = { formula: f };
      styleDataCell(cell, {
        isFormula: true,
        align: ci === 0 ? 'left' : 'center',
        numFmt: ci === 6 ? '0.0%' : (ci > 0 ? '#,##0' : null),
        alt: i % 2 === 1
      });
    });
  }
  const rTotC = ws01.getRow(21);
  rTotC.getCell(1).value = 'MAIN TOTAL';
  rTotC.getCell(2).value = { formula: '=SUM(B16:B20)' };
  rTotC.getCell(3).value = { formula: '=SUM(C16:C20)' };
  rTotC.getCell(4).value = { formula: '=SUM(D16:D20)' };
  rTotC.getCell(5).value = { formula: '=SUM(E16:E20)' };
  rTotC.getCell(6).value = { formula: '=SUM(F16:F20)' };
  rTotC.getCell(7).value = { formula: '=IFERROR(E21/D21,0)' };
  styleTotalRow(rTotC, 7);
  [2, 3, 4, 5, 6].forEach(c => { rTotC.getCell(c).numFmt = '#,##0'; rTotC.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' }; });
  rTotC.getCell(7).numFmt = '0.0%';
  rTotC.getCell(7).alignment = { vertical: 'middle', horizontal: 'center' };

  for (let i = 0; i < 6; i++) {
    const r = ws01.getRow(16 + i);
    const mr = 14 + i; // Monthly rows on 20. Class Tracker
    const cells = [
      `='20. Class Tracker'!A${mr}`,
      `='20. Class Tracker'!B${mr}`,
      `='20. Class Tracker'!C${mr}`,
      `='20. Class Tracker'!D${mr}`,
      `='20. Class Tracker'!E${mr}`,
      `='20. Class Tracker'!H${mr}`
    ];
    cells.forEach((f, ci) => {
      const cell = r.getCell(ci + 9);
      cell.value = { formula: f };
      styleDataCell(cell, {
        isFormula: true,
        align: ci === 0 ? 'left' : 'center',
        numFmt: ci === 5 ? '0.0%' : (ci > 0 ? '#,##0' : null),
        alt: i % 2 === 1
      });
    });
  }
  const rTotM = ws01.getRow(22);
  rTotM.height = 24;
  rTotM.getCell(9).value = '6M TOTAL';
  rTotM.getCell(10).value = { formula: '=SUM(J16:J21)' };
  rTotM.getCell(11).value = { formula: '=SUM(K16:K21)' };
  rTotM.getCell(12).value = { formula: '=SUM(L16:L21)' };
  rTotM.getCell(13).value = { formula: '=SUM(M16:M21)' };
  rTotM.getCell(14).value = { formula: '=IFERROR(L22/J22,0)' };
  for (let c = 9; c <= 14; c++) {
    const cell = rTotM.getCell(c);
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.NAVY_DARK } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'DCE6F2' } };
    cell.border = thinBorder(COLORS.NAVY);
    if (c >= 10 && c <= 13) { cell.numFmt = '#,##0'; cell.alignment = { vertical: 'middle', horizontal: 'center' }; }
    if (c === 14) { cell.numFmt = '0.0%'; cell.alignment = { vertical: 'middle', horizontal: 'center' }; }
  }

  // System Health & Integrity Monitor (Rows 24-30, Cols A-G) & Course Readiness / Unscheduled Queue (Rows 24-30, Cols I-N)
  ws01.mergeCells('A24:G24');
  ws01.getCell('A24').value = 'System Health & Integrity Monitor';
  ws01.getCell('A24').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws01.getCell('A24').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws01.mergeCells('I24:N24');
  ws01.getCell('I24').value = 'Course Readiness & Unscheduled Queue (অমীমাংসিত ও বই)';
  ws01.getCell('I24').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws01.getCell('I24').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws01.getRow(24).height = 22;

  const healthRows = [
    ['Critical Hard-Constraint Conflicts', `='26. Conflict Report'!B5`, `=IF(B26=0,"OK","CONFLICT")`, '26. Conflict Report'],
    ['Warning Alerts (Unverified Availability/Subject)', `='26. Conflict Report'!B6`, `=IF(B27=0,"OK","Warning")`, '26. Conflict Report'],
    ['Subject Class Allocation Mismatch', `='12. Class Distribution'!D13`, `=IF(B28=0,"OK","MISMATCH")`, '12. Class Distribution'],
    ['Unscheduled Sessions', `=COUNTA('27. Unscheduled Classes'!A6:A1000)`, `=IF(B29=0,"OK","Warning")`, '27. Unscheduled Classes'],
    ['Short Course Teacher/Room Conflicts', `=COUNTIF('18. Short Course Management'!K16:K45,"*CONFLICT*")`, `=IF(B30=0,"OK","CONFLICT")`, '18. Short Course Management']
  ];
  ws01.getRow(25).getCell(1).value = 'Check Metric';
  ws01.getRow(25).getCell(2).value = 'Count';
  ws01.getRow(25).getCell(3).value = 'Status';
  ws01.mergeCells('D25:G25');
  ws01.getRow(25).getCell(4).value = 'Source Sheet';
  styleTableHeader(ws01.getRow(25), 7, COLORS.SLATE);

  const uHdrs = ['Course', 'Target', 'Scheduled', 'Unsched', 'Books', 'Status'];
  uHdrs.forEach((h, i) => {
    const c = ws01.getRow(25).getCell(9 + i);
    c.value = h;
    c.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.SLATE } };
    c.alignment = { vertical: 'middle', horizontal: 'center' };
    c.border = thinBorder(COLORS.SLATE);
  });

  healthRows.forEach(([metric, fCount, fStat, src], i) => {
    const r = ws01.getRow(26 + i);
    const cr = 5 + i;
    r.height = 20;
    ws01.mergeCells(`D${26 + i}:G${26 + i}`);
    r.getCell(1).value = metric;
    styleDataCell(r.getCell(1), { alt: i % 2 === 1 });
    r.getCell(2).value = { formula: fCount };
    styleDataCell(r.getCell(2), { isFormula: true, align: 'center', numFmt: '#,##0', alt: i % 2 === 1 });
    r.getCell(3).value = { formula: fStat };
    styleDataCell(r.getCell(3), { isFormula: true, align: 'center', bold: true, alt: i % 2 === 1 });
    r.getCell(4).value = { text: src, hyperlink: `#'${src}'!A1` };
    styleDataCell(r.getCell(4), { align: 'left', alt: i % 2 === 1 });
    r.getCell(4).font = { name: FONT_NAME, size: 9, underline: true, color: { argb: COLORS.ACCENT_BLUE } };

    // Right table: Course Scheduled vs Unscheduled & Books
    const uFormulas = [
      `='22. Course Report'!B${cr}`,
      `='04. Course Database'!J${cr}`,
      `='22. Course Report'!E${cr}`,
      `=COUNTIF('27. Unscheduled Classes'!$D$6:$D$1000,'22. Course Report'!A${cr})`,
      `=COUNTIF('09. Book Database'!$C$15:$C$${14 + db.books.length},'22. Course Report'!A${cr})`,
      `=IF(L${26 + i}=0,"OK",L${26 + i}&" Queued")`
    ];
    uFormulas.forEach((f, ci) => {
      const uc = r.getCell(9 + ci);
      uc.value = { formula: f };
      styleDataCell(uc, {
        isFormula: true,
        align: ci === 0 ? 'left' : 'center',
        bold: ci === 0 || ci === 5,
        numFmt: ci >= 1 && ci <= 4 ? '#,##0' : null,
        alt: i % 2 === 1
      });
    });
  });
  addStatusCF(ws01, 'C26:C30');
  addStatusCF(ws01, 'N26:N30');

  // Chart Staging Data Note (Rows 32+) — Native Excel 2021 Charts placed neatly below Row 32 via Excel COM!
  ws01.mergeCells('A32:N32');
  ws01.getCell('A32').value = 'VISUAL ANALYTICS & CHARTS (ড্যাশবোর্ড চার্টসমূহ — Excel 2021 Native Charts)';
  ws01.getCell('A32').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws01.getCell('A32').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws01.getRow(32).height = 22;

  // =========================================================================
  // 02. USER GUIDE (Comprehensive Bangla Manual Sections A–L + Hyperlinks)
  // =========================================================================
  const ws02 = wb.addWorksheet('02. User Guide', { properties: { tabColor: { argb: '0F766E' } } });
  addBanner(
    ws02,
    '০২. সম্পূর্ণ ব্যবহারকারী নির্দেশিকা (COMPLETE USER GUIDE — BANGLA)',
    'সহজ বাংলায় সিস্টেম পরিচালনা, সেটআপ, রুটিন জেনারেশন, ম্যানুয়াল এডিটিং, রিপোর্ট এবং ভবিষ্যৎ ওয়েব অ্যাপ মাইগ্রেশন গাইড',
    6
  );
  setColWidths(ws02, [14, 28, 65, 24, 22, 18]);

  const guideHdrs = ['Section', 'Topic (বিষয়)', 'Detailed Instructions (সহজ বাংলা নির্দেশিকা)', 'Target Worksheet', 'Action / Tip', 'Status'];
  guideHdrs.forEach((h, i) => { ws02.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws02.getRow(4), 6);

  const guideRows = [
    ['Section A', 'Introduction: System Overview (সিস্টেম পরিচিতি)', `এই Excel 2021 Academic & Course Management System-টি ৫টি মেইন কোর্স (BCS, Bank Job, Primary, NTRCA, ১১–২০তম গ্রেড) এবং ২টি শর্ট কোর্স, ${db.teachers.length} জন শিক্ষক, ৫টি রুম (Room 101–105), ৪৪টি বই, ৬৩৯টি অধ্যায়, ৮৯৩টি টপিক এবং ৬ মাসের (১ নভেম্বর ২০২৬ – ৩০ এপ্রিল ২০২৭, মোট ১৮১ দিন, ৩,২৫৮টি টার্গেট ক্লাস) সম্পূর্ণ রুটিন ও অগ্রগতি পরিচালনার জন্য তৈরি।`, '01. Dashboard', 'সবুজ=সম্পন্ন, হলুদ=সতর্কতা, লাল=কনফ্লিক্ট', 'Ready'],
    ['Section A', 'Workbook Structure & Navigation (নেভিগেশন)', 'ওয়ার্কবুকে মোট ৩২টি সংযুক্ত শিট রয়েছে। ক্রিম রঙের সেলগুলো (Cream Cells) এডিটযোগ্য ইনপুট সেল এবং হালকা নীল সেলগুলো (Ice Blue) অটোমেটিক ফর্মুলা সেল। প্রতিটি শিটের উপরে ড্যাশবোর্ডে ফেরার হাইপারলিংক রয়েছে।', '01. Dashboard', 'ফর্মুলা সেলে সরাসরি লিখবেন না', 'Ready'],
    ['Section B', 'Initial Setup: Course Dates & Periods (তারিখ ও পিরিয়ড)', '03. Setup শিটে Start Date (2026-11-01), End Date (2027-04-30), Class Duration (120 মিনিট), Time Mode (AM/PM) এবং ৪টি পিরিয়ডের (03:00, 05:00, 07:00, 09:00) সময় পরিবর্তন করা যায়। তারিখ বা AM/PM পরিবর্তন করলে পুরো ১৮১ দিনের ক্যালেন্ডার ও রুটিন স্বয়ংক্রিয়ভাবে আপডেট হবে।', '03. Setup', 'C5:C11 এবং C14:D17 এডিট করুন', 'Ready'],
    ['Section B', 'Courses, Teachers, Subjects & Rooms Setup', 'নতুন কোর্স যোগ বা নিষ্ক্রিয় করতে 04. Course Database ব্যবহার করুন (পুরোনো ডেটা কখনো মুছবেন না)। শিক্ষকদের মূল প্রোফাইল 06. Teacher Database-এ (একজন শিক্ষকের একটিই Teacher ID), কোর্স-বিষয় বরাদ্দ 07. Teacher Allocation-এ, সাপ্তাহিক প্রাপ্যতা (OK / -) 08. Teacher Availability-এ (২১ শিক্ষকের ইমেজ অনুযায়ী ভেরিফাইড) এবং রুম 13. Room Database-এ কনফিগার করুন।', '08. Teacher Availability', 'ইমেজ অনুযায়ী OK / - সেট করা', 'Ready'],
    ['Section C', 'Book Management & TOC (বই ও সূচিপত্র)', 'সোর্স ওয়ার্ড (.docx) ফাইল থেকে প্রাপ্ত সমস্ত বই 09. Book Database-এ এবং পূর্ণাঙ্গ সূচিপত্র (TOC) 10. Table of Contents-এ সংরক্ষিত আছে। নতুন বই বা অধ্যায় যোগ করতে হলে 09 ও 11 নং শিটে ইউনিক ID (BK-xxx, CHP-xxx) ব্যবহার করুন এবং Verification কলামে Verified/Unverified নির্বাচন করুন।', '10. Table of Contents', 'মূল সূচিপত্র কখনো মুছবেন না', 'Ready'],
    ['Section D', 'Class Distribution & Approval (বিষয়ভিত্তিক ক্লাস বণ্টন)', '12. Class Distribution শিটে প্রতিটি কোর্সের বিষয়ের জন্য Proposed Classes দেওয়া আছে। অ্যাডমিন Approved Classes কলামে সংখ্যা পরিবর্তন করতে পারবেন। সিস্টেম স্বয়ংক্রিয়ভাবে যাচাই করে SUM(Approved) = Course Total (৭২৪/৩৬২) মিলছে কি না; না মিললে লাল MISMATCH WARNING দেখাবে।', '12. Class Distribution', 'কোর্স টোটাল মিলিয়ে নিন', 'Pending'],
    ['Section E', 'Routine Generation (স্বয়ংক্রিয় রুটিন তৈরি)', '16. Routine Generator শিট থেকে বা 14. Weekly Routine থেকে রুটিন দেখা ও তৈরি করা যায়। কনস্ট্রেইন্ট ইঞ্জিন Bank Job-এর সময়সীমা (শুধু P3 ও P4), শিক্ষকের প্রাপ্যতা, ডাবল বুকিং, রুম কনফ্লিক্ট ও ডেইলি/উইকলি লিমিট কঠোরভাবে মেনে চলে। যে ক্লাস শিডিউল করা অসম্ভব তা 27. Unscheduled Classes-এ কারণসহ দেখানো হয়।', '16. Routine Generator', 'হার্ড কনস্ট্রেইন্ট ভঙ্গ হবে না', 'Ready'],
    ['Section F', 'Manual Editing & Rescheduling (ম্যানুয়াল পরিবর্তন)', 'কোনো নির্দিষ্ট দিনের ক্লাসের শিক্ষক, সময়, রুম বা তারিখ পরিবর্তন করতে হলে সরাসরি 19. Class Sessions শিটের নির্দিষ্ট সারিতে Scheduled Date, Period ID, Teacher ID বা Room ID পরিবর্তন করুন। ক্লাস বাতিল করলে Status = Cancelled দিন এবং মেক-আপ ক্লাস যোগ করে 28. Audit Log-এ পরিবর্তনের কারণ লিখে রাখুন।', '19. Class Sessions', 'পরিবর্তনের পর Audit Log আপডেট করুন', 'Ready'],
    ['Section G', 'Daily Operations & Class Tracking (দৈনিক ক্লাস ট্র্যাকিং)', 'প্রতিদিনের প্রিন্টযোগ্য রুটিন দেখতে 15. Daily Routine শিটে গিয়ে শুধু তারিখ নির্বাচন করুন। ক্লাস শেষ হলে 19. Class Sessions শিটে Class Status = "Completed" এবং Completion Date লিখুন—সাথে সাথে ড্যাশবোর্ড, কোর্স, বিষয়, বই, অধ্যায় এবং শিক্ষক রিপোর্ট আপডেট হবে।', '15. Daily Routine', 'Ctrl+P দিয়ে A4 Landscape প্রিন্ট করুন', 'Ready'],
    ['Section H', 'Reports & Analytics (বিভিন্ন রিপোর্ট)', '21. Teacher Workload, 22. Course Report, 23. Subject Report, 24. Book & Chapter Report, 25. Room Report এবং 20. Class Tracker থেকে রিয়েল-টাইম অগ্রগতি ও ব্যবহারের হার (Utilization %) দেখা যায়। শর্ট কোর্সের হিসাব 18. Short Course Management-এ আলাদা থাকে কিন্তু কনফ্লিক্ট ডিটেকশন একই সাথে কাজ করে।', '22. Course Report', 'সব রিপোর্ট 19. Class Sessions থেকে আসে', 'Ready'],
    ['Section I', 'Dashboard Filters & Charts (ড্যাশবোর্ড ব্যবহার)', '01. Dashboard শিটের রো ৬-এ Course, Subject, Teacher, Month, Room ও Status ড্রপডাউন থেকে ফিল্টার নির্বাচন করে ম্যাচিং সেশন সংখ্যা ও কোর্স/মাসভিত্তিক চার্ট পর্যবেক্ষণ করুন। System Health প্যানেল থেকে শূন্য কনফ্লিক্ট নিশ্চিত করুন।', '01. Dashboard', 'সবুজ = নিরাপদ, লাল = দ্রুত সমাধান করুন', 'Ready'],
    ['Section J', 'Troubleshooting Conflicts (সমস্যা ও কনফ্লিক্ট সমাধান)', 'যদি 26. Conflict Report-এ Teacher Conflict, Room Conflict, Unavailable Day, Bank Job P1/P2 Violation বা Missing Data দেখায়, তবে Conflict ID ও Class ID দেখে 19. Class Sessions-এ গিয়ে বিকল্প শিক্ষক/রুম/পিরিয়ড দিন অথবা 12. Class Distribution-এ কোটা সমন্বয় করুন।', '26. Conflict Report', 'Critical এরর ০-তে নামিয়ে আনুন', 'Ready'],
    ['Section K', 'Backup & Maintenance (ব্যাকআপ ও রক্ষণাবেক্ষণ)', 'প্রতি সপ্তাহে বা বড় পরিবর্তনের আগে ফাইলের তারিখসহ ব্যাকআপ কপি (Save As) সংরক্ষণ করুন। কোনো কোর্স বা শিক্ষক বন্ধ হলে Status = Inactive করুন, কখনো পুরোনো সারি Delete করবেন না। 29. Holiday Database-এ বিশেষ ছুটি যোগ করলে 17. 6-Month Calendar স্বয়ংক্রিয়ভাবে তা দেখাবে।', '29. Holiday Database', 'ঐতিহাসিক ডেটা সংরক্ষণ করুন', 'Ready'],
    ['Section L', 'Future Web App Migration (Antigravity ওয়েব অ্যাপ)', 'এই ওয়ার্কবুকের প্রতিটি ডাটাবেজ শিট (04–13, 19, 28, 29) প্রাইমারি ID ও ফরেন-কি মেনে নরমালাইজড ফরম্যাটে তৈরি। 32. Data Dictionary শিটে সম্পূর্ণ স্কিমা দেওয়া আছে এবং সিনক্রোনাইজড Next.js ওয়েব অ্যাপটি (GitHub + Vercel) সরাসরি data/academic_db.json ব্যবহার করে। আপডেট করলে Excel এবং ওয়েব দুটোই আপডেট করুন।', '32. Data Dictionary', 'CSV / JSON / XLSX এক্সপোর্ট প্রস্তুত', 'Ready']
  ];

  guideRows.forEach(([sec, topic, desc, target, tip, status], idx) => {
    const r = ws02.getRow(5 + idx);
    r.height = 54;
    r.getCell(1).value = sec;
    r.getCell(2).value = topic;
    r.getCell(3).value = desc;
    r.getCell(4).value = { text: `Go to ${target}`, hyperlink: `#'${target}'!A1` };
    r.getCell(5).value = tip;
    r.getCell(6).value = status;
    for (let c = 1; c <= 6; c++) {
      styleDataCell(r.getCell(c), { align: c === 1 || c === 6 ? 'center' : 'left', bold: c <= 2, alt: idx % 2 === 1 });
    }
    r.getCell(4).font = { name: FONT_NAME, size: 9.5, bold: true, underline: true, color: { argb: COLORS.ACCENT_BLUE } };
  });
  addStatusCF(ws02, `F5:F${4 + guideRows.length}`);

  // =========================================================================
  // 03. SETUP
  // =========================================================================
  const ws03 = wb.addWorksheet('03. Setup', { properties: { tabColor: { argb: COLORS.SLATE } } });
  addBanner(ws03, '03. SYSTEM SETUP & CONFIGURATION (সিস্টেম সেটআপ)', 'Configure Academic Dates, Period Timings (AM/PM), Course Time Matrix & System Rules (Cream cells are editable)', 9);
  setColWidths(ws03, [26, 20, 24, 16, 16, 22, 16, 16, 18]);

  ws03.mergeCells('A4:D4');
  ws03.getCell('A4').value = 'A. Academic Calendar Parameters';
  ws03.getCell('A4').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws03.getCell('A4').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws03.getRow(4).height = 22;

  const setupParams = [
    ['Course Start Date (শুরুর তারিখ)', '', new Date('2026-11-01T00:00:00Z'), 'Edit start date (YYYY-MM-DD)', true, 'yyyy-mm-dd'],
    ['Course End Date (শেষ তারিখ)', '', new Date('2027-04-30T00:00:00Z'), 'Edit end date (YYYY-MM-DD)', true, 'yyyy-mm-dd'],
    ['Total Calendar Days (মোট দিন)', '', { formula: '=C6-C5+1' }, '181 days (1 Nov 2026 – 30 Apr 2027)', false, '#,##0'],
    ['Weekly Class Days (সাপ্তাহিক ক্লাস)', '', 7, '7 days/week (No weekly holiday)', true, '0'],
    ['Class Duration (Minutes)', '', 120, '120 minutes per class period', true, '0'],
    ['Time Mode (AM / PM)', '', 'PM', 'Dropdown: PM or AM (No hardcoded times)', true, null],
    ['Unverified Availability Mode', '', db.setup.unverifiedAvailabilityMode, 'Allow Preliminary (Flag Warning) OR Strict OK Only', true, null]
  ];
  setupParams.forEach(([lbl, unused, val, note, isInp, fmt], i) => {
    const r = ws03.getRow(5 + i);
    r.height = 22;
    ws03.mergeCells(`A${5 + i}:B${5 + i}`);
    r.getCell(1).value = lbl;
    styleDataCell(r.getCell(1), { bold: true });
    r.getCell(3).value = val;
    styleDataCell(r.getCell(3), { isInput: isInp, isFormula: !isInp, align: 'center', bold: true, numFmt: fmt });
    r.getCell(4).value = note;
    ws03.mergeCells(`D${5 + i}:F${5 + i}`);
    styleDataCell(r.getCell(4), { align: 'left' });
  });
  ws03.getCell('C10').dataValidation = { type: 'list', allowBlank: false, formulae: [`='30. Validation Lists'!$C$5:$C$6`] };
  ws03.getCell('C11').dataValidation = { type: 'list', allowBlank: false, formulae: [`='30. Validation Lists'!$F$5:$F$6`] };

  // Section B: Period Configuration
  ws03.mergeCells('A13:F13');
  ws03.getCell('A13').value = 'B. Daily Period Schedule (৪টি পিরিয়ড × ১২০ মিনিট — সম্পূর্ণ কনফিগারযোগ্য)';
  ws03.getCell('A13').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws03.getCell('A13').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws03.getRow(13).height = 22;

  const pHdrs = ['Period ID', 'Period Name', 'Start Time', 'End Time', 'Display Slot (Auto)', 'Duration (Min)'];
  pHdrs.forEach((h, i) => { ws03.getRow(14).getCell(i + 1).value = h; });
  styleTableHeader(ws03.getRow(14), 6, COLORS.SLATE);
  // Note: row 14 is header, rows 15..18 are P1..P4? Wait! Earlier we planned $D$14:$D$17 for P1..P4!
  // Let's keep P1..P4 at rows 14..17 by putting header on row 13 or keeping header at row 13!
  // Let's fix: Header on row 13? Let's put Section B title on Row 12 (blank row 12 -> wait setupParams end at row 11, so Row 12 = Section B banner, Row 13 = Header, Rows 14..17 = P1..P4!)
  ws03.unMergeCells('A13:F13');
  ws03.mergeCells('A12:F12');
  ws03.getCell('A12').value = 'B. Daily Period Schedule (৪টি পিরিয়ড × ১২০ মিনিট — সম্পূর্ণ কনফিগারযোগ্য)';
  ws03.getCell('A12').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws03.getCell('A12').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws03.getRow(12).height = 22;
  pHdrs.forEach((h, i) => { ws03.getRow(13).getCell(i + 1).value = h; });
  styleTableHeader(ws03.getRow(13), 6, COLORS.SLATE);

  db.setup.periods.forEach((p, i) => {
    const r = ws03.getRow(14 + i);
    r.height = 22;
    r.getCell(1).value = p.periodId;
    r.getCell(2).value = p.labelBn;
    r.getCell(3).value = p.startDisplay;
    r.getCell(4).value = p.endDisplay;
    r.getCell(5).value = { formula: `=C${14 + i}&" "&$C$10&" – "&D${14 + i}&" "&$C$10` };
    r.getCell(6).value = { formula: `=$C$9` };
    styleDataCell(r.getCell(1), { align: 'center', bold: true });
    styleDataCell(r.getCell(2), { align: 'left' });
    styleDataCell(r.getCell(3), { isInput: true, align: 'center' });
    styleDataCell(r.getCell(4), { isInput: true, align: 'center' });
    styleDataCell(r.getCell(5), { isFormula: true, align: 'center', bold: true });
    styleDataCell(r.getCell(6), { isFormula: true, align: 'center', numFmt: '0' });
  });

  // Section C: Course-wise Time Availability Matrix (Rows 19-24)
  ws03.mergeCells('A19:G19');
  ws03.getCell('A19').value = 'C. Course-wise Time Availability Matrix (কোর্সভিত্তিক অনুমোদিত পিরিয়ড — কনফিগারযোগ্য)';
  ws03.getCell('A19').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws03.getCell('A19').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws03.getRow(19).height = 22;

  const tmHdrs = ['Period ID', 'Time Slot', 'BCS', 'Bank Job', 'Primary', 'NTRCA', '১১–২০তম গ্রেড'];
  tmHdrs.forEach((h, i) => { ws03.getRow(20).getCell(i + 1).value = h; });
  styleTableHeader(ws03.getRow(20), 7, COLORS.SLATE);

  const matrix = [
    ['P1', '=E14', 'Yes', 'No', 'Yes', 'Yes', 'Yes'],
    ['P2', '=E15', 'Yes', 'No', 'Yes', 'Yes', 'Yes'],
    ['P3', '=E16', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes'],
    ['P4', '=E17', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes']
  ];
  matrix.forEach((row, i) => {
    const r = ws03.getRow(21 + i);
    r.height = 20;
    r.getCell(1).value = row[0];
    styleDataCell(r.getCell(1), { align: 'center', bold: true });
    r.getCell(2).value = { formula: row[1] };
    styleDataCell(r.getCell(2), { isFormula: true, align: 'center' });
    for (let c = 2; c < 7; c++) {
      r.getCell(c + 1).value = row[c];
      styleDataCell(r.getCell(c + 1), { isInput: true, align: 'center', bold: true });
      r.getCell(c + 1).dataValidation = { type: 'list', allowBlank: false, formulae: ['"Yes,No"'] };
    }
  });

  // =========================================================================
  // 04. COURSE DATABASE
  // =========================================================================
  const ws04 = wb.addWorksheet('04. Course Database', { properties: { tabColor: { argb: COLORS.NAVY } } });
  addBanner(ws04, '04. COURSE MASTER DATABASE (কোর্স ডেটাবেজ)', 'tblCourses — 5 Main Courses (3,258 classes) + 2 Configurable Short Course Slots (Historical records never deleted)', 15);
  setColWidths(ws04, [12, 18, 11, 13, 13, 12, 16, 12, 12, 13, 12, 12, 12, 12, 34]);

  const c04Hdrs = ['Course ID', 'Course Name', 'Type', 'Start Date', 'End Date', 'Duration', 'Allowed Periods', 'Daily Target', 'Weekly Target', '6M Target', 'Scheduled', 'Completed', 'Remaining', 'Status', 'Remarks'];
  c04Hdrs.forEach((h, i) => { ws04.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws04.getRow(4), c04Hdrs.length);

  db.courses.forEach((c, idx) => {
    const rNum = 5 + idx;
    const r = ws04.getRow(rNum);
    r.height = 22;
    r.getCell(1).value = c.courseId;
    r.getCell(2).value = c.courseName;
    r.getCell(3).value = c.courseType;
    r.getCell(4).value = new Date(c.startDate + 'T00:00:00Z');
    r.getCell(5).value = new Date(c.endDate + 'T00:00:00Z');
    r.getCell(6).value = { formula: `=E${rNum}-D${rNum}+1` };
    r.getCell(7).value = c.allowedPeriods.join(', ');
    r.getCell(8).value = c.dailyTarget;
    r.getCell(9).value = { formula: `=H${rNum}*${SETUP}!$C$8` };
    r.getCell(10).value = c.sixMonthTarget;
    r.getCell(11).value = { formula: c.courseType === 'Main' ? `=COUNTIFS(${SESS}!$B$5:$B$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` : `=COUNTIFS('18. Short Course Management'!$C$16:$C$45,B${rNum})` };
    r.getCell(12).value = { formula: c.courseType === 'Main' ? `=COUNTIFS(${SESS}!$B$5:$B$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Completed")` : `=COUNTIFS('18. Short Course Management'!$C$16:$C$45,B${rNum},'18. Short Course Management'!$J$16:$J$45,"Completed")` };
    r.getCell(13).value = { formula: `=MAX(0,K${rNum}-L${rNum})` };
    r.getCell(14).value = c.status;
    r.getCell(15).value = c.remarks;

    for (let col = 1; col <= 15; col++) {
      const isF = [6, 9, 11, 12, 13].includes(col);
      const isI = [2, 4, 5, 7, 8, 10, 14, 15].includes(col);
      const fmt = (col === 4 || col === 5) ? 'yyyy-mm-dd' : ([6, 8, 9, 10, 11, 12, 13].includes(col) ? '#,##0' : null);
      styleDataCell(r.getCell(col), { isFormula: isF, isInput: isI, align: col === 2 || col === 15 ? 'left' : 'center', bold: col <= 2, numFmt: fmt, alt: idx % 2 === 1 });
    }
    r.getCell(14).dataValidation = { type: 'list', allowBlank: false, formulae: [`='30. Validation Lists'!$D$5:$D$7`] };
  });

  const tot04 = ws04.getRow(12);
  tot04.getCell(1).value = 'MAIN TOTAL';
  tot04.getCell(2).value = '5 Main Courses';
  tot04.getCell(8).value = { formula: '=SUMIF(C5:C11,"Main",H5:H11)' };
  tot04.getCell(9).value = { formula: '=SUMIF(C5:C11,"Main",I5:I11)' };
  tot04.getCell(10).value = { formula: '=SUMIF(C5:C11,"Main",J5:J11)' };
  tot04.getCell(11).value = { formula: '=SUMIF(C5:C11,"Main",K5:K11)' };
  tot04.getCell(12).value = { formula: '=SUMIF(C5:C11,"Main",L5:L11)' };
  tot04.getCell(13).value = { formula: '=SUMIF(C5:C11,"Main",M5:M11)' };
  styleTotalRow(tot04, 15);
  [8, 9, 10, 11, 12, 13].forEach(c => { tot04.getCell(c).numFmt = '#,##0'; tot04.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' }; });
  addExcelTable(ws04, 'tblCourses', 4, c04Hdrs, db.courses.length);
  addStatusCF(ws04, 'N5:N11');

  // =========================================================================
  // 05. SUBJECT DATABASE
  // =========================================================================
  const ws05 = wb.addWorksheet('05. Subject Database', { properties: { tabColor: { argb: COLORS.NAVY } } });
  addBanner(ws05, '05. SUBJECT MASTER DATABASE (বিষয় ডেটাবেজ)', 'tblSubjects — 40 Course-Subject Slots (Duplicates & Pending Subjects preserved and flagged per Part 7)', 15);
  setColWidths(ws05, [11, 10, 22, 18, 16, 12, 12, 12, 13, 12, 12, 12, 14, 11, 42]);

  const c05Hdrs = ['Subject ID', 'Course ID', 'Subject Name', 'Course Name', 'Subject Group', 'Total Books', 'Total Chapters', 'Total Topics', 'Planned Classes', 'Completed', 'Remaining', 'Completion %', 'Verification Status', 'Status', 'Remarks'];
  c05Hdrs.forEach((h, i) => { ws05.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws05.getRow(4), c05Hdrs.length);

  db.subjects.forEach((s, idx) => {
    const rNum = 5 + idx;
    const r = ws05.getRow(rNum);
    r.height = 22;
    r.getCell(1).value = s.subjectId;
    r.getCell(2).value = s.courseId;
    r.getCell(3).value = s.subjectName;
    r.getCell(4).value = { formula: `=IFERROR(INDEX('04. Course Database'!$B$5:$B$11,MATCH(B${rNum},'04. Course Database'!$A$5:$A$11,0)),"")` };
    r.getCell(5).value = s.subjectGroup;
    r.getCell(6).value = { formula: `=COUNTIF('09. Book Database'!$E$15:$E$${14 + db.books.length},A${rNum})` };
    r.getCell(7).value = { formula: `=COUNTIF('11. Chapter & Topic Database'!$D$5:$D$${4 + db.chapters.length},A${rNum})` };
    r.getCell(8).value = { formula: `=SUMIF('11. Chapter & Topic Database'!$D$5:$D$${4 + db.chapters.length},A${rNum},'11. Chapter & Topic Database'!$G$5:$G$${4 + db.chapters.length})` };
    r.getCell(9).value = { formula: `=COUNTIFS(${SESS}!$C$5:$C$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(10).value = { formula: `=COUNTIFS(${SESS}!$C$5:$C$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Completed")` };
    r.getCell(11).value = { formula: `=MAX(0,I${rNum}-J${rNum})` };
    r.getCell(12).value = { formula: `=IFERROR(J${rNum}/I${rNum},0)` };
    r.getCell(13).value = s.verificationStatus;
    r.getCell(14).value = s.status;
    r.getCell(15).value = s.remarks;

    for (let col = 1; col <= 15; col++) {
      const isF = [4, 6, 7, 8, 9, 10, 11, 12].includes(col);
      const isI = [3, 5, 13, 14, 15].includes(col);
      const fmt = col === 12 ? '0.0%' : ([6, 7, 8, 9, 10, 11].includes(col) ? '#,##0' : null);
      styleDataCell(r.getCell(col), { isFormula: isF, isInput: isI, align: [3, 4, 5, 15].includes(col) ? 'left' : 'center', bold: col === 1 || col === 3, numFmt: fmt, alt: idx % 2 === 1 });
    }
    r.getCell(13).dataValidation = { type: 'list', allowBlank: false, formulae: ['"Verified,Unverified"'] };
    r.getCell(14).dataValidation = { type: 'list', allowBlank: false, formulae: [`='30. Validation Lists'!$D$5:$D$6`] };
  });

  const tot05 = ws05.getRow(45);
  tot05.getCell(1).value = 'TOTAL';
  tot05.getCell(3).value = '40 Subject Slots';
  [6, 7, 8, 9, 10, 11].forEach(c => {
    const L = colLetter(c);
    tot05.getCell(c).value = { formula: `=SUM(${L}5:${L}44)` };
    tot05.getCell(c).numFmt = '#,##0';
    tot05.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' };
  });
  tot05.getCell(12).value = { formula: '=IFERROR(J45/I45,0)' };
  tot05.getCell(12).numFmt = '0.0%';
  tot05.getCell(12).alignment = { vertical: 'middle', horizontal: 'center' };
  styleTotalRow(tot05, 15);
  addExcelTable(ws05, 'tblSubjects', 4, c05Hdrs, db.subjects.length);
  addStatusCF(ws05, 'M5:N44');

  // =========================================================================
  // 06. TEACHER DATABASE
  // =========================================================================
  const ws06 = wb.addWorksheet('06. Teacher Database', { properties: { tabColor: { argb: COLORS.NAVY } } });
  addBanner(ws06, '06. TEACHER MASTER DATABASE (শিক্ষক ডেটাবেজ)', `tblTeachers — ${db.teachers.length} Unique Verified Teacher IDs (Multi-subject faculty like Shohag Sir & Robiul Sir share ONE Teacher ID)`, 14);
  setColWidths(ws06, [11, 22, 16, 26, 26, 11, 12, 14, 12, 12, 18, 14, 11, 38]);

  const c06Hdrs = ['Teacher ID', 'Teacher Name', 'Subject Group', 'Teaching Subjects', 'Assigned Courses', 'Daily Limit', 'Weekly Limit', 'Total Assigned', 'Completed', 'Remaining', 'Availability Summary', 'Verification', 'Status', 'Remarks'];
  c06Hdrs.forEach((h, i) => { ws06.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws06.getRow(4), c06Hdrs.length);

  db.teachers.forEach((t, idx) => {
    const rNum = 5 + idx;
    const r = ws06.getRow(rNum);
    r.height = 24;
    r.getCell(1).value = t.teacherId;
    r.getCell(2).value = t.teacherName;
    r.getCell(3).value = t.subjectGroup;
    r.getCell(4).value = t.teachingSubjects;
    r.getCell(5).value = t.assignedCourses;
    r.getCell(6).value = t.dailyLimit;
    r.getCell(7).value = t.weeklyLimit;
    r.getCell(8).value = { formula: `=COUNTIFS(${SESS}!$D$5:$D$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(9).value = { formula: `=COUNTIFS(${SESS}!$D$5:$D$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Completed")` };
    r.getCell(10).value = { formula: `=MAX(0,H${rNum}-I${rNum})` };
    r.getCell(11).value = { formula: `=COUNTIF('08. Teacher Availability'!C${rNum}:I${rNum},"OK")&" OK / "&COUNTIF('08. Teacher Availability'!C${rNum}:I${rNum},"Unverified")&" Unver"` };
    r.getCell(12).value = t.verificationStatus;
    r.getCell(13).value = t.status;
    r.getCell(14).value = t.remarks;

    for (let col = 1; col <= 14; col++) {
      const isF = [8, 9, 10, 11].includes(col);
      const isI = [2, 3, 4, 5, 6, 7, 12, 13, 14].includes(col);
      const fmt = [6, 7, 8, 9, 10].includes(col) ? '#,##0' : null;
      styleDataCell(r.getCell(col), { isFormula: isF, isInput: isI, align: [2, 3, 4, 5, 14].includes(col) ? 'left' : 'center', bold: col <= 2, numFmt: fmt, alt: idx % 2 === 1 });
    }
    r.getCell(12).dataValidation = { type: 'list', allowBlank: false, formulae: ['"Verified,Unverified"'] };
    r.getCell(13).dataValidation = { type: 'list', allowBlank: false, formulae: [`='30. Validation Lists'!$D$5:$D$6`] };
  });

  const tot06 = ws06.getRow(tTotRow);
  tot06.getCell(1).value = 'TOTAL';
  tot06.getCell(2).value = `${db.teachers.length} Unique Teachers`;
  [8, 9, 10].forEach(c => {
    const L = colLetter(c);
    tot06.getCell(c).value = { formula: `=SUM(${L}5:${L}${tLastRow})` };
    tot06.getCell(c).numFmt = '#,##0';
    tot06.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' };
  });
  styleTotalRow(tot06, 14);
  addExcelTable(ws06, 'tblTeachers', 4, c06Hdrs, db.teachers.length);
  addStatusCF(ws06, `L5:M${tLastRow}`);

  // =========================================================================
  // 07. TEACHER ALLOCATION
  // =========================================================================
  const ws07 = wb.addWorksheet('07. Teacher Allocation', { properties: { tabColor: { argb: COLORS.NAVY } } });
  addBanner(ws07, '07. TEACHER ALLOCATION MATRIX (শিক্ষক-কোর্স-বিষয় বরাদ্দ)', 'tblTeacherAllocation — Many-to-Many Relational Mapping (Teacher ID × Course ID × Subject ID)', 13);
  setColWidths(ws07, [10, 11, 20, 10, 16, 11, 22, 16, 11, 14, 12, 12, 11]);

  const c07Hdrs = ['Alloc ID', 'Teacher ID', 'Teacher Name', 'Course ID', 'Course Name', 'Subject ID', 'Subject Name', 'Subject Group', 'Role', 'Eligible Periods', 'Assigned 6M', 'Completed', 'Status'];
  c07Hdrs.forEach((h, i) => { ws07.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws07.getRow(4), c07Hdrs.length);

  db.teacherAllocations.forEach((a, idx) => {
    const rNum = 5 + idx;
    const r = ws07.getRow(rNum);
    r.height = 20;
    r.getCell(1).value = a.allocId;
    r.getCell(2).value = a.teacherId;
    r.getCell(3).value = { formula: `=IFERROR(INDEX('06. Teacher Database'!$B$5:$B$${tLastRow},MATCH(B${rNum},'06. Teacher Database'!$A$5:$A$${tLastRow},0)),"")` };
    r.getCell(4).value = a.courseId;
    r.getCell(5).value = { formula: `=IFERROR(INDEX('04. Course Database'!$B$5:$B$11,MATCH(D${rNum},'04. Course Database'!$A$5:$A$11,0)),"")` };
    r.getCell(6).value = a.subjectId;
    r.getCell(7).value = { formula: `=IFERROR(INDEX('05. Subject Database'!$C$5:$C$44,MATCH(F${rNum},'05. Subject Database'!$A$5:$A$44,0)),"")` };
    r.getCell(8).value = a.subjectGroup;
    r.getCell(9).value = a.role;
    r.getCell(10).value = a.eligiblePeriods;
    r.getCell(11).value = { formula: `=COUNTIFS(${SESS}!$D$5:$D$${SESS_MAX_ROW},B${rNum},${SESS}!$C$5:$C$${SESS_MAX_ROW},F${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(12).value = { formula: `=COUNTIFS(${SESS}!$D$5:$D$${SESS_MAX_ROW},B${rNum},${SESS}!$C$5:$C$${SESS_MAX_ROW},F${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Completed")` };
    r.getCell(13).value = a.status;

    for (let col = 1; col <= 13; col++) {
      const isF = [3, 5, 7, 11, 12].includes(col);
      const isI = [2, 4, 6, 9, 10, 13].includes(col);
      const fmt = [11, 12].includes(col) ? '#,##0' : null;
      styleDataCell(r.getCell(col), { isFormula: isF, isInput: isI, align: [3, 5, 7, 8].includes(col) ? 'left' : 'center', bold: col === 1, numFmt: fmt, alt: idx % 2 === 1 });
    }
  });
  addExcelTable(ws07, 'tblTeacherAllocation', 4, c07Hdrs, db.teacherAllocations.length);
  addStatusCF(ws07, `M5:M${4 + db.teacherAllocations.length}`);

  // =========================================================================
  // 08. TEACHER AVAILABILITY
  // =========================================================================
  const ws08 = wb.addWorksheet('08. Teacher Availability', { properties: { tabColor: { argb: COLORS.YELLOW_FG } } });
  addBanner(ws08, '08. WEEKLY TEACHER AVAILABILITY (শিক্ষকদের সাপ্তাহিক প্রাপ্যতা)', 'tblAvailability — OK = Available | - = Not Available | Unverified = Blank cell (Fujail Sir Thu) — Loaded from Uploaded 21-Teacher Availability Image', 11);
  setColWidths(ws08, [11, 22, 13, 13, 13, 13, 13, 13, 13, 14, 34]);

  const c08Hdrs = ['Teacher ID', 'Teacher Name', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Verification', 'Source Reference'];
  c08Hdrs.forEach((h, i) => { ws08.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws08.getRow(4), c08Hdrs.length);

  db.availability.forEach((av, idx) => {
    const rNum = 5 + idx;
    const r = ws08.getRow(rNum);
    r.height = 22;
    r.getCell(1).value = av.teacherId;
    r.getCell(2).value = { formula: `=IFERROR(INDEX('06. Teacher Database'!$B$5:$B$${tLastRow},MATCH(A${rNum},'06. Teacher Database'!$A$5:$A$${tLastRow},0)),"")` };
    const days = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    days.forEach((d, di) => {
      const cell = r.getCell(3 + di);
      cell.value = av[d];
      styleDataCell(cell, { isInput: true, align: 'center', bold: true, alt: idx % 2 === 1 });
      cell.dataValidation = { type: 'list', allowBlank: false, formulae: [`='30. Validation Lists'!$E$5:$E$7`] };
    });
    r.getCell(10).value = av.verificationStatus;
    r.getCell(11).value = av.sourceReference;
    styleDataCell(r.getCell(1), { align: 'center', bold: true, alt: idx % 2 === 1 });
    styleDataCell(r.getCell(2), { isFormula: true, align: 'left', bold: true, alt: idx % 2 === 1 });
    styleDataCell(r.getCell(10), { isInput: true, align: 'center', bold: true, alt: idx % 2 === 1 });
    styleDataCell(r.getCell(11), { align: 'left', alt: idx % 2 === 1 });
  });
  const tot08 = ws08.getRow(tTotRow);
  tot08.getCell(1).value = 'DAILY OK';
  tot08.getCell(2).value = 'Available Teachers per Weekday';
  for (let col = 3; col <= 9; col++) {
    const L = colLetter(col);
    tot08.getCell(col).value = { formula: `=COUNTIF(${L}5:${L}${tLastRow},"OK")` };
    tot08.getCell(col).numFmt = '#,##0';
    tot08.getCell(col).alignment = { vertical: 'middle', horizontal: 'center' };
  }
  tot08.getCell(10).value = { formula: `=COUNTIF(J5:J${tLastRow},"Verified")&" / "&${db.teachers.length}` };
  tot08.getCell(10).alignment = { vertical: 'middle', horizontal: 'center' };
  tot08.getCell(11).value = 'Powers Chart 3 on Dashboard (OK faculty per weekday)';
  styleTotalRow(tot08, 11);
  addExcelTable(ws08, 'tblAvailability', 4, c08Hdrs, db.availability.length);
  addStatusCF(ws08, `C5:J${tLastRow}`);

  // =========================================================================
  // 09. BOOK DATABASE (Includes Source File Extraction Summary + tblBooks)
  // =========================================================================
  const ws09 = wb.addWorksheet('09. Book Database', { properties: { tabColor: { argb: COLORS.NAVY } } });
  addBanner(ws09, '09. SOURCE FILES & BOOK DATABASE (সোর্স ফাইল ও বই ডেটাবেজ)', 'Part A: Source Word File Extraction Status (5 Local .docx + 1 Pending Drive) | Part B: tblBooks (44 Independent Book Records)', 15);
  setColWidths(ws09, [11, 36, 11, 11, 11, 13, 28, 22, 11, 12, 12, 13, 12, 12, 16]);

  ws09.mergeCells('A4:O4');
  ws09.getCell('A4').value = 'PART A: SOURCE WORD (.DOCX) FILE EXTRACTION REPORT';
  ws09.getCell('A4').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws09.getCell('A4').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws09.getRow(4).height = 22;

  const sfHdrs = ['File ID', 'Original File Name', 'Course Name', 'Book Name', 'Subject Scope', 'Author', 'Publisher', 'Total Pages', 'Chapters', 'Topics', 'Source Reference', 'Extraction Status', 'Verification Status', '', ''];
  sfHdrs.slice(0, 13).forEach((h, i) => { ws09.getRow(5).getCell(i + 1).value = h; });
  styleTableHeader(ws09.getRow(5), 13, COLORS.SLATE);

  db.sourceFiles.forEach((sf, idx) => {
    const r = ws09.getRow(6 + idx);
    r.height = 22;
    const vals = [sf.fileId, sf.fileName, sf.courseName, sf.bookName, sf.subjectName, sf.author, sf.publisher, sf.totalPages, sf.totalChapters, sf.totalTopics, sf.sourceReference, sf.extractionStatus, sf.verificationStatus];
    vals.forEach((v, ci) => {
      r.getCell(ci + 1).value = v;
      styleDataCell(r.getCell(ci + 1), { align: [0, 7, 8, 9].includes(ci) ? 'center' : 'left', numFmt: [7, 8, 9].includes(ci) ? '#,##0' : null, alt: idx % 2 === 1 });
    });
  });

  ws09.mergeCells('A13:O13');
  ws09.getCell('A13').value = 'PART B: BOOK MASTER DATABASE (tblBooks — Every subject/book module from Word files kept independent)';
  ws09.getCell('A13').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws09.getCell('A13').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws09.getRow(13).height = 22;

  const bkHdrs = ['Book ID', 'Book Name', 'Course ID', 'Course Name', 'Subject ID', 'Source File ID', 'Author', 'Publisher', 'Total Pages', 'Chapters', 'Topics', 'Planned Classes', 'Completed', 'Remaining', 'Completion Status'];
  bkHdrs.forEach((h, i) => { ws09.getRow(14).getCell(i + 1).value = h; });
  styleTableHeader(ws09.getRow(14), bkHdrs.length);

  db.books.forEach((b, idx) => {
    const rNum = 15 + idx;
    const r = ws09.getRow(rNum);
    r.height = 22;
    r.getCell(1).value = b.bookId;
    r.getCell(2).value = b.bookName;
    r.getCell(3).value = b.courseId;
    r.getCell(4).value = b.courseName;
    r.getCell(5).value = b.subjectId;
    r.getCell(6).value = b.sourceFileId;
    r.getCell(7).value = b.author;
    r.getCell(8).value = b.publisher;
    r.getCell(9).value = b.totalPages;
    r.getCell(10).value = b.totalChapters;
    r.getCell(11).value = b.totalTopics;
    r.getCell(12).value = { formula: `=COUNTIFS(${SESS}!$E$5:$E$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(13).value = { formula: `=COUNTIFS(${SESS}!$E$5:$E$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Completed")` };
    r.getCell(14).value = { formula: `=MAX(0,L${rNum}-M${rNum})` };
    r.getCell(15).value = { formula: `=IF(L${rNum}=0,"Pending",IF(M${rNum}=0,"Not Started",IF(M${rNum}>=L${rNum},"Completed","In Progress")))` };

    for (let col = 1; col <= 15; col++) {
      const isF = [12, 13, 14, 15].includes(col);
      const fmt = [9, 10, 11, 12, 13, 14].includes(col) ? '#,##0' : null;
      styleDataCell(r.getCell(col), { isFormula: isF, align: [2, 4, 7, 8].includes(col) ? 'left' : 'center', bold: col <= 2, numFmt: fmt, alt: idx % 2 === 1 });
    }
  });
  addStatusCF(ws09, `O15:O${14 + db.books.length}`);

  // =========================================================================
  // 10. TABLE OF CONTENTS (Complete TOC Rows + Sub-Topics + Day/Teacher Link)
  // =========================================================================
  const topicById10 = new Map((db.topics || []).map(tp => [tp.topicId, tp]));
  const chapById10 = new Map((db.chapters || []).map(ch => [ch.chapterId, ch]));
  const bookById10 = new Map((db.books || []).map(bk => [bk.bookId, bk]));
  const tocIds = new Set(db.tocEntries.map(t => t.topicId));
  const combinedTocRows = db.tocEntries.map(t => {
    const liveTp = topicById10.get(t.topicId);
    const liveCh = chapById10.get(t.chapterId);
    const liveBk = bookById10.get(t.bookId);
    return {
      ...t,
      bookName: liveBk?.bookName || t.bookName,
      chapterNo: liveCh?.chapterNo || t.chapterNo,
      chapterName: liveCh?.chapterName || t.chapterName,
      topicNo: liveTp?.topicNo || t.topicNo,
      topicName: liveTp?.topicName || t.topicName,
      pageNumber: liveTp?.pageNumber || t.pageNumber,
      verification: liveTp?.verification || t.verification,
      subTopics: liveTp?.subTopics || t.subTopics || []
    };
  });
  for (const tp of db.topics || []) {
    if (!tocIds.has(tp.topicId)) {
      const ch = chapById10.get(tp.chapterId);
      const bk = bookById10.get(tp.bookId);
      combinedTocRows.push({
        fileId: bk?.sourceFileId || 'WEB-ADDED',
        bookId: tp.bookId,
        fileName: 'Course Content Manager (Web)',
        bookName: bk?.bookName || tp.bookId,
        courseId: tp.courseId,
        courseName: bk?.courseName || tp.courseId,
        subjectName: bk?.subjectName || tp.subjectId,
        sectionName: ch?.chapterName || '',
        chapterId: tp.chapterId,
        chapterNo: ch?.chapterNo || '',
        chapterName: ch?.chapterName || '',
        topicId: tp.topicId,
        topicNo: tp.topicNo,
        topicName: tp.topicName,
        pageNumber: tp.pageNumber,
        sourceReference: tp.sourceReference,
        verification: tp.verification,
        subTopics: tp.subTopics || []
      });
    }
  }

  const ws10 = wb.addWorksheet('10. Table of Contents', { properties: { tabColor: { argb: '0369A1' } } });
  addBanner(ws10, '10. COMPLETE EXTRACTED TABLE OF CONTENTS & SUB-TOPICS (পূর্ণাঙ্গ সূচিপত্র ও সাব-টপিক)', `tblTOC — ${combinedTocRows.length} Topics with Sub-Topics & live Scheduled Date / Teacher lookup from Class Sessions`, 19);
  setColWidths(ws10, [10, 10, 28, 34, 16, 22, 11, 14, 38, 11, 13, 44, 13, 30, 13, 38, 14, 15, 22]);

  const c10Hdrs = ['File ID', 'Book ID', 'File Name', 'Book Name', 'Course Name', 'Subject Name', 'Chapter ID', 'Chapter No.', 'Chapter Name', 'Topic ID', 'Topic No.', 'Topic Name', 'Page Number', 'Source Reference', 'Verification', 'Sub-Topics', 'Scheduled Classes', 'Scheduled Date', 'Assigned Teacher'];
  c10Hdrs.forEach((h, i) => { ws10.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws10.getRow(4), c10Hdrs.length);

  combinedTocRows.forEach((t, idx) => {
    const rNum = 5 + idx;
    const r = ws10.getRow(rNum);
    r.height = 20;
    const subText = (t.subTopics || []).map((st, sIdx) => `${sIdx + 1}. ${st.title}${st.completed ? ' [Done]' : ''}`).join(' | ');
    const vals = [t.fileId, t.bookId, t.fileName, t.bookName, t.courseName, t.subjectName, t.chapterId, t.chapterNo, t.chapterName, t.topicId, t.topicNo, t.topicName, t.pageNumber, t.sourceReference, t.verification, subText];
    vals.forEach((v, ci) => {
      r.getCell(ci + 1).value = v;
      styleDataCell(r.getCell(ci + 1), { isInput: [7, 8, 10, 11, 12, 14, 15].includes(ci), align: [0, 1, 6, 7, 9, 10, 12, 14].includes(ci) ? 'center' : 'left', alt: idx % 2 === 1 });
    });
    r.getCell(17).value = { formula: `=COUNTIFS(${SESS}!$G$5:$G$${SESS_MAX_ROW},J${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(18).value = { formula: `=IFERROR(INDEX(${SESS}!$I$5:$I$${SESS_MAX_ROW},MATCH(J${rNum},${SESS}!$G$5:$G$${SESS_MAX_ROW},0)),IFERROR(INDEX(${SESS}!$I$5:$I$${SESS_MAX_ROW},MATCH(G${rNum},${SESS}!$F$5:$F$${SESS_MAX_ROW},0)),"Not Assigned"))` };
    r.getCell(19).value = { formula: `=IFERROR(INDEX(${SESS}!$AA$5:$AA$${SESS_MAX_ROW},MATCH(J${rNum},${SESS}!$G$5:$G$${SESS_MAX_ROW},0)),IFERROR(INDEX(${SESS}!$AA$5:$AA$${SESS_MAX_ROW},MATCH(G${rNum},${SESS}!$F$5:$F$${SESS_MAX_ROW},0)),"—"))` };
    styleDataCell(r.getCell(17), { isFormula: true, align: 'center', numFmt: '#,##0', alt: idx % 2 === 1 });
    styleDataCell(r.getCell(18), { isFormula: true, align: 'center', numFmt: 'yyyy-mm-dd', alt: idx % 2 === 1 });
    styleDataCell(r.getCell(19), { isFormula: true, align: 'left', alt: idx % 2 === 1 });
  });
  addExcelTable(ws10, 'tblTOC', 4, c10Hdrs, combinedTocRows.length);
  addStatusCF(ws10, `O5:O${4 + combinedTocRows.length}`);

  // =========================================================================
  // 11. CHAPTER & TOPIC DATABASE (Chapters connected to Class Sessions & Teacher)
  // =========================================================================
  const ws11 = wb.addWorksheet('11. Chapter & Topic Database', { properties: { tabColor: { argb: '0369A1' } } });
  addBanner(ws11, '11. CHAPTER & TOPIC PROGRESS DATABASE (অধ্যায় ও টপিক অগ্রগতি)', `tblChapters — ${db.chapters.length} Chapters linked to Book ID, Subject ID, Scheduled Date & Teacher`, 16);
  setColWidths(ws11, [12, 10, 10, 11, 14, 44, 11, 13, 13, 12, 12, 13, 14, 13, 15, 22]);

  const c11Hdrs = ['Chapter ID', 'Book ID', 'Course ID', 'Subject ID', 'Chapter No.', 'Chapter Name', 'Topics Count', 'Page Number', 'Planned Classes', 'Completed', 'Remaining', 'Completion %', 'Status', 'Verification', 'First Scheduled Date', 'Assigned Teacher'];
  c11Hdrs.forEach((h, i) => { ws11.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws11.getRow(4), c11Hdrs.length);

  db.chapters.forEach((ch, idx) => {
    const rNum = 5 + idx;
    const r = ws11.getRow(rNum);
    r.height = 20;
    r.getCell(1).value = ch.chapterId;
    r.getCell(2).value = ch.bookId;
    r.getCell(3).value = ch.courseId;
    r.getCell(4).value = ch.subjectId;
    r.getCell(5).value = ch.chapterNo;
    r.getCell(6).value = ch.chapterName;
    r.getCell(7).value = ch.topicCount;
    r.getCell(8).value = ch.pageNumber;
    r.getCell(9).value = { formula: `=COUNTIFS(${SESS}!$F$5:$F$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(10).value = { formula: `=COUNTIFS(${SESS}!$F$5:$F$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Completed")` };
    r.getCell(11).value = { formula: `=MAX(0,I${rNum}-J${rNum})` };
    r.getCell(12).value = { formula: `=IFERROR(J${rNum}/I${rNum},0)` };
    r.getCell(13).value = { formula: `=IF(I${rNum}=0,"Not Started",IF(J${rNum}=0,"Not Started",IF(J${rNum}>=I${rNum},"Completed","In Progress")))` };
    r.getCell(14).value = ch.verification;
    r.getCell(15).value = { formula: `=IFERROR(INDEX(${SESS}!$I$5:$I$${SESS_MAX_ROW},MATCH(A${rNum},${SESS}!$F$5:$F$${SESS_MAX_ROW},0)),"Not Assigned")` };
    r.getCell(16).value = { formula: `=IFERROR(INDEX(${SESS}!$AA$5:$AA$${SESS_MAX_ROW},MATCH(A${rNum},${SESS}!$F$5:$F$${SESS_MAX_ROW},0)),"—")` };

    for (let col = 1; col <= 16; col++) {
      const isF = [9, 10, 11, 12, 13, 15, 16].includes(col);
      const fmt = col === 12 ? '0.0%' : col === 15 ? 'yyyy-mm-dd' : ([7, 9, 10, 11].includes(col) ? '#,##0' : null);
      styleDataCell(r.getCell(col), { isFormula: isF, isInput: [5, 6, 8, 14].includes(col), align: col === 6 || col === 16 ? 'left' : 'center', numFmt: fmt, alt: idx % 2 === 1 });
    }
  });
  addExcelTable(ws11, 'tblChapters', 4, c11Hdrs, db.chapters.length);
  addStatusCF(ws11, `M5:N${4 + db.chapters.length}`);

  // =========================================================================
  // 12. CLASS DISTRIBUTION (Proposal + Admin Approval + Mismatch Warning)
  // =========================================================================
  const ws12 = wb.addWorksheet('12. Class Distribution', { properties: { tabColor: { argb: COLORS.YELLOW_FG } } });
  addBanner(ws12, '12. SUBJECT-WISE CLASS DISTRIBUTION PROPOSAL (বিষয়ভিত্তিক ক্লাস বণ্টন প্রস্তাব)', 'tblClassDistribution — Edit "Approved Classes" (Cream) after Admin Review. System flags mismatch if SUM(Approved) <> Course Target!', 13);
  setColWidths(ws12, [10, 14, 10, 22, 11, 11, 11, 13, 14, 12, 18, 13, 36]);

  // Course-level Reconciliation Summary Box at top (Rows 5-13)
  ws12.mergeCells('A4:F4');
  ws12.getCell('A4').value = 'COURSE QUOTA RECONCILIATION CHECK (কোর্স টোটাল যাচাই)';
  ws12.getCell('A4').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws12.getCell('A4').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws12.getRow(4).height = 22;

  const recHdrs = ['Course', 'Target Classes', 'Approved Sum', 'Difference', 'Validation Status', 'Admin Note'];
  recHdrs.forEach((h, i) => { ws12.getRow(5).getCell(i + 1).value = h; });
  styleTableHeader(ws12.getRow(5), 6, COLORS.SLATE);

  const mainCourses = db.courses.filter(c => c.courseType === 'Main');
  mainCourses.forEach((c, idx) => {
    const rNum = 6 + idx;
    const r = ws12.getRow(rNum);
    r.height = 20;
    r.getCell(1).value = c.courseName;
    r.getCell(2).value = { formula: `='04. Course Database'!J${5 + idx}` };
    r.getCell(3).value = { formula: `=SUMIF($B$16:$B$55,A${rNum},$I$16:$I$55)` };
    r.getCell(4).value = { formula: `=C${rNum}-B${rNum}` };
    r.getCell(5).value = { formula: `=IF(D${rNum}=0,"OK","MISMATCH")` };
    r.getCell(6).value = c.courseType === 'Main' ? 'Must match Course Total' : '';
    [1, 2, 3, 4, 5, 6].forEach(col => {
      styleDataCell(r.getCell(col), { isFormula: col >= 2 && col <= 5, align: col === 1 || col === 6 ? 'left' : 'center', bold: col === 1 || col === 5, numFmt: [2, 3, 4].includes(col) ? '#,##0' : null });
    });
  });

  // Grand total reconciliation row (Row 13? Wait: 6..10 are 5 courses, let's put TOTAL at Row 11, and prominent Warning banner at Row 13!)
  const recTot = ws12.getRow(11);
  recTot.getCell(1).value = 'MAIN TOTAL';
  recTot.getCell(2).value = { formula: '=SUM(B6:B10)' };
  recTot.getCell(3).value = { formula: '=SUM(C6:C10)' };
  recTot.getCell(4).value = { formula: '=ABS(B6-C6)+ABS(B7-C7)+ABS(B8-C8)+ABS(B9-C9)+ABS(B10-C10)' };
  recTot.getCell(5).value = { formula: '=IF(D11=0,"OK","MISMATCH")' };
  recTot.getCell(6).value = { formula: '=IF(D11=0,"All 5 main courses match (3,258)","WARNING: Subject Approved Sum <> Course Total!")' };
  styleTotalRow(recTot, 6);
  [2, 3, 4].forEach(c => { recTot.getCell(c).numFmt = '#,##0'; recTot.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' }; });
  recTot.getCell(5).alignment = { vertical: 'middle', horizontal: 'center' };

  // Also put alias at Row 13 for Dashboard reference ('12. Class Distribution'!D13 & E13)
  ws12.mergeCells('A13:C13');
  ws12.getCell('A13').value = 'OVERALL VALIDATION STATUS:';
  ws12.getCell('A13').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.NAVY } };
  ws12.getCell('D13').value = { formula: '=D11' };
  ws12.getCell('E13').value = { formula: '=E11' };
  styleDataCell(ws12.getCell('D13'), { isFormula: true, align: 'center', bold: true, numFmt: '#,##0' });
  styleDataCell(ws12.getCell('E13'), { isFormula: true, align: 'center', bold: true });
  ws12.mergeCells('F13:M13');
  ws12.getCell('F13').value = { formula: '=IF(D13=0,"APPROVED SUM VALIDATED (3,258) — Ready for Routine Generation","MISMATCH WARNING: Adjust Approved Classes so every course matches its target!")' };
  styleDataCell(ws12.getCell('F13'), { isFormula: true, align: 'left', bold: true });
  ws12.getRow(13).height = 24;
  addStatusCF(ws12, 'E6:E13');

  // Detailed Subject Distribution Table (Header Row 15, Data Rows 16..55)
  const d12Hdrs = ['Dist ID', 'Course', 'Subject ID', 'Subject', 'Total Books', 'Chapters', 'Topics', 'Proposed Classes', 'Approved Classes', 'Adjustment', 'Approval Status', 'Verification', 'Proposal Rationale / Notes'];
  d12Hdrs.forEach((h, i) => { ws12.getRow(15).getCell(i + 1).value = h; });
  styleTableHeader(ws12.getRow(15), d12Hdrs.length);

  db.classDistribution.forEach((cd, idx) => {
    const rNum = 16 + idx;
    const r = ws12.getRow(rNum);
    r.height = 22;
    r.getCell(1).value = cd.distId;
    r.getCell(2).value = cd.courseName;
    r.getCell(3).value = cd.subjectId;
    r.getCell(4).value = cd.subjectName;
    r.getCell(5).value = { formula: `='05. Subject Database'!F${5 + idx}` };
    r.getCell(6).value = { formula: `='05. Subject Database'!G${5 + idx}` };
    r.getCell(7).value = { formula: `='05. Subject Database'!H${5 + idx}` };
    r.getCell(8).value = cd.proposedClasses;
    r.getCell(9).value = cd.approvedClasses;
    r.getCell(10).value = { formula: `=I${rNum}-H${rNum}` };
    r.getCell(11).value = cd.approvalStatus;
    r.getCell(12).value = cd.verificationStatus;
    r.getCell(13).value = cd.notes;

    for (let col = 1; col <= 13; col++) {
      const isF = [5, 6, 7, 10].includes(col);
      const isI = [9, 11].includes(col);
      const fmt = [5, 6, 7, 8, 9, 10].includes(col) ? '#,##0' : null;
      styleDataCell(r.getCell(col), { isFormula: isF, isInput: isI, align: [2, 4, 13].includes(col) ? 'left' : 'center', bold: col === 1 || col === 9, numFmt: fmt, alt: idx % 2 === 1 });
    }
    r.getCell(11).dataValidation = { type: 'list', allowBlank: false, formulae: ['"Pending Admin Approval,Approved,Revision Requested"'] };
  });
  const tot12 = ws12.getRow(56);
  tot12.getCell(1).value = 'TOTAL';
  tot12.getCell(4).value = 'All 40 Subject Allocations';
  [5, 6, 7, 8, 9, 10].forEach(c => {
    const L = colLetter(c);
    tot12.getCell(c).value = { formula: `=SUM(${L}16:${L}55)` };
    tot12.getCell(c).numFmt = '#,##0';
    tot12.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' };
  });
  styleTotalRow(tot12, 13);
  addStatusCF(ws12, 'K16:L55');

  // =========================================================================
  // 13. ROOM DATABASE
  // =========================================================================
  const ws13 = wb.addWorksheet('13. Room Database', { properties: { tabColor: { argb: COLORS.NAVY } } });
  addBanner(ws13, '13. ROOM MASTER DATABASE (রুম ডেটাবেজ)', 'tblRooms — Configurable Classrooms (Add/Deactivate rooms anytime without breaking scheduling formulas)', 11);
  setColWidths(ws13, [11, 14, 28, 12, 16, 18, 12, 13, 13, 14, 30]);

  const c13Hdrs = ['Room ID', 'Room Name', 'Assigned Purpose', 'Capacity', 'Room Type', 'Availability', 'Status', 'Scheduled 6M', 'Completed', 'Utilization %', 'Remarks'];
  c13Hdrs.forEach((h, i) => { ws13.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws13.getRow(4), c13Hdrs.length);

  db.rooms.forEach((rm, idx) => {
    const rNum = 5 + idx;
    const r = ws13.getRow(rNum);
    r.height = 22;
    r.getCell(1).value = rm.roomId;
    r.getCell(2).value = rm.roomName;
    r.getCell(3).value = rm.purpose;
    r.getCell(4).value = rm.capacity;
    r.getCell(5).value = rm.roomType;
    r.getCell(6).value = rm.availability;
    r.getCell(7).value = rm.status;
    r.getCell(8).value = { formula: `=COUNTIFS(${SESS}!$N$5:$N$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(9).value = { formula: `=COUNTIFS(${SESS}!$N$5:$N$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Completed")` };
    r.getCell(10).value = { formula: `=IFERROR(H${rNum}/(${SETUP}!$C$7*4),0)` };
    r.getCell(11).value = rm.remarks;

    for (let col = 1; col <= 11; col++) {
      const isF = [8, 9, 10].includes(col);
      const isI = [2, 3, 4, 5, 6, 7, 11].includes(col);
      const fmt = col === 10 ? '0.0%' : ([4, 8, 9].includes(col) ? '#,##0' : null);
      styleDataCell(r.getCell(col), { isFormula: isF, isInput: isI, align: [2, 3, 5, 6, 11].includes(col) ? 'left' : 'center', bold: col <= 2, numFmt: fmt, alt: idx % 2 === 1 });
    }
    r.getCell(7).dataValidation = { type: 'list', allowBlank: false, formulae: [`='30. Validation Lists'!$D$5:$D$6`] };
  });
  const roomLastRow = 4 + db.rooms.length;
  const roomTotRow = roomLastRow + 1;
  const tot13 = ws13.getRow(roomTotRow);
  tot13.getCell(1).value = 'TOTAL';
  tot13.getCell(2).value = `${db.rooms.length} Rooms`;
  tot13.getCell(4).value = { formula: `=SUM(D5:D${roomLastRow})` };
  tot13.getCell(8).value = { formula: `=SUM(H5:H${roomLastRow})` };
  tot13.getCell(9).value = { formula: `=SUM(I5:I${roomLastRow})` };
  tot13.getCell(10).value = { formula: `=IFERROR(H${roomTotRow}/(${db.rooms.length}*'03. Setup'!$C$7*4),0)` };
  styleTotalRow(tot13, 11);
  [4, 8, 9].forEach(c => { tot13.getCell(c).numFmt = '#,##0'; tot13.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' }; });
  tot13.getCell(10).numFmt = '0.0%';
  tot13.getCell(10).alignment = { vertical: 'middle', horizontal: 'center' };
  addExcelTable(ws13, 'tblRooms', 4, c13Hdrs, db.rooms.length);
  addStatusCF(ws13, `G5:G${roomLastRow}`);
}

module.exports = { buildPart1, SESS_MAX_ROW };
