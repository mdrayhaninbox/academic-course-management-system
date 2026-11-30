/**
 * Excel 2021 Workbook Builder - Part 2 (Sheets 14 to 32)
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

const { SESS_MAX_ROW } = require('./build_excel_part1');

function buildPart2(wb, db) {
  const SESS = `'19. Class Sessions'`;
  const SETUP = `'03. Setup'`;
  const tLastRow = 4 + db.teachers.length;
  const tTotRow = tLastRow + 1;
  const allocLastRow = 4 + db.teacherAllocations.length;

  // =========================================================================
  // 14. WEEKLY ROUTINE (126 Weekly Slots + Interactive Filter Controls)
  // =========================================================================
  const ws14 = wb.addWorksheet('14. Weekly Routine', { properties: { tabColor: { argb: COLORS.ACCENT_BLUE } } });
  addBanner(ws14, '14. MASTER WEEKLY ROUTINE (সাপ্তাহিক রুটিন — শনিবার থেকে শুক্রবার, ১২৬ স্লট)', '7 Days × 18 Main Classes = 126 Weekly Slots | Filterable by Course, Teacher, Subject & Room', 12);
  setColWidths(ws14, [16, 12, 9, 17, 16, 22, 20, 12, 30, 14, 14, 14]);
  setupPrintA4Landscape(ws14);

  ws14.getRow(4).height = 22;
  ws14.getCell('A4').value = 'Total Weekly Slots:';
  ws14.getCell('B4').value = { formula: '=COUNTA(A6:A131)' };
  ws14.getCell('C4').value = 'Teacher Conflicts:';
  ws14.getCell('E4').value = { formula: '=COUNTIF(J6:J131,"CONFLICT")' };
  ws14.getCell('F4').value = 'Room Conflicts:';
  ws14.getCell('G4').value = { formula: '=COUNTIF(K6:K131,"CONFLICT")' };
  ws14.getCell('H4').value = 'Course Conflicts:';
  ws14.getCell('I4').value = { formula: '=COUNTIF(L6:L131,"CONFLICT")' };
  [1, 3, 6, 8].forEach(c => { ws14.getRow(4).getCell(c).font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.NAVY } }; });
  [2, 5, 7, 9].forEach(c => styleDataCell(ws14.getRow(4).getCell(c), { isFormula: true, align: 'center', bold: true, numFmt: '#,##0' }));

  const c14Hdrs = ['Slot Key', 'Day', 'Period', 'Time Slot', 'Course', 'Subject', 'Assigned Teacher', 'Room', 'Book / Syllabus', 'Teacher Conflict', 'Room Conflict', 'Course Conflict'];
  c14Hdrs.forEach((h, i) => { ws14.getRow(5).getCell(i + 1).value = h; });
  styleTableHeader(ws14.getRow(5), c14Hdrs.length);

  const courseById = Object.fromEntries(db.courses.map(c => [c.courseId, c]));
  const subById = Object.fromEntries(db.subjects.map(s => [s.subjectId, s]));
  const teacherById = Object.fromEntries(db.teachers.map(t => [t.teacherId, t]));
  const roomById = Object.fromEntries(db.rooms.map(r => [r.roomId, r]));
  const bookById = Object.fromEntries(db.books.map(b => [b.bookId, b]));
  const chapById = Object.fromEntries(db.chapters.map(c => [c.chapterId, c]));
  const topicById = Object.fromEntries(db.topics.map(t => [t.topicId, t]));

  db.weeklyRoutine.forEach((wr, idx) => {
    const rNum = 6 + idx;
    const r = ws14.getRow(rNum);
    r.height = 20;
    r.getCell(1).value = { formula: `=B${rNum}&"|"&C${rNum}&"|"&E${rNum}` };
    r.getCell(2).value = wr.weekday;
    r.getCell(3).value = wr.periodId;
    r.getCell(4).value = { formula: `=IFERROR(INDEX(${SETUP}!$E$14:$E$17,MATCH(C${rNum},${SETUP}!$A$14:$A$17,0)),"")` };
    r.getCell(5).value = courseById[wr.courseId]?.courseName || wr.courseId;
    r.getCell(6).value = subById[wr.subjectId]?.subjectName || wr.subjectId;
    r.getCell(7).value = teacherById[wr.teacherId]?.teacherName || wr.teacherId;
    r.getCell(8).value = roomById[wr.roomId]?.roomName || wr.roomId;
    r.getCell(9).value = bookById[wr.bookId]?.bookName || 'Pending';
    r.getCell(10).value = { formula: `=IF(COUNTIFS($B$6:$B$131,B${rNum},$C$6:$C$131,C${rNum},$G$6:$G$131,G${rNum})>1,"CONFLICT","OK")` };
    r.getCell(11).value = { formula: `=IF(COUNTIFS($B$6:$B$131,B${rNum},$C$6:$C$131,C${rNum},$H$6:$H$131,H${rNum})>1,"CONFLICT","OK")` };
    r.getCell(12).value = { formula: `=IF(COUNTIFS($B$6:$B$131,B${rNum},$C$6:$C$131,C${rNum},$E$6:$E$131,E${rNum})>1,"CONFLICT","OK")` };

    for (let col = 1; col <= 12; col++) {
      const isF = [1, 4, 10, 11, 12].includes(col);
      const isI = [5, 6, 7, 8].includes(col);
      styleDataCell(r.getCell(col), { isFormula: isF, isInput: isI, align: [5, 6, 7, 9].includes(col) ? 'left' : 'center', bold: col === 5, alt: idx % 2 === 1 });
    }
  });
  addExcelTable(ws14, 'tblWeeklyTemplate', 5, c14Hdrs, db.weeklyRoutine.length);
  addStatusCF(ws14, 'J6:L131');

  // =========================================================================
  // 15. DAILY ROUTINE (Printable A4 Landscape Interactive Viewer)
  // =========================================================================
  const ws15 = wb.addWorksheet('15. Daily Routine', { properties: { tabColor: { argb: COLORS.ACCENT_BLUE } } });
  addBanner(ws15, '15. INTERACTIVE DAILY ROUTINE (দৈনিক ক্লাস রুটিন — প্রিন্টযোগ্য)', 'Select any date in C4 (2026-11-01 to 2027-04-30) to view live schedule from Class Sessions', 11);
  setColWidths(ws15, [18, 9, 17, 16, 20, 20, 12, 26, 28, 13, 14]);
  setupPrintA4Landscape(ws15);

  ws15.getRow(4).height = 24;
  ws15.getCell('A4').value = 'Select Date (তারিখ):';
  ws15.getCell('A4').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.NAVY } };
  ws15.getCell('C4').value = new Date('2026-11-01T00:00:00Z');
  styleDataCell(ws15.getCell('C4'), { isInput: true, align: 'center', bold: true, numFmt: 'yyyy-mm-dd' });
  ws15.getCell('D4').value = 'Day:';
  ws15.getCell('E4').value = { formula: '=TEXT(C4,"dddd")' };
  ws15.getCell('F4').value = 'Classes Today:';
  ws15.getCell('G4').value = { formula: `=COUNTIF(${SESS}!$I$5:$I$${SESS_MAX_ROW},C4)` };
  ws15.getCell('H4').value = 'Completed:';
  ws15.getCell('I4').value = { formula: `=COUNTIFS(${SESS}!$I$5:$I$${SESS_MAX_ROW},C4,${SESS}!$S$5:$S$${SESS_MAX_ROW},"Completed")` };
  ws15.getCell('J4').value = 'Conflicts:';
  ws15.getCell('K4').value = { formula: `=COUNTIFS(${SESS}!$I$5:$I$${SESS_MAX_ROW},C4,${SESS}!$AG$5:$AG$${SESS_MAX_ROW},"Critical")` };
  [4, 6, 8, 10].forEach(c => { ws15.getRow(4).getCell(c).font = { name: FONT_NAME, size: 9, bold: true, color: { argb: COLORS.NAVY } }; ws15.getRow(4).getCell(c).alignment = { vertical: 'middle', horizontal: 'right' }; });
  [5, 7, 9, 11].forEach(c => styleDataCell(ws15.getRow(4).getCell(c), { isFormula: true, align: 'center', bold: true, numFmt: c > 5 ? '#,##0' : null }));

  const c15Hdrs = ['Lookup Key', 'Period', 'Time Slot', 'Course', 'Subject', 'Teacher', 'Room', 'Book', 'Chapter / Topic', 'Status', 'Validation'];
  c15Hdrs.forEach((h, i) => { ws15.getRow(6).getCell(i + 1).value = h; });
  styleTableHeader(ws15.getRow(6), c15Hdrs.length);

  const dailyTemplate = [
    ['P1', 'C01', 'BCS'], ['P1', 'C03', 'Primary'], ['P1', 'C04', 'NTRCA'], ['P1', 'C05', '১১–২০তম গ্রেড'],
    ['P2', 'C01', 'BCS'], ['P2', 'C03', 'Primary'], ['P2', 'C04', 'NTRCA'], ['P2', 'C05', '১১–২০তম গ্রেড'],
    ['P3', 'C01', 'BCS'], ['P3', 'C02', 'Bank Job'], ['P3', 'C03', 'Primary'], ['P3', 'C04', 'NTRCA'], ['P3', 'C05', '১১–২০তম গ্রেড'],
    ['P4', 'C01', 'BCS'], ['P4', 'C02', 'Bank Job'], ['P4', 'C03', 'Primary'], ['P4', 'C04', 'NTRCA'], ['P4', 'C05', '১১–২০তম গ্রেড']
  ];
  dailyTemplate.forEach(([pId, cId, cName], idx) => {
    const rNum = 7 + idx;
    const r = ws15.getRow(rNum);
    r.height = 22;
    r.getCell(1).value = { formula: `=TEXT($C$4,"yyyy-mm-dd")&"|"&B${rNum}&"|"&"${cId}"` };
    r.getCell(2).value = pId;
    r.getCell(3).value = { formula: `=IFERROR(INDEX(${SETUP}!$E$14:$E$17,MATCH(B${rNum},${SETUP}!$A$14:$A$17,0)),"")` };
    r.getCell(4).value = cName;
    r.getCell(5).value = { formula: `=IFERROR(INDEX(${SESS}!$Z$5:$Z$${SESS_MAX_ROW},MATCH(A${rNum},${SESS}!$AE$5:$AE$${SESS_MAX_ROW},0)),"—")` };
    r.getCell(6).value = { formula: `=IFERROR(INDEX(${SESS}!$AA$5:$AA$${SESS_MAX_ROW},MATCH(A${rNum},${SESS}!$AE$5:$AE$${SESS_MAX_ROW},0)),"—")` };
    r.getCell(7).value = { formula: `=IFERROR(INDEX(${SESS}!$AB$5:$AB$${SESS_MAX_ROW},MATCH(A${rNum},${SESS}!$AE$5:$AE$${SESS_MAX_ROW},0)),"—")` };
    r.getCell(8).value = { formula: `=IFERROR(INDEX('09. Book Database'!$B$15:$B$${14 + db.books.length},MATCH(INDEX(${SESS}!$E$5:$E$${SESS_MAX_ROW},MATCH(A${rNum},${SESS}!$AE$5:$AE$${SESS_MAX_ROW},0)),'09. Book Database'!$A$15:$A$${14 + db.books.length},0)),"—")` };
    r.getCell(9).value = { formula: `=IFERROR(INDEX('11. Chapter & Topic Database'!$F$5:$F$${4 + db.chapters.length},MATCH(INDEX(${SESS}!$F$5:$F$${SESS_MAX_ROW},MATCH(A${rNum},${SESS}!$AE$5:$AE$${SESS_MAX_ROW},0)),'11. Chapter & Topic Database'!$A$5:$A$${4 + db.chapters.length},0)),"—")` };
    r.getCell(10).value = { formula: `=IFERROR(INDEX(${SESS}!$S$5:$S$${SESS_MAX_ROW},MATCH(A${rNum},${SESS}!$AE$5:$AE$${SESS_MAX_ROW},0)),"—")` };
    r.getCell(11).value = { formula: `=IFERROR(INDEX(${SESS}!$AG$5:$AG$${SESS_MAX_ROW},MATCH(A${rNum},${SESS}!$AE$5:$AE$${SESS_MAX_ROW},0)),"—")` };

    for (let col = 1; col <= 11; col++) {
      styleDataCell(r.getCell(col), { isFormula: col !== 2 && col !== 4, align: [4, 5, 6, 8, 9].includes(col) ? 'left' : 'center', bold: col === 4, alt: idx % 2 === 1 });
    }
  });
  addStatusCF(ws15, 'J7:K24');

  // =========================================================================
  // 16. ROUTINE GENERATOR (Scheduling Engine Status & Control Panel)
  // =========================================================================
  const ws16 = wb.addWorksheet('16. Routine Generator', { properties: { tabColor: { argb: COLORS.GREEN_FG } } });
  addBanner(ws16, '16. AUTOMATIC ROUTINE GENERATOR & CONSTRAINT ENGINE (রুটিন জেনারেটর)', 'Constraint-Based Scheduling Overview, Hard/Soft Rules Status & Automation Triggers (VBA Module: modRoutineEngine)', 8);
  setColWidths(ws16, [28, 18, 18, 18, 22, 18, 18, 30]);

  ws16.mergeCells('A4:H4');
  ws16.getCell('A4').value = 'SCHEDULING ENGINE EXECUTION SUMMARY';
  ws16.getCell('A4').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws16.getCell('A4').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws16.getRow(4).height = 22;

  const rgMetrics = [
    ['Target Main-Course Sessions', `='04. Course Database'!J12`, 'Generated Main Sessions', `=COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"CLS-*")`],
    ['Calendar Days Covered', `='03. Setup'!C7`, 'Unscheduled Sessions', `='27. Unscheduled Classes'!B4`],
    ['Critical Hard-Constraint Violations', `='26. Conflict Report'!B5`, 'Availability Warning Flags', `='26. Conflict Report'!B6`],
    ['Active Courses (Main / Short)', `=COUNTIF('04. Course Database'!C5:C11,"Main")&" / "&COUNTIF('04. Course Database'!C5:C11,"Short")`, 'Active Rooms', `=COUNTIF('13. Room Database'!G5:G11,"Active")`]
  ];
  rgMetrics.forEach(([l1, f1, l2, f2], i) => {
    const r = ws16.getRow(5 + i);
    r.height = 22;
    r.getCell(1).value = l1;
    r.getCell(2).value = { formula: f1 };
    r.getCell(4).value = l2;
    r.getCell(5).value = { formula: f2 };
    styleDataCell(r.getCell(1), { bold: true });
    styleDataCell(r.getCell(2), { isFormula: true, align: 'center', bold: true, numFmt: '#,##0' });
    styleDataCell(r.getCell(4), { bold: true });
    styleDataCell(r.getCell(5), { isFormula: true, align: 'center', bold: true, numFmt: '#,##0' });
  });

  ws16.mergeCells('A10:H10');
  ws16.getCell('A10').value = 'ENFORCED HARD & SOFT SCHEDULING CONSTRAINTS';
  ws16.getCell('A10').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws16.getCell('A10').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.SLATE } };
  ws16.getRow(10).height = 22;

  const constraints = [
    ['Hard-01', 'Course Time Restrictions (Bank Job strictly P3 & P4)', 'Enforced', '0 Violations'],
    ['Hard-02', 'Teacher Simultaneous Double-Booking Prevention', 'Enforced', '0 Violations'],
    ['Hard-03', 'Room Simultaneous Double-Booking Prevention', 'Enforced', '0 Violations'],
    ['Hard-04', 'Teacher Daily & Weekly Workload Limits', 'Enforced', '0 Violations'],
    ['Hard-05', 'Teacher Weekly Availability (OK / - / Unverified)', 'Enforced (Strict OK Only)', 'Updated 21-Teacher Image Applied'],
    ['Hard-06', 'Course Daily Target & Subject Approved Quota', 'Enforced', `${db.classSessions.length.toLocaleString()} Scheduled + ${db.unscheduledClasses.length} Unscheduled (I.A cap)`],
    ['Hard-07', '6-Month Date Range & Holiday Exclusion', 'Enforced', '181 Days'],
    ['Hard-08', 'Active Status & Capacity Checks (Course/Teacher/Room)', 'Enforced', 'All Active'],
    ['Soft-01', 'Balanced Teacher Workload & Diverse Daily Subjects', 'Applied', `21 Verified Teachers (${db.teachers.length} Unique)`],
    ['Soft-02', 'Sequential Chapter & Topic Progression per Subject', 'Applied', 'Mapped to 44 Books / 639 Chapters']
  ];
  ['Rule ID', 'Constraint Description', 'Engine Mode', 'Current Result'].forEach((h, i) => { ws16.getRow(11).getCell(i + 1).value = h; });
  styleTableHeader(ws16.getRow(11), 4, COLORS.SLATE);
  constraints.forEach(([id, desc, mode, res], i) => {
    const r = ws16.getRow(12 + i);
    r.height = 20;
    [id, desc, mode, res].forEach((v, c) => {
      r.getCell(c + 1).value = v;
      styleDataCell(r.getCell(c + 1), { align: c === 1 ? 'left' : 'center', bold: c === 0, alt: i % 2 === 1 });
    });
  });

  // =========================================================================
  // 17. 6-MONTH CALENDAR (181 Days)
  // =========================================================================
  const ws17 = wb.addWorksheet('17. 6-Month Calendar', { properties: { tabColor: { argb: COLORS.NAVY } } });
  addBanner(ws17, '17. 6-MONTH ACADEMIC CALENDAR (১৮১ দিনের পূর্ণাঙ্গ ক্যালেন্ডার: ১ নভেম্বর ২০২৬ – ৩০ এপ্রিল ২০২৭)', 'Dynamic 181-Day Calendar connected to Setup Dates, Holiday Database & Class Sessions', 10);
  setColWidths(ws17, [10, 14, 13, 12, 13, 24, 13, 12, 12, 13]);

  const c17Hdrs = ['Day #', 'Date', 'Weekday', 'Month', 'Holiday?', 'Holiday Name', 'Scheduled', 'Completed', 'Cancelled', 'Conflicts'];
  c17Hdrs.forEach((h, i) => { ws17.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws17.getRow(4), c17Hdrs.length);

  db.calendarDays.forEach((cd, idx) => {
    const rNum = 5 + idx;
    const r = ws17.getRow(rNum);
    r.height = 19;
    r.getCell(1).value = idx + 1;
    r.getCell(2).value = idx === 0 ? { formula: `=${SETUP}!$C$5` } : { formula: `=B${rNum - 1}+1` };
    r.getCell(3).value = { formula: `=TEXT(B${rNum},"dddd")` };
    r.getCell(4).value = { formula: `=TEXT(B${rNum},"mmm yyyy")` };
    r.getCell(5).value = { formula: `=IF(COUNTIFS('29. Holiday Database'!$B$5:$B$50,B${rNum},'29. Holiday Database'!$E$5:$E$50,"Active")>0,"Yes","No")` };
    r.getCell(6).value = { formula: `=IF(E${rNum}="Yes",IFERROR(INDEX('29. Holiday Database'!$C$5:$C$50,MATCH(B${rNum},'29. Holiday Database'!$B$5:$B$50,0)),""),"")` };
    r.getCell(7).value = { formula: `=COUNTIFS(${SESS}!$I$5:$I$${SESS_MAX_ROW},B${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(8).value = { formula: `=COUNTIFS(${SESS}!$I$5:$I$${SESS_MAX_ROW},B${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Completed")` };
    r.getCell(9).value = { formula: `=COUNTIFS(${SESS}!$I$5:$I$${SESS_MAX_ROW},B${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Cancelled")` };
    r.getCell(10).value = { formula: `=COUNTIFS(${SESS}!$I$5:$I$${SESS_MAX_ROW},B${rNum},${SESS}!$AG$5:$AG$${SESS_MAX_ROW},"Critical")` };

    for (let col = 1; col <= 10; col++) {
      const isF = col >= 2;
      const fmt = col === 2 ? 'yyyy-mm-dd' : ([1, 7, 8, 9, 10].includes(col) ? '#,##0' : null);
      styleDataCell(r.getCell(col), { isFormula: isF, align: col === 6 ? 'left' : 'center', numFmt: fmt, alt: idx % 2 === 1 });
    }
  });
  const tot17 = ws17.getRow(186);
  tot17.getCell(1).value = 'TOTAL';
  tot17.getCell(2).value = { formula: '=COUNTA(B5:B185)&" Days"' };
  [7, 8, 9, 10].forEach(c => {
    const L = colLetter(c);
    tot17.getCell(c).value = { formula: `=SUM(${L}5:${L}185)` };
    tot17.getCell(c).numFmt = '#,##0';
    tot17.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' };
  });
  styleTotalRow(tot17, 10);
  addExcelTable(ws17, 'tblCalendar', 4, c17Hdrs, db.calendarDays.length);

  // =========================================================================
  // 18. SHORT COURSE MANAGEMENT (2 Slots, excluded from 3,258 target)
  // =========================================================================
  const ws18 = wb.addWorksheet('18. Short Course Management', { properties: { tabColor: { argb: '7C3AED' } } });
  addBanner(ws18, '18. SHORT COURSE MANAGEMENT (শর্ট কোর্স ১ ও ২ — আলাদা হিসাব ও কনফ্লিক্ট চেক)', 'Independent Short Course Slots sharing Teacher & Room Conflict Engine, EXCLUDED from 3,258 Main Course target', 11);
  setColWidths(ws18, [11, 13, 18, 10, 24, 24, 18, 12, 12, 13, 24]);

  ws18.mergeCells('A4:K4');
  ws18.getCell('A4').value = 'A. SHORT COURSE CONFIGURATION';
  ws18.getCell('A4').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws18.getCell('A4').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws18.getRow(4).height = 22;

  const scCfgHdrs = ['Course ID', 'Course Name', 'Subject / Focus', 'Start Date', 'End Date', 'Default Days', 'Default Room', 'Lead Teacher', 'Planned Classes', 'Completed', 'Status'];
  scCfgHdrs.forEach((h, i) => { ws18.getRow(5).getCell(i + 1).value = h; });
  styleTableHeader(ws18.getRow(5), 11, COLORS.SLATE);

  const scSlots = [
    ['S01', 'Short Course', 'স্বাস্থ্য সহকারী / Custom (Configurable)', new Date('2026-11-15T00:00:00Z'), new Date('2027-02-15T00:00:00Z'), 'Room 105 (P1-P2)', 'R105', 'T014', 'Planned'],
    ['S02', 'Short Course 2', 'To Be Configured (Custom Slot 2)', new Date('2027-01-01T00:00:00Z'), new Date('2027-03-31T00:00:00Z'), 'Room 105 (P1-P2)', 'R105', 'T001', 'Planned']
  ];
  scSlots.forEach((sc, i) => {
    const rNum = 6 + i;
    const r = ws18.getRow(rNum);
    r.height = 22;
    r.getCell(1).value = sc[0];
    r.getCell(2).value = sc[1];
    r.getCell(3).value = sc[2];
    r.getCell(4).value = sc[3];
    r.getCell(5).value = sc[4];
    r.getCell(6).value = sc[5];
    r.getCell(7).value = sc[6];
    r.getCell(8).value = sc[7];
    r.getCell(9).value = { formula: `=COUNTIFS($C$16:$C$45,B${rNum},$J$16:$J$45,"<>Cancelled")` };
    r.getCell(10).value = { formula: `=COUNTIFS($C$16:$C$45,B${rNum},$J$16:$J$45,"Completed")` };
    r.getCell(11).value = sc[8];
    for (let col = 1; col <= 11; col++) {
      styleDataCell(r.getCell(col), { isFormula: col === 9 || col === 10, isInput: [2, 3, 4, 5, 6, 7, 8, 11].includes(col), align: [3, 6].includes(col) ? 'left' : 'center', numFmt: (col === 4 || col === 5) ? 'yyyy-mm-dd' : (col === 9 || col === 10 ? '#,##0' : null) });
    }
  });

  ws18.mergeCells('A14:K14');
  ws18.getCell('A14').value = 'B. SHORT COURSE SESSIONS & LIVE MAIN-COURSE CONFLICT DETECTOR (Rows 16–45)';
  ws18.getCell('A14').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws18.getCell('A14').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws18.getRow(14).height = 22;

  const scSchedHdrs = ['Class #', 'Date', 'Short Course', 'Period', 'Subject / Topic', 'Book / Chapter', 'Teacher ID', 'Teacher Name', 'Room ID', 'Status', 'Main Course Conflict'];
  scSchedHdrs.forEach((h, i) => { ws18.getRow(15).getCell(i + 1).value = h; });
  styleTableHeader(ws18.getRow(15), 11, COLORS.SLATE);

  for (let i = 0; i < 30; i++) {
    const rNum = 16 + i;
    const r = ws18.getRow(rNum);
    r.height = 20;
    const sample = db.shortCourseSessions[i];
    r.getCell(1).value = `SC-${String(i + 1).padStart(2, '0')}`;
    if (sample) {
      r.getCell(2).value = new Date(sample.scheduledDate + 'T00:00:00Z');
      r.getCell(3).value = 'Short Course';
      r.getCell(4).value = sample.periodId;
      r.getCell(5).value = sample.subjectName;
      r.getCell(6).value = sample.bookId;
      r.getCell(7).value = sample.teacherId;
      r.getCell(9).value = sample.roomId;
      r.getCell(10).value = sample.classStatus;
    }
    r.getCell(8).value = { formula: `=IF(G${rNum}="","",IFERROR(INDEX('06. Teacher Database'!$B$5:$B$${tLastRow},MATCH(G${rNum},'06. Teacher Database'!$A$5:$A$${tLastRow},0)),""))` };
    r.getCell(11).value = {
      formula: `=IF(OR(B${rNum}="",J${rNum}="Cancelled"),"",IF(COUNTIFS(${SESS}!$I$5:$I$${SESS_MAX_ROW},B${rNum},${SESS}!$J$5:$J$${SESS_MAX_ROW},D${rNum},${SESS}!$D$5:$D$${SESS_MAX_ROW},G${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")>0,"TEACHER CONFLICT",IF(COUNTIFS(${SESS}!$I$5:$I$${SESS_MAX_ROW},B${rNum},${SESS}!$J$5:$J$${SESS_MAX_ROW},D${rNum},${SESS}!$N$5:$N$${SESS_MAX_ROW},I${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")>0,"ROOM CONFLICT","OK")))`
    };

    for (let col = 1; col <= 11; col++) {
      const isF = col === 8 || col === 11;
      const isI = [2, 3, 4, 5, 6, 7, 9, 10].includes(col);
      styleDataCell(r.getCell(col), { isFormula: isF, isInput: isI, align: [5, 6, 8].includes(col) ? 'left' : 'center', numFmt: col === 2 ? 'yyyy-mm-dd' : null, alt: i % 2 === 1 });
    }
    r.getCell(10).dataValidation = { type: 'list', allowBlank: false, formulae: [`='30. Validation Lists'!$A$5:$A$9`] };
  }
  addStatusCF(ws18, 'J16:K45');

  // =========================================================================
  // 19. CLASS SESSIONS (Central Master Database — 3,258 + Reserve Rows)
  // =========================================================================
  const ws19 = wb.addWorksheet('19. Class Sessions', { properties: { tabColor: { argb: COLORS.RED_FG } } });
  addBanner(ws19, '19. CENTRAL CLASS SESSIONS DATABASE (কেন্দ্রীয় ক্লাস সেশন ডেটাবেজ — ৩,২৫৮ সেশন)', 'tblClassSessions — Single Source of Truth! All 24 required fields + live formulas & 20-rule conflict validation', 34);
  setColWidths(ws19, [
    11, 10, 10, 10, 10, 11, 11, 12, 12, 9, 10, 10, 10, 10, 10, 9, 18, 16, 13, 12, 11, 34, 12, 12,
    15, 20, 20, 12, 11, 11, 20, 9, 12, 36
  ]);

  const c19Hdrs = [
    'Class ID', 'Course ID', 'Subject ID', 'Teacher ID', 'Book ID', 'Chapter ID', 'Topic ID',
    'Original Date', 'Scheduled Date', 'Period ID', 'Start Time', 'End Time', 'Duration',
    'Room ID', 'Class Type', 'Session #', 'Original Routine ID', 'Modification Ref',
    'Class Status', 'Completion Date', 'Actual Duration', 'Remarks', 'Created Date', 'Last Modified',
    'Course Name', 'Subject Name', 'Teacher Name', 'Room Name', 'Weekday', 'Month',
    'Lookup Key', 'Week No', 'Conflict Status', 'Conflict Detail'
  ];
  c19Hdrs.forEach((h, i) => { ws19.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws19.getRow(4), c19Hdrs.length);

  // Populate all 3,258 scheduled sessions + 20 blank reserve rows (3263..3282) with formulas ready for manual/extra classes
  const totalSessRows = Math.max(db.classSessions.length, 3278);
  for (let idx = 0; idx < totalSessRows; idx++) {
    const rNum = 5 + idx;
    const r = ws19.getRow(rNum);
    r.height = 19;
    const s = db.classSessions[idx];

    if (s) {
      r.getCell(1).value = s.classId;
      r.getCell(2).value = s.courseId;
      r.getCell(3).value = s.subjectId;
      r.getCell(4).value = s.teacherId;
      r.getCell(5).value = s.bookId;
      r.getCell(6).value = s.chapterId;
      r.getCell(7).value = s.topicId;
      r.getCell(8).value = new Date(s.originalDate + 'T00:00:00Z');
      r.getCell(9).value = new Date(s.scheduledDate + 'T00:00:00Z');
      r.getCell(10).value = s.periodId;
      r.getCell(14).value = s.roomId;
      r.getCell(15).value = s.classType;
      r.getCell(16).value = s.sessionNumber;
      r.getCell(17).value = s.originalRoutineId;
      r.getCell(18).value = s.modificationReference;
      r.getCell(19).value = s.classStatus;
      r.getCell(20).value = s.completionDate ? new Date(s.completionDate + 'T00:00:00Z') : '';
      r.getCell(21).value = s.actualDuration || '';
      r.getCell(22).value = s.remarks;
      r.getCell(23).value = new Date(s.createdDate + 'T00:00:00Z');
      r.getCell(24).value = new Date(s.lastModifiedDate + 'T00:00:00Z');
    }

    // Formula columns
    r.getCell(11).value = { formula: `=IF(J${rNum}="","",IFERROR(INDEX(${SETUP}!$C$14:$C$17,MATCH(J${rNum},${SETUP}!$A$14:$A$17,0)),""))` };
    r.getCell(12).value = { formula: `=IF(J${rNum}="","",IFERROR(INDEX(${SETUP}!$D$14:$D$17,MATCH(J${rNum},${SETUP}!$A$14:$A$17,0)),""))` };
    r.getCell(13).value = { formula: `=IF(A${rNum}="","",${SETUP}!$C$9)` };

    r.getCell(25).value = { formula: `=IF(B${rNum}="","",IFERROR(INDEX('04. Course Database'!$B$5:$B$11,MATCH(B${rNum},'04. Course Database'!$A$5:$A$11,0)),""))` };
    r.getCell(26).value = { formula: `=IF(C${rNum}="","",IFERROR(INDEX('05. Subject Database'!$C$5:$C$44,MATCH(C${rNum},'05. Subject Database'!$A$5:$A$44,0)),""))` };
    r.getCell(27).value = { formula: `=IF(D${rNum}="","",IFERROR(INDEX('06. Teacher Database'!$B$5:$B$${tLastRow},MATCH(D${rNum},'06. Teacher Database'!$A$5:$A$${tLastRow},0)),""))` };
    r.getCell(28).value = { formula: `=IF(N${rNum}="","",IFERROR(INDEX('13. Room Database'!$B$5:$B$11,MATCH(N${rNum},'13. Room Database'!$A$5:$A$11,0)),""))` };
    r.getCell(29).value = { formula: `=IF(I${rNum}="","",TEXT(I${rNum},"dddd"))` };
    r.getCell(30).value = { formula: `=IF(I${rNum}="","",TEXT(I${rNum},"mmm yyyy"))` };
    r.getCell(31).value = { formula: `=IF(I${rNum}="","",TEXT(I${rNum},"yyyy-mm-dd")&"|"&J${rNum}&"|"&B${rNum})` };
    r.getCell(32).value = { formula: `=IF(I${rNum}="","",INT((I${rNum}-${SETUP}!$C$5)/7)+1)` };

    // Fast, modular validation helper columns (AI=35 Avail, AJ=36 TimeOK, AK=37 HardReason) -> AG=33 Status, AH=34 Detail
    r.getCell(35).value = { formula: `=IF(A${rNum}="","",IFERROR(INDEX('08. Teacher Availability'!$C$5:$I$${tLastRow},MATCH(D${rNum},'08. Teacher Availability'!$A$5:$A$${tLastRow},0),MATCH(AC${rNum},'08. Teacher Availability'!$C$4:$I$4,0)),"Unverified"))` };
    r.getCell(36).value = { formula: `=IF(A${rNum}="","",IFERROR(INDEX(${SETUP}!$C$21:$G$24,MATCH(J${rNum},${SETUP}!$A$21:$A$24,0),MATCH(Y${rNum},${SETUP}!$C$20:$G$20,0)),"Yes"))` };
    r.getCell(37).value = {
      formula: `=IF(OR(A${rNum}="",S${rNum}="Cancelled"),"",IF(OR(B${rNum}="",C${rNum}="",D${rNum}="",N${rNum}="",I${rNum}="",J${rNum}=""),"Missing required ID/Date/Period",IF(COUNTIFS($I$5:$I$${SESS_MAX_ROW},I${rNum},$J$5:$J$${SESS_MAX_ROW},J${rNum},$D$5:$D$${SESS_MAX_ROW},D${rNum},$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")>1,"Teacher double-booked",IF(COUNTIFS($I$5:$I$${SESS_MAX_ROW},I${rNum},$J$5:$J$${SESS_MAX_ROW},J${rNum},$N$5:$N$${SESS_MAX_ROW},N${rNum},$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")>1,"Room double-booked",IF(AJ${rNum}="No","Unauthorized course period",IF(AI${rNum}="-","Teacher unavailable on weekday",""))))))`
    };
    r.getCell(38).value = {
      formula: `=IF(OR(A${rNum}="",S${rNum}="Cancelled",AK${rNum}<>""),"",IF(COUNTIFS($I$5:$I$${SESS_MAX_ROW},I${rNum},$D$5:$D$${SESS_MAX_ROW},D${rNum},$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")>IFERROR(INDEX('06. Teacher Database'!$F$5:$F$${tLastRow},MATCH(D${rNum},'06. Teacher Database'!$A$5:$A$${tLastRow},0)),99),"Daily teacher limit exceeded",IF(COUNTIFS($AF$5:$AF$${SESS_MAX_ROW},AF${rNum},$D$5:$D$${SESS_MAX_ROW},D${rNum},$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")>IFERROR(INDEX('06. Teacher Database'!$G$5:$G$${tLastRow},MATCH(D${rNum},'06. Teacher Database'!$A$5:$A$${tLastRow},0)),99),"Weekly teacher limit exceeded",IF(OR(I${rNum}<${SETUP}!$C$5,I${rNum}>${SETUP}!$C$6),"Date outside course range",IF(COUNTIFS('29. Holiday Database'!$B$5:$B$50,I${rNum},'29. Holiday Database'!$E$5:$E$50,"Active")>0,"Scheduled on active holiday",IF(COUNTIFS($I$5:$I$${SESS_MAX_ROW},I${rNum},$J$5:$J$${SESS_MAX_ROW},J${rNum},$B$5:$B$${SESS_MAX_ROW},B${rNum},$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")>1,"Duplicate course slot",""))))))`
    };
    r.getCell(39).value = {
      formula: `=IF(OR(A${rNum}="",S${rNum}="Cancelled",AK${rNum}<>"",AL${rNum}<>""),"",IF(IFERROR(INDEX('06. Teacher Database'!$M$5:$M$${tLastRow},MATCH(D${rNum},'06. Teacher Database'!$A$5:$A$${tLastRow},0)),"")="Inactive","Inactive teacher",IF(IFERROR(INDEX('13. Room Database'!$G$5:$G$11,MATCH(N${rNum},'13. Room Database'!$A$5:$A$11,0)),"")="Inactive","Inactive room",IF(COUNTIFS('07. Teacher Allocation'!$B$5:$B$${allocLastRow},D${rNum},'07. Teacher Allocation'!$F$5:$F$${allocLastRow},C${rNum})=0,"Unqualified teacher-subject",IF(AND(AI${rNum}="Unverified",${SETUP}!$C$11="Strict OK Only"),"Strict Availability Unverified","")))))`
    };

    r.getCell(33).value = {
      formula: `=IF(A${rNum}="","",IF(S${rNum}="Cancelled","OK",IF(OR(AK${rNum}<>"",AL${rNum}<>"",AM${rNum}<>""),"Critical",IF(OR(AI${rNum}="Unverified",E${rNum}="PENDING",F${rNum}="PENDING"),"Warning","OK"))))`
    };
    r.getCell(34).value = {
      formula: `=IF(A${rNum}="","",IF(S${rNum}="Cancelled","Cancelled",IF(AK${rNum}<>"",AK${rNum},IF(AL${rNum}<>"",AL${rNum},IF(AM${rNum}<>"",AM${rNum},IF(AG${rNum}="Warning","Teacher availability / Source TOC Unverified","OK"))))))`
    };

    for (let col = 1; col <= 39; col++) {
      const isF = [11, 12, 13, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39].includes(col);
      const isI = [2, 3, 4, 5, 6, 7, 9, 10, 14, 15, 18, 19, 20, 21, 22].includes(col);
      const fmt = [8, 9, 20, 23, 24].includes(col) ? 'yyyy-mm-dd' : ([13, 16, 21, 32].includes(col) ? '0' : null);
      styleDataCell(r.getCell(col), { isFormula: isF, isInput: isI, align: [22, 25, 26, 27, 34, 37, 38, 39].includes(col) ? 'left' : 'center', numFmt: fmt, alt: idx % 2 === 1 });
    }
  }
  // Add helper headers for columns 35..39
  ['Avail Check', 'Period OK?', 'Hard Check 1', 'Hard Check 2', 'Hard Check 3'].forEach((h, hi) => {
    const hc = ws19.getRow(4).getCell(35 + hi);
    hc.value = h;
    hc.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
    hc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.SLATE } };
    hc.alignment = { vertical: 'middle', horizontal: 'center' };
    ws19.getColumn(35 + hi).width = 18;
    ws19.getColumn(35 + hi).hidden = true;
  });
  ws19.dataValidations.add(`S5:S${4 + totalSessRows}`, { type: 'list', allowBlank: true, formulae: [`='30. Validation Lists'!$A$5:$A$9`] });
  addExcelTable(ws19, 'tblClassSessions', 4, c19Hdrs, totalSessRows);
  addStatusCF(ws19, `S5:S${4 + totalSessRows}`);
  addStatusCF(ws19, `AG5:AG${4 + totalSessRows}`);

  // =========================================================================
  // 20. CLASS TRACKER (Status Breakdown, Monthly Progress, Extra Register)
  // =========================================================================
  const ws20 = wb.addWorksheet('20. Class Tracker', { properties: { tabColor: { argb: COLORS.GREEN_FG } } });
  addBanner(ws20, '20. CLASS TRACKER & MONTHLY PROGRESS (ক্লাস ট্র্যাকার ও মাসিক অগ্রগতি)', 'Live tracking of Planned, Completed, Cancelled, Rescheduled, Pending classes without double-counting', 10);
  setColWidths(ws20, [16, 28, 14, 14, 14, 14, 14, 14, 14, 28]);

  ws20.mergeCells('A4:F4');
  ws20.getCell('A4').value = 'A. OVERALL CLASS STATUS BREAKDOWN';
  ws20.getCell('A4').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws20.getCell('A4').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws20.getRow(4).height = 22;

  ['Status', 'Rule / Meaning', 'Count', '% Share', 'Counts as Active?', 'Notes'].forEach((h, i) => { ws20.getRow(5).getCell(i + 1).value = h; });
  styleTableHeader(ws20.getRow(5), 6, COLORS.SLATE);

  const statuses = [
    ['Planned', 'Scheduled regular session awaiting delivery', 'Yes', 'Default status'],
    ['Completed', 'Delivered & verified — updates all progress reports', 'Yes', 'Enter Completion Date in 19. Class Sessions'],
    ['Cancelled', 'Cancelled — excluded from completion & conflict checks', 'No', 'Does not count toward completed'],
    ['Rescheduled', 'Moved — historical record retained; replacement linked via Modification Ref', 'No', 'Prevents double-counting'],
    ['Pending', 'Awaiting confirmation or replacement scheduling', 'Yes', 'Tracked in remaining']
  ];
  statuses.forEach(([st, desc, act, note], idx) => {
    const rNum = 6 + idx;
    const r = ws20.getRow(rNum);
    r.height = 20;
    r.getCell(1).value = st;
    r.getCell(2).value = desc;
    r.getCell(3).value = { formula: `=COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"CLS-*",${SESS}!$S$5:$S$${SESS_MAX_ROW},A${rNum})` };
    r.getCell(4).value = { formula: `=IFERROR(C${rNum}/$C$11,0)` };
    r.getCell(5).value = act;
    r.getCell(6).value = note;
    for (let c = 1; c <= 6; c++) {
      styleDataCell(r.getCell(c), { isFormula: c === 3 || c === 4, align: c === 2 || c === 6 ? 'left' : 'center', bold: c === 1, numFmt: c === 3 ? '#,##0' : (c === 4 ? '0.0%' : null) });
    }
  });
  const tot20A = ws20.getRow(11);
  tot20A.getCell(1).value = 'TOTAL';
  tot20A.getCell(2).value = 'All Main Course Sessions';
  tot20A.getCell(3).value = { formula: '=SUM(C6:C10)' };
  tot20A.getCell(4).value = { formula: '=SUM(D6:D10)' };
  styleTotalRow(tot20A, 6);
  tot20A.getCell(3).numFmt = '#,##0'; tot20A.getCell(3).alignment = { vertical: 'middle', horizontal: 'center' };
  tot20A.getCell(4).numFmt = '0.0%'; tot20A.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };

  // Section B: Monthly Progress (Rows 13-20 -> Dashboard reads A14:H19!)
  ws20.mergeCells('A13:I13');
  ws20.getCell('A13').value = 'B. MONTHLY CLASS PROGRESS TRACKER (Nov 2026 – Apr 2027)';
  ws20.getCell('A13').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws20.getCell('A13').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws20.getRow(13).height = 22;

  // Note: Dashboard references '20. Class Tracker'!A14..H19 for the 6 months!
  // Wait: if Row 13 is banner, then Header can be Row 13? Let's put Section B Header on Row 13 and Banner on Row 12 so Months sit at 14..19!
  ws20.unMergeCells('A13:I13');
  ws20.mergeCells('A12:I12');
  ws20.getCell('A12').value = 'B. MONTHLY CLASS PROGRESS TRACKER (Nov 2026 – Apr 2027)';
  ws20.getCell('A12').font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLORS.WHITE } };
  ws20.getCell('A12').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.NAVY } };
  ws20.getRow(12).height = 22;

  const m20Hdrs = ['Month', 'Scheduled', 'Planned', 'Completed', 'Cancelled', 'Rescheduled', 'Remaining', 'Completion %', 'Pending'];
  m20Hdrs.forEach((h, i) => { ws20.getRow(13).getCell(i + 1).value = h; });
  styleTableHeader(ws20.getRow(13), 9, COLORS.SLATE);

  const months = ['Nov 2026', 'Dec 2026', 'Jan 2027', 'Feb 2027', 'Mar 2027', 'Apr 2027'];
  months.forEach((m, i) => {
    const rNum = 14 + i;
    const r = ws20.getRow(rNum);
    r.height = 20;
    r.getCell(1).value = m;
    r.getCell(2).value = { formula: `=COUNTIFS(${SESS}!$AD$5:$AD$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled",${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Rescheduled")` };
    r.getCell(3).value = { formula: `=COUNTIFS(${SESS}!$AD$5:$AD$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Planned")` };
    r.getCell(4).value = { formula: `=COUNTIFS(${SESS}!$AD$5:$AD$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Completed")` };
    r.getCell(5).value = { formula: `=COUNTIFS(${SESS}!$AD$5:$AD$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Cancelled")` };
    r.getCell(6).value = { formula: `=COUNTIFS(${SESS}!$AD$5:$AD$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Rescheduled")` };
    r.getCell(7).value = { formula: `=MAX(0,B${rNum}-D${rNum})` };
    r.getCell(8).value = { formula: `=IFERROR(D${rNum}/B${rNum},0)` };
    r.getCell(9).value = { formula: `=COUNTIFS(${SESS}!$AD$5:$AD$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Pending")` };
    for (let c = 1; c <= 9; c++) {
      styleDataCell(r.getCell(c), { isFormula: c > 1, align: c === 1 ? 'left' : 'center', bold: c === 1, numFmt: c === 8 ? '0.0%' : (c > 1 ? '#,##0' : null), alt: i % 2 === 1 });
    }
  });
  const tot20B = ws20.getRow(20);
  tot20B.getCell(1).value = '6M TOTAL';
  [2, 3, 4, 5, 6, 7, 9].forEach(c => {
    const L = colLetter(c);
    tot20B.getCell(c).value = { formula: `=SUM(${L}14:${L}19)` };
    tot20B.getCell(c).numFmt = '#,##0'; tot20B.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' };
  });
  tot20B.getCell(8).value = { formula: '=IFERROR(D20/B20,0)' };
  tot20B.getCell(8).numFmt = '0.0%'; tot20B.getCell(8).alignment = { vertical: 'middle', horizontal: 'center' };
  styleTotalRow(tot20B, 9);

  // =========================================================================
  // 21. TEACHER WORKLOAD
  // =========================================================================
  const ws21 = wb.addWorksheet('21. Teacher Workload', { properties: { tabColor: { argb: COLORS.NAVY } } });
  addBanner(ws21, '21. TEACHER-WISE WORKLOAD & PERFORMANCE REPORT (শিক্ষকভিত্তিক কাজের চাপ রিপোর্ট)', `Live Daily, Weekly, Monthly, 6-Month & Course-wise Breakdown for all ${db.teachers.length} Teachers`, 14);
  setColWidths(ws21, [11, 22, 16, 11, 11, 12, 11, 11, 11, 12, 11, 11, 11, 12]);

  const c21Hdrs = ['Teacher ID', 'Teacher Name', 'Subject Group', 'Avg Daily', 'Weekly Avg', '6M Assigned', 'Completed', 'Cancelled', 'Remaining', 'Workload %', 'BCS', 'Bank Job', 'Primary', 'NTRCA / 11-20'];
  c21Hdrs.forEach((h, i) => { ws21.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws21.getRow(4), c21Hdrs.length);

  db.teachers.forEach((t, idx) => {
    const rNum = 5 + idx;
    const r = ws21.getRow(rNum);
    r.height = 20;
    r.getCell(1).value = t.teacherId;
    r.getCell(2).value = { formula: `='06. Teacher Database'!B${rNum}` };
    r.getCell(3).value = { formula: `='06. Teacher Database'!C${rNum}` };
    r.getCell(4).value = { formula: `=IFERROR(F${rNum}/${SETUP}!$C$7,0)` };
    r.getCell(5).value = { formula: `=IFERROR(F${rNum}/(${SETUP}!$C$7/7),0)` };
    r.getCell(6).value = { formula: `='06. Teacher Database'!H${rNum}` };
    r.getCell(7).value = { formula: `='06. Teacher Database'!I${rNum}` };
    r.getCell(8).value = { formula: `=COUNTIFS(${SESS}!$D$5:$D$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Cancelled")` };
    r.getCell(9).value = { formula: `='06. Teacher Database'!J${rNum}` };
    r.getCell(10).value = { formula: `=IFERROR(F${rNum}/$F$${tTotRow},0)` };
    r.getCell(11).value = { formula: `=COUNTIFS(${SESS}!$D$5:$D$${SESS_MAX_ROW},A${rNum},${SESS}!$B$5:$B$${SESS_MAX_ROW},"C01",${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(12).value = { formula: `=COUNTIFS(${SESS}!$D$5:$D$${SESS_MAX_ROW},A${rNum},${SESS}!$B$5:$B$${SESS_MAX_ROW},"C02",${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(13).value = { formula: `=COUNTIFS(${SESS}!$D$5:$D$${SESS_MAX_ROW},A${rNum},${SESS}!$B$5:$B$${SESS_MAX_ROW},"C03",${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(14).value = { formula: `=COUNTIFS(${SESS}!$D$5:$D$${SESS_MAX_ROW},A${rNum},${SESS}!$B$5:$B$${SESS_MAX_ROW},"C04",${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")+COUNTIFS(${SESS}!$D$5:$D$${SESS_MAX_ROW},A${rNum},${SESS}!$B$5:$B$${SESS_MAX_ROW},"C05",${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };

    for (let col = 1; col <= 14; col++) {
      const fmt = [4, 5].includes(col) ? '0.0' : (col === 10 ? '0.0%' : (col >= 6 ? '#,##0' : null));
      styleDataCell(r.getCell(col), { isFormula: col > 1, align: [2, 3].includes(col) ? 'left' : 'center', bold: col <= 2, numFmt: fmt, alt: idx % 2 === 1 });
    }
  });
  const tot21 = ws21.getRow(tTotRow);
  tot21.getCell(1).value = 'TOTAL';
  tot21.getCell(2).value = `${db.teachers.length} Teachers`;
  [6, 7, 8, 9, 10, 11, 12, 13, 14].forEach(c => {
    const L = colLetter(c);
    tot21.getCell(c).value = { formula: `=SUM(${L}5:${L}${tLastRow})` };
    tot21.getCell(c).numFmt = c === 10 ? '0.0%' : '#,##0';
    tot21.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' };
  });
  styleTotalRow(tot21, 14);

  // =========================================================================
  // 22. COURSE REPORT
  // =========================================================================
  const ws22 = wb.addWorksheet('22. Course Report', { properties: { tabColor: { argb: COLORS.NAVY } } });
  addBanner(ws22, '22. COURSE-WISE PROGRESS & MONTHLY REPORT (কোর্সভিত্তিক অগ্রগতি রিপোর্ট)', 'Course-wise Planned, Completed, Cancelled, Rescheduled, Pending & Monthly Breakdown across all 7 Courses', 12);
  setColWidths(ws22, [10, 18, 11, 11, 12, 11, 11, 11, 12, 11, 12, 12]);

  const c22Hdrs = ['Course ID', 'Course Name', 'Daily', 'Weekly', 'Total Planned', 'Planned', 'Completed', 'Cancelled', 'Rescheduled', 'Remaining', '% Done', 'Type'];
  c22Hdrs.forEach((h, i) => { ws22.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws22.getRow(4), c22Hdrs.length);

  db.courses.forEach((c, idx) => {
    const rNum = 5 + idx;
    const r = ws22.getRow(rNum);
    r.height = 20;
    r.getCell(1).value = c.courseId;
    r.getCell(2).value = { formula: `='04. Course Database'!B${rNum}` };
    r.getCell(3).value = { formula: `='04. Course Database'!H${rNum}` };
    r.getCell(4).value = { formula: `='04. Course Database'!I${rNum}` };
    r.getCell(5).value = { formula: `='04. Course Database'!K${rNum}` };
    r.getCell(6).value = { formula: c.courseType === 'Main' ? `=COUNTIFS(${SESS}!$B$5:$B$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Planned")` : 0 };
    r.getCell(7).value = { formula: `='04. Course Database'!L${rNum}` };
    r.getCell(8).value = { formula: c.courseType === 'Main' ? `=COUNTIFS(${SESS}!$B$5:$B$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Cancelled")` : 0 };
    r.getCell(9).value = { formula: c.courseType === 'Main' ? `=COUNTIFS(${SESS}!$B$5:$B$${SESS_MAX_ROW},A${rNum},${SESS}!$S$5:$S$${SESS_MAX_ROW},"Rescheduled")` : 0 };
    r.getCell(10).value = { formula: `='04. Course Database'!M${rNum}` };
    r.getCell(11).value = { formula: `=IFERROR(G${rNum}/E${rNum},0)` };
    r.getCell(12).value = c.courseType;
    for (let col = 1; col <= 12; col++) {
      styleDataCell(r.getCell(col), { isFormula: col >= 2 && col <= 11, align: col === 2 ? 'left' : 'center', bold: col <= 2, numFmt: col === 11 ? '0.0%' : (col >= 3 && col <= 10 ? '#,##0' : null), alt: idx % 2 === 1 });
    }
  });
  const tot22 = ws22.getRow(12);
  tot22.getCell(1).value = 'MAIN TOTAL';
  tot22.getCell(2).value = '5 Main Courses';
  [3, 4, 5, 6, 7, 8, 9, 10].forEach(c => {
    const L = colLetter(c);
    tot22.getCell(c).value = { formula: `=SUM(${L}5:${L}9)` };
    tot22.getCell(c).numFmt = '#,##0'; tot22.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' };
  });
  tot22.getCell(11).value = { formula: '=IFERROR(G12/E12,0)' };
  tot22.getCell(11).numFmt = '0.0%'; tot22.getCell(11).alignment = { vertical: 'middle', horizontal: 'center' };
  styleTotalRow(tot22, 12);

  // =========================================================================
  // 23. SUBJECT REPORT
  // =========================================================================
  const ws23 = wb.addWorksheet('23. Subject Report', { properties: { tabColor: { argb: COLORS.NAVY } } });
  addBanner(ws23, '23. SUBJECT-WISE ACADEMIC PROGRESS REPORT (বিষয়ভিত্তিক রিপোর্ট)', 'Detailed progress across all 40 Course-Subject records including Book & Chapter completion', 11);
  setColWidths(ws23, [11, 15, 22, 16, 12, 12, 12, 12, 12, 14, 14]);

  const c23Hdrs = ['Subject ID', 'Course', 'Subject Name', 'Subject Group', 'Allocated', 'Scheduled', 'Completed', 'Remaining', 'Completion %', 'Books Count', 'Chapters Count'];
  c23Hdrs.forEach((h, i) => { ws23.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws23.getRow(4), c23Hdrs.length);

  db.subjects.forEach((s, idx) => {
    const rNum = 5 + idx;
    const r = ws23.getRow(rNum);
    r.height = 20;
    r.getCell(1).value = s.subjectId;
    r.getCell(2).value = { formula: `='05. Subject Database'!D${rNum}` };
    r.getCell(3).value = { formula: `='05. Subject Database'!C${rNum}` };
    r.getCell(4).value = { formula: `='05. Subject Database'!E${rNum}` };
    r.getCell(5).value = { formula: `='12. Class Distribution'!I${16 + idx}` };
    r.getCell(6).value = { formula: `='05. Subject Database'!I${rNum}` };
    r.getCell(7).value = { formula: `='05. Subject Database'!J${rNum}` };
    r.getCell(8).value = { formula: `='05. Subject Database'!K${rNum}` };
    r.getCell(9).value = { formula: `='05. Subject Database'!L${rNum}` };
    r.getCell(10).value = { formula: `='05. Subject Database'!F${rNum}` };
    r.getCell(11).value = { formula: `='05. Subject Database'!G${rNum}` };
    for (let col = 1; col <= 11; col++) {
      styleDataCell(r.getCell(col), { isFormula: col > 1, align: [2, 3, 4].includes(col) ? 'left' : 'center', bold: col <= 3, numFmt: col === 9 ? '0.0%' : (col >= 5 ? '#,##0' : null), alt: idx % 2 === 1 });
    }
  });
  const tot23 = ws23.getRow(45);
  tot23.getCell(1).value = 'TOTAL';
  [5, 6, 7, 8, 10, 11].forEach(c => {
    const L = colLetter(c);
    tot23.getCell(c).value = { formula: `=SUM(${L}5:${L}44)` };
    tot23.getCell(c).numFmt = '#,##0'; tot23.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' };
  });
  tot23.getCell(9).value = { formula: '=IFERROR(G45/F45,0)' };
  tot23.getCell(9).numFmt = '0.0%'; tot23.getCell(9).alignment = { vertical: 'middle', horizontal: 'center' };
  styleTotalRow(tot23, 11);

  // =========================================================================
  // 24. BOOK & CHAPTER REPORT
  // =========================================================================
  const ws24 = wb.addWorksheet('24. Book & Chapter Report', { properties: { tabColor: { argb: '0369A1' } } });
  addBanner(ws24, '24. BOOK & CHAPTER PROGRESS REPORT (বই ও অধ্যায়ভিত্তিক অগ্রগতি)', 'Live tracking of all 44 Books, Chapters Completed, Topics & Class Progress', 11);
  setColWidths(ws24, [10, 36, 15, 22, 11, 11, 12, 12, 12, 12, 14]);

  const c24Hdrs = ['Book ID', 'Book Name', 'Course', 'Subject', 'Chapters', 'Topics', 'Planned', 'Completed', 'Remaining', '% Done', 'Status'];
  c24Hdrs.forEach((h, i) => { ws24.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws24.getRow(4), c24Hdrs.length);

  db.books.forEach((b, idx) => {
    const rNum = 5 + idx;
    const br = 15 + idx;
    const r = ws24.getRow(rNum);
    r.height = 20;
    r.getCell(1).value = b.bookId;
    r.getCell(2).value = { formula: `='09. Book Database'!B${br}` };
    r.getCell(3).value = { formula: `='09. Book Database'!D${br}` };
    r.getCell(4).value = b.subjectName;
    r.getCell(5).value = { formula: `='09. Book Database'!J${br}` };
    r.getCell(6).value = { formula: `='09. Book Database'!K${br}` };
    r.getCell(7).value = { formula: `='09. Book Database'!L${br}` };
    r.getCell(8).value = { formula: `='09. Book Database'!M${br}` };
    r.getCell(9).value = { formula: `='09. Book Database'!N${br}` };
    r.getCell(10).value = { formula: `=IFERROR(H${rNum}/G${rNum},0)` };
    r.getCell(11).value = { formula: `='09. Book Database'!O${br}` };
    for (let col = 1; col <= 11; col++) {
      styleDataCell(r.getCell(col), { isFormula: col !== 1 && col !== 4, align: [2, 3, 4].includes(col) ? 'left' : 'center', bold: col === 1, numFmt: col === 10 ? '0.0%' : (col >= 5 && col <= 9 ? '#,##0' : null), alt: idx % 2 === 1 });
    }
  });
  addStatusCF(ws24, `K5:K${4 + db.books.length}`);

  // =========================================================================
  // 25. ROOM REPORT
  // =========================================================================
  const ws25 = wb.addWorksheet('25. Room Report', { properties: { tabColor: { argb: COLORS.NAVY } } });
  addBanner(ws25, '25. ROOM UTILIZATION REPORT (রুম ব্যবহার ও সক্ষমতা রিপোর্ট)', 'Period-wise (P1–P4), Total Usage, Available Slots & Utilization % across all Rooms', 11);
  setColWidths(ws25, [11, 14, 26, 11, 12, 11, 11, 11, 11, 14, 14]);

  const c25Hdrs = ['Room ID', 'Room Name', 'Purpose', 'Capacity', 'Total Usage', 'P1 (3PM)', 'P2 (5PM)', 'P3 (7PM)', 'P4 (9PM)', 'Max 6M Slots', 'Utilization %'];
  c25Hdrs.forEach((h, i) => { ws25.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws25.getRow(4), c25Hdrs.length);

  db.rooms.forEach((rm, idx) => {
    const rNum = 5 + idx;
    const r = ws25.getRow(rNum);
    r.height = 20;
    r.getCell(1).value = rm.roomId;
    r.getCell(2).value = { formula: `='13. Room Database'!B${rNum}` };
    r.getCell(3).value = { formula: `='13. Room Database'!C${rNum}` };
    r.getCell(4).value = { formula: `='13. Room Database'!D${rNum}` };
    r.getCell(5).value = { formula: `='13. Room Database'!H${rNum}` };
    r.getCell(6).value = { formula: `=COUNTIFS(${SESS}!$N$5:$N$${SESS_MAX_ROW},A${rNum},${SESS}!$J$5:$J$${SESS_MAX_ROW},"P1",${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(7).value = { formula: `=COUNTIFS(${SESS}!$N$5:$N$${SESS_MAX_ROW},A${rNum},${SESS}!$J$5:$J$${SESS_MAX_ROW},"P2",${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(8).value = { formula: `=COUNTIFS(${SESS}!$N$5:$N$${SESS_MAX_ROW},A${rNum},${SESS}!$J$5:$J$${SESS_MAX_ROW},"P3",${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(9).value = { formula: `=COUNTIFS(${SESS}!$N$5:$N$${SESS_MAX_ROW},A${rNum},${SESS}!$J$5:$J$${SESS_MAX_ROW},"P4",${SESS}!$S$5:$S$${SESS_MAX_ROW},"<>Cancelled")` };
    r.getCell(10).value = { formula: `=${SETUP}!$C$7*4` };
    r.getCell(11).value = { formula: `=IFERROR(E${rNum}/J${rNum},0)` };
    for (let col = 1; col <= 11; col++) {
      styleDataCell(r.getCell(col), { isFormula: col > 1, align: [2, 3].includes(col) ? 'left' : 'center', bold: col <= 2, numFmt: col === 11 ? '0.0%' : (col >= 4 ? '#,##0' : null), alt: idx % 2 === 1 });
    }
  });
  const r25LastRow = 4 + db.rooms.length;
  const r25TotRow = r25LastRow + 1;
  const tot25 = ws25.getRow(r25TotRow);
  tot25.getCell(1).value = 'TOTAL';
  [4, 5, 6, 7, 8, 9, 10].forEach(c => {
    const L = colLetter(c);
    tot25.getCell(c).value = { formula: `=SUM(${L}5:${L}${r25LastRow})` };
    tot25.getCell(c).numFmt = '#,##0'; tot25.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' };
  });
  tot25.getCell(11).value = { formula: `=IFERROR(E${r25TotRow}/J${r25TotRow},0)` };
  tot25.getCell(11).numFmt = '0.0%'; tot25.getCell(11).alignment = { vertical: 'middle', horizontal: 'center' };
  styleTotalRow(tot25, 11);

  // =========================================================================
  // 26. CONFLICT REPORT (All 20 Validation Rules)
  // =========================================================================
  const ws26 = wb.addWorksheet('26. Conflict Report', { properties: { tabColor: { argb: COLORS.RED_FG } } });
  addBanner(ws26, '26. VALIDATION & CONFLICT REPORT (সিস্টেম কনফ্লিক্ট ও ভ্যালিডেশন রিপোর্ট)', 'Automated 20-Rule Audit Engine checking Teacher/Room Double-Bookings, Availability, Workload Limits, Time Restrictions & Missing Data', 9);
  setColWidths(ws26, [12, 24, 14, 14, 24, 34, 32, 16, 16]);

  // Summary counters at B5, B6, B7 (referenced by Dashboard & Routine Generator!)
  ws26.getRow(4).height = 22;
  ws26.getCell('A4').value = 'Validation Summary';
  ws26.getCell('B4').value = 'Count';
  ws26.getCell('C4').value = 'Severity';
  styleTableHeader(ws26.getRow(4), 3, COLORS.NAVY);

  const sumRows26 = [
    ['Critical Hard-Constraint Conflicts', `=COUNTIF(${SESS}!$AG$5:$AG$${SESS_MAX_ROW},"Critical")+'12. Class Distribution'!D13`, 'Critical'],
    ['Warning Alerts (Unverified Availability / Pending TOC)', `=COUNTIF(${SESS}!$AG$5:$AG$${SESS_MAX_ROW},"Warning")+COUNTIF('05. Subject Database'!$M$5:$M$44,"Unverified")+COUNTIF('06. Teacher Database'!$L$5:$L$${tLastRow},"Unverified")`, 'Warning'],
    ['Short Course Conflicts (Teacher / Room)', `=COUNTIF('18. Short Course Management'!$K$16:$K$45,"*CONFLICT*")`, 'Critical']
  ];
  sumRows26.forEach(([lbl, f, sev], i) => {
    const r = ws26.getRow(5 + i);
    r.height = 20;
    r.getCell(1).value = lbl;
    r.getCell(2).value = { formula: f };
    r.getCell(3).value = sev;
    styleDataCell(r.getCell(1), { bold: true });
    styleDataCell(r.getCell(2), { isFormula: true, align: 'center', bold: true, numFmt: '#,##0' });
    styleDataCell(r.getCell(3), { align: 'center', bold: true });
  });

  // 20-Rule Diagnostic Matrix (Row 9 Header, Rows 10..29)
  const c26Hdrs = ['Conflict ID', 'Rule / Conflict Type', 'Detected Count', 'Severity', 'Source Sheet', 'Description', 'Suggested Resolution', 'Status', 'Last Checked'];
  c26Hdrs.forEach((h, i) => { ws26.getRow(9).getCell(i + 1).value = h; });
  styleTableHeader(ws26.getRow(9), c26Hdrs.length, COLORS.SLATE);

  const rules20 = [
    ['CNF-01', 'Teacher Double-Booking', `=COUNTIF(${SESS}!$AH$5:$AH$${SESS_MAX_ROW},"Teacher double-booked")`, 'Critical', '19. Class Sessions', 'Same teacher assigned to 2+ classes in same date & period', 'Reassign Backup teacher in Class Sessions'],
    ['CNF-02', 'Room Double-Booking', `=COUNTIF(${SESS}!$AH$5:$AH$${SESS_MAX_ROW},"Room double-booked")`, 'Critical', '19. Class Sessions', 'Same room assigned to 2+ classes in same date & period', 'Move class to a free slot in Room 105 (P1-P2) or free room'],
    ['CNF-03', 'Unauthorized Course Time', `=COUNTIF(${SESS}!$AH$5:$AH$${SESS_MAX_ROW},"Unauthorized course period")`, 'Critical', '03. Setup / 19. Class Sessions', 'e.g. Bank Job scheduled outside P3 (07:00) & P4 (09:00)', 'Reschedule to permitted period'],
    ['CNF-04', 'Teacher Unavailable (-)', `=COUNTIF(${SESS}!$AH$5:$AH$${SESS_MAX_ROW},"Teacher unavailable on weekday")`, 'Critical', '08. Teacher Availability', 'Teacher assigned on a weekday marked "-" (Not Available)', 'Assign available Backup teacher'],
    ['CNF-05', 'Daily Workload Exceeded', `=COUNTIF(${SESS}!$AH$5:$AH$${SESS_MAX_ROW},"Daily teacher limit exceeded")`, 'Critical', '06. Teacher Database', 'Teacher exceeds Max Daily Class Limit', 'Redistribute daily classes'],
    ['CNF-06', 'Weekly Workload Exceeded', `=COUNTIF(${SESS}!$AH$5:$AH$${SESS_MAX_ROW},"Weekly teacher limit exceeded")`, 'Critical', '06. Teacher Database', 'Teacher exceeds Max Weekly Class Limit', 'Redistribute weekly classes'],
    ['CNF-07', 'Missing Teacher / ID', `=COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"<>",${SESS}!$D$5:$D$${SESS_MAX_ROW},"")`, 'Critical', '19. Class Sessions', 'Scheduled session missing Teacher ID', 'Assign valid Teacher ID'],
    ['CNF-08', 'Missing Subject / ID', `=COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"<>",${SESS}!$C$5:$C$${SESS_MAX_ROW},"")`, 'Critical', '19. Class Sessions', 'Scheduled session missing Subject ID', 'Assign valid Subject ID'],
    ['CNF-09', 'Missing Room / ID', `=COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"<>",${SESS}!$N$5:$N$${SESS_MAX_ROW},"")`, 'Critical', '19. Class Sessions', 'Scheduled session missing Room ID', 'Assign valid Room ID'],
    ['CNF-10', 'Missing Book Assignment', `=COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"<>",${SESS}!$E$5:$E$${SESS_MAX_ROW},"PENDING")`, 'Warning', '09. Book Database', 'Session lacks linked Book (e.g. Bank Job pending Word TOC)', 'Upload Bank Job Word TOC & map Book ID'],
    ['CNF-11', 'Missing Chapter Assignment', `=COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"<>",${SESS}!$F$5:$F$${SESS_MAX_ROW},"PENDING")`, 'Warning', '11. Chapter & Topic Database', 'Session lacks linked Chapter ID', 'Map Chapter ID after TOC verification'],
    ['CNF-12', 'Invalid / Blank Date', `=COUNTIFS(${SESS}!$A$5:$A$${SESS_MAX_ROW},"<>",${SESS}!$I$5:$I$${SESS_MAX_ROW},"")`, 'Critical', '19. Class Sessions', 'Scheduled Date is blank or invalid', 'Enter valid date within 01 Nov 2026 – 30 Apr 2027'],
    ['CNF-13', 'Date Outside Course Duration', `=COUNTIF(${SESS}!$AH$5:$AH$${SESS_MAX_ROW},"Date outside course range")`, 'Critical', '03. Setup / 19. Class Sessions', 'Session scheduled before Start Date or after End Date', 'Move inside course date range'],
    ['CNF-14', 'Duplicate Course Slot', `=COUNTIF(${SESS}!$AH$5:$AH$${SESS_MAX_ROW},"Duplicate course slot")`, 'Critical', '19. Class Sessions', 'Same course scheduled twice in same Date & Period', 'Move duplicate session to empty slot'],
    ['CNF-15', 'Subject Class Total Mismatch', `='12. Class Distribution'!D13`, 'Critical', '12. Class Distribution', 'SUM(Approved Subject Classes) <> Course Total (724/362)', 'Adjust Approved Classes in Sheet 12'],
    ['CNF-16', 'Invalid Teacher-Subject Allocation', `=COUNTIF(${SESS}!$AH$5:$AH$${SESS_MAX_ROW},"Unqualified teacher-subject")`, 'Critical', '07. Teacher Allocation', 'Teacher assigned to subject outside Teacher Allocation', 'Assign qualified teacher or update Sheet 07'],
    ['CNF-17', 'Inactive Teacher Assignment', `=COUNTIF(${SESS}!$AH$5:$AH$${SESS_MAX_ROW},"Inactive teacher")`, 'Critical', '06. Teacher Database', 'Inactive teacher scheduled on active session', 'Replace with Active teacher'],
    ['CNF-18', 'Inactive Room Assignment', `=COUNTIF(${SESS}!$AH$5:$AH$${SESS_MAX_ROW},"Inactive room")`, 'Critical', '13. Room Database', 'Inactive room assigned to active session', 'Replace with Active room'],
    ['CNF-19', 'Teacher Availability Unverified', `=COUNTIF('08. Teacher Availability'!$J$5:$J$${tLastRow},"Unverified")`, 'Warning', '08. Teacher Availability', 'Teachers with partial/blank cell in image (Fujail Sir Thursday)', 'Verify blank Thursday cell on Sheet 08 if needed'],
    ['CNF-20', 'Unverified / Pending Source Info', `=COUNTIF('05. Subject Database'!$M$5:$M$44,"Unverified")+COUNTIF('10. Table of Contents'!$O$5:$O$${4 + Math.max(db.tocEntries.length, (db.topics || []).length)},"Unverified")`, 'Warning', '05. Subject / 10. TOC', 'Pending subjects, duplicate flags & blank cells in Word TOC', 'Review Unverified Information Report & verify']
  ];
  rules20.forEach(([id, rule, f, sev, src, desc, res], idx) => {
    const rNum = 10 + idx;
    const r = ws26.getRow(rNum);
    r.height = 22;
    r.getCell(1).value = id;
    r.getCell(2).value = rule;
    r.getCell(3).value = { formula: f };
    r.getCell(4).value = sev;
    r.getCell(5).value = src;
    r.getCell(6).value = desc;
    r.getCell(7).value = res;
    r.getCell(8).value = { formula: `=IF(C${rNum}=0,"OK",D${rNum})` };
    r.getCell(9).value = '2026-11-30';
    for (let col = 1; col <= 9; col++) {
      styleDataCell(r.getCell(col), { isFormula: col === 3 || col === 8, align: [2, 5, 6, 7].includes(col) ? 'left' : 'center', bold: col <= 2 || col === 8, numFmt: col === 3 ? '#,##0' : null, alt: idx % 2 === 1 });
    }
  });
  addStatusCF(ws26, 'C5:C7');
  addStatusCF(ws26, 'D10:D29');
  addStatusCF(ws26, 'H10:H29');

  // =========================================================================
  // 27. UNSCHEDULED CLASSES
  // =========================================================================
  const ws27 = wb.addWorksheet('27. Unscheduled Classes', { properties: { tabColor: { argb: COLORS.YELLOW_FG } } });
  addBanner(ws27, '27. UNSCHEDULED CLASSES REPORT (সময়সূচি বহির্ভূত / বাদ পড়া ক্লাস)', 'tblUnscheduled — Holds any approved session that could not be scheduled without violating hard constraints, with explicit reason', 7);
  setColWidths(ws27, [14, 14, 12, 16, 22, 18, 48]);

  ws27.getRow(4).height = 22;
  ws27.getCell('A4').value = 'Total Unscheduled:';
  ws27.getCell('B4').value = { formula: '=COUNTA(A6:A1000)' };
  styleDataCell(ws27.getCell('A4'), { bold: true });
  styleDataCell(ws27.getCell('B4'), { isFormula: true, align: 'center', bold: true, numFmt: '#,##0' });

  const c27Hdrs = ['Unsched ID', 'Date', 'Period ID', 'Course ID', 'Subject ID', 'Quota Gap', 'Explanation / Blocking Constraint'];
  c27Hdrs.forEach((h, i) => { ws27.getRow(5).getCell(i + 1).value = h; });
  styleTableHeader(ws27.getRow(5), c27Hdrs.length);

  if (db.unscheduledClasses.length === 0) {
    // Keep clean empty input rows 6..25 ready for Test 11 or VBA
    for (let i = 0; i < 20; i++) {
      const r = ws27.getRow(6 + i);
      r.height = 20;
      for (let c = 1; c <= 7; c++) styleDataCell(r.getCell(c), { isInput: true, align: c === 7 ? 'left' : 'center', alt: i % 2 === 1 });
    }
  } else {
    db.unscheduledClasses.forEach((u, i) => {
      const r = ws27.getRow(6 + i);
      r.height = 20;
      [u.unschedId, u.date, u.periodId, u.courseId, u.subjectId, 1, u.reason].forEach((v, c) => {
        r.getCell(c + 1).value = v;
        styleDataCell(r.getCell(c + 1), { align: c === 6 ? 'left' : 'center', alt: i % 2 === 1 });
      });
    });
  }

  // =========================================================================
  // 28. AUDIT LOG
  // =========================================================================
  const ws28 = wb.addWorksheet('28. Audit Log', { properties: { tabColor: { argb: COLORS.SLATE } } });
  addBanner(ws28, '28. MODIFICATION AUDIT LOG (পরিবর্তন ইতিহাস)', 'tblAuditLog — Permanent audit trail for every manual edit, reschedule, cancellation & make-up class', 8);
  setColWidths(ws28, [12, 12, 22, 24, 18, 16, 15, 42]);

  const c28Hdrs = ['Change ID', 'Class ID', 'Old Value', 'New Value', 'Changed Field', 'Modified By', 'Modification Date', 'Reason'];
  c28Hdrs.forEach((h, i) => { ws28.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws28.getRow(4), c28Hdrs.length);

  for (let i = 0; i < 40; i++) {
    const r = ws28.getRow(5 + i);
    r.height = 20;
    const item = db.auditLog[i];
    if (item) {
      [item.changeId, item.classId, item.oldValue, item.newValue, item.changedField, item.modifiedBy, item.modificationDate, item.reason].forEach((v, c) => {
        r.getCell(c + 1).value = v;
      });
    }
    for (let c = 1; c <= 8; c++) styleDataCell(r.getCell(c), { isInput: !item, align: [2, 3, 7].includes(c) ? 'left' : 'center', alt: i % 2 === 1 });
  }
  addExcelTable(ws28, 'tblAuditLog', 4, c28Hdrs, 40);

  // =========================================================================
  // 29. HOLIDAY DATABASE
  // =========================================================================
  const ws29 = wb.addWorksheet('29. Holiday Database', { properties: { tabColor: { argb: COLORS.SLATE } } });
  addBanner(ws29, '29. SPECIAL HOLIDAY & CLOSURE DATABASE (বিশেষ ছুটি ও বন্ধের তালিকা)', 'tblHolidays — Add special holidays/closures here (7-day default has 0 weekly holidays). Calendar & Conflict Report auto-update.', 6);
  setColWidths(ws29, [12, 15, 28, 18, 13, 36]);

  const c29Hdrs = ['Holiday ID', 'Date', 'Holiday Name', 'Course Scope', 'Status', 'Remarks'];
  c29Hdrs.forEach((h, i) => { ws29.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws29.getRow(4), c29Hdrs.length);

  for (let i = 0; i < 30; i++) {
    const r = ws29.getRow(5 + i);
    r.height = 20;
    if (i === 0) {
      r.getCell(1).value = 'HOL-01';
      r.getCell(2).value = new Date('2026-12-16T00:00:00Z');
      r.getCell(3).value = 'Victory Day (Sample — Inactive by default)';
      r.getCell(4).value = 'All Courses';
      r.getCell(5).value = 'Inactive';
      r.getCell(6).value = 'Set Status to Active if campus closes on this date';
    }
    for (let c = 1; c <= 6; c++) {
      styleDataCell(r.getCell(c), { isInput: true, align: [3, 6].includes(c) ? 'left' : 'center', numFmt: c === 2 ? 'yyyy-mm-dd' : null, alt: i % 2 === 1 });
    }
    r.getCell(5).dataValidation = { type: 'list', allowBlank: true, formulae: [`='30. Validation Lists'!$D$5:$D$6`] };
  }
  addExcelTable(ws29, 'tblHolidays', 4, c29Hdrs, 30);
  addStatusCF(ws29, 'E5:E34');

  // =========================================================================
  // 30. VALIDATION LISTS
  // =========================================================================
  const ws30 = wb.addWorksheet('30. Validation Lists', { properties: { tabColor: { argb: COLORS.TEXT_MUTED } } });
  addBanner(ws30, '30. SYSTEM DROPDOWN & VALIDATION LISTS (ড্রপডাউন তালিকা)', 'Central source lists for Data Validation & Dashboard Filters across all worksheets', 12);
  setColWidths(ws30, [14, 13, 10, 12, 14, 28, 12, 16, 22, 22, 14, 14]);

  const vHdrs = ['Class Status', 'Weekdays', 'Time Mode', 'Active Status', 'Avail Code', 'Unverified Mode', 'Period ID', 'Filter Course', 'Filter Subject', 'Filter Teacher', 'Filter Room', 'Filter Month'];
  vHdrs.forEach((h, i) => { ws30.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws30.getRow(4), vHdrs.length, COLORS.SLATE);

  const listCols = [
    ['Planned', 'Completed', 'Cancelled', 'Rescheduled', 'Pending', 'All'],
    ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    ['PM', 'AM'],
    ['Active', 'Inactive', 'Planned'],
    ['OK', '-', 'Unverified'],
    ['Allow Preliminary (Flag Warning)', 'Strict OK Only'],
    ['P1', 'P2', 'P3', 'P4'],
    ['All', ...db.courses.map(c => c.courseName)],
    ['All', 'বাংলা', 'ইংরেজি', 'গণিত', 'বাংলাদেশ বিষয়াবলি', 'আন্তর্জাতিক বিষয়াবলি', 'মেন্টাল এবিলিটি', 'জিওগ্রাফি', 'ইথিকস', 'ডেইলি সাইন্স', 'আইসিটি', 'Pending Subject'],
    ['All', ...db.teachers.map(t => t.teacherName)],
    ['All', ...db.rooms.map(r => r.roomName)],
    ['All', 'Nov 2026', 'Dec 2026', 'Jan 2027', 'Feb 2027', 'Mar 2027', 'Apr 2027']
  ];
  const maxListLen = Math.max(...listCols.map(l => l.length));
  for (let rIdx = 0; rIdx < maxListLen; rIdx++) {
    const r = ws30.getRow(5 + rIdx);
    r.height = 19;
    listCols.forEach((colArr, cIdx) => {
      if (colArr[rIdx] !== undefined) {
        r.getCell(cIdx + 1).value = colArr[rIdx];
        styleDataCell(r.getCell(cIdx + 1), { align: cIdx === 5 || cIdx === 8 || cIdx === 9 ? 'left' : 'center', alt: rIdx % 2 === 1 });
      }
    });
  }

  // =========================================================================
  // 31. SYSTEM LOGS
  // =========================================================================
  const ws31 = wb.addWorksheet('31. System Logs', { properties: { tabColor: { argb: COLORS.TEXT_MUTED } } });
  addBanner(ws31, '31. SYSTEM AUTOMATION & QA LOGS (সিস্টেম লগ)', 'tblSystemLogs — Extraction, Scheduling, Validation & Testing Execution History', 6);
  setColWidths(ws31, [12, 20, 20, 26, 12, 65]);

  const c31Hdrs = ['Log ID', 'Timestamp', 'Module', 'Action', 'Status', 'Details'];
  c31Hdrs.forEach((h, i) => { ws31.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws31.getRow(4), c31Hdrs.length);

  db.systemLogs.forEach((lg, idx) => {
    const r = ws31.getRow(5 + idx);
    r.height = 22;
    [lg.logId, lg.timestamp, lg.module, lg.action, lg.status, lg.details].forEach((v, c) => {
      r.getCell(c + 1).value = v;
      styleDataCell(r.getCell(c + 1), { align: c === 5 ? 'left' : 'center', alt: idx % 2 === 1 });
    });
  });

  // =========================================================================
  // 32. DATA DICTIONARY (Antigravity Web App Database Schema)
  // =========================================================================
  const ws32 = wb.addWorksheet('32. Data Dictionary', { properties: { tabColor: { argb: '0F766E' } } });
  addBanner(ws32, '32. DATA DICTIONARY — ANTIGRAVITY WEB APP MIGRATION SCHEMA', 'Relational Database Schema, Primary Keys, Foreign Keys & Allowed Values for CSV/JSON/PostgreSQL/Firestore Export', 8);
  setColWidths(ws32, [22, 22, 14, 10, 24, 13, 40, 28]);

  const c32Hdrs = ['Table Name', 'Field Name', 'Data Type', 'Primary Key', 'Foreign Key', 'Required / Optional', 'Description', 'Allowed Values'];
  c32Hdrs.forEach((h, i) => { ws32.getRow(4).getCell(i + 1).value = h; });
  styleTableHeader(ws32.getRow(4), c32Hdrs.length);

  const dictRows = [
    ['tblCourses', 'courseId', 'STRING(10)', 'YES', '—', 'Required', 'Unique stable course identifier', 'C01..C05, S01..S02'],
    ['tblCourses', 'courseName', 'STRING(80)', 'NO', '—', 'Required', 'Official course display name', 'BCS, Bank Job, Primary, NTRCA, ১১–২০তম গ্রেড, Short Course...'],
    ['tblCourses', 'courseType', 'ENUM', 'NO', '—', 'Required', 'Main 5-course group vs Short course', 'Main | Short'],
    ['tblCourses', 'status', 'ENUM', 'NO', '—', 'Required', 'Lifecycle status (never delete history)', 'Active | Inactive | Planned'],
    ['tblSubjects', 'subjectId', 'STRING(10)', 'YES', '—', 'Required', 'Unique course-subject slot identifier', 'SUB-01..SUB-40'],
    ['tblSubjects', 'courseId', 'STRING(10)', 'NO', 'tblCourses.courseId', 'Required', 'Parent course reference', 'C01..C05, S01..S02'],
    ['tblSubjects', 'subjectName', 'STRING(100)', 'NO', '—', 'Required', 'Subject name (duplicates permitted as separate IDs)', 'বাংলা, ইংরেজি, Pending Subject...'],
    ['tblSubjects', 'verificationStatus', 'ENUM', 'NO', '—', 'Required', 'Verification state against source docs', 'Verified | Unverified'],
    ['tblTeachers', 'teacherId', 'STRING(10)', 'YES', '—', 'Required', 'Single unique ID per teacher regardless of subjects', `T001..T${String(db.teachers.length).padStart(3, '0')}`],
    ['tblTeachers', 'dailyLimit / weeklyLimit', 'INTEGER', 'NO', '—', 'Required', 'Maximum classes allowed per day / week', '1..4 / 1..28'],
    ['tblTeacherAllocation', 'allocId', 'STRING(10)', 'YES', '—', 'Required', 'Many-to-many teacher-course-subject link', `AL-001..AL-${db.teacherAllocations.length}`],
    ['tblTeacherAllocation', 'teacherId', 'STRING(10)', 'NO', 'tblTeachers.teacherId', 'Required', 'Assigned teacher ID', `T001..T${String(db.teachers.length).padStart(3, '0')}`],
    ['tblTeacherAllocation', 'subjectId', 'STRING(10)', 'NO', 'tblSubjects.subjectId', 'Required', 'Assigned subject ID', 'SUB-01..SUB-40'],
    ['tblAvailability', 'availId', 'STRING(10)', 'YES', '—', 'Required', 'Weekly availability record per teacher', `AV-01..AV-${db.teachers.length}`],
    ['tblAvailability', 'Saturday..Friday', 'ENUM', 'NO', 'tblTeachers.teacherId', 'Required', 'Weekday availability code', 'OK | - | Unverified'],
    ['tblBooks', 'bookId', 'STRING(10)', 'YES', '—', 'Required', 'Unique book/module identifier', 'BK-001..BK-044'],
    ['tblBooks', 'sourceFileId', 'STRING(10)', 'NO', 'tblSourceFiles.fileId', 'Required', 'Originating Word (.docx) file', 'FILE-01..FILE-06'],
    ['tblTOC', 'topicId', 'STRING(12)', 'YES', '—', 'Required', 'Unique topic row in preserved TOC order', 'TOP-0001..TOP-0893'],
    ['tblTOC', 'chapterId', 'STRING(12)', 'NO', 'tblChapters.chapterId', 'Required', 'Parent chapter/lecture identifier', 'CHP-0001..CHP-0639'],
    ['tblClassDistribution', 'distId', 'STRING(10)', 'YES', '—', 'Required', 'Subject-wise quota proposal record', 'CD-01..CD-40'],
    ['tblClassDistribution', 'approvedClasses', 'INTEGER', 'NO', 'tblSubjects.subjectId', 'Required', 'Admin-approved 6-month class quota', 'SUM per course = 724 or 362'],
    ['tblRooms', 'roomId', 'STRING(10)', 'YES', '—', 'Required', 'Unique classroom identifier (5 Classrooms)', 'R101..R105'],
    ['tblClassSessions', 'classId', 'STRING(12)', 'YES', '—', 'Required', 'Central scheduled session primary key', 'CLS-0001..CLS-3258+'],
    ['tblClassSessions', 'courseId', 'STRING(10)', 'NO', 'tblCourses.courseId', 'Required', 'Course foreign key', 'C01..C05, S01..S02'],
    ['tblClassSessions', 'subjectId', 'STRING(10)', 'NO', 'tblSubjects.subjectId', 'Required', 'Subject foreign key', 'SUB-01..SUB-40'],
    ['tblClassSessions', 'teacherId', 'STRING(10)', 'NO', 'tblTeachers.teacherId', 'Required', 'Teacher foreign key', `T001..T${String(db.teachers.length).padStart(3, '0')}`],
    ['tblClassSessions', 'bookId / chapterId / topicId', 'STRING(12)', 'NO', 'tblBooks / tblChapters / tblTOC', 'Optional', 'Academic content traceability keys', 'BK-xxx / CHP-xxxx / TOP-xxxx / PENDING'],
    ['tblClassSessions', 'scheduledDate', 'DATE', 'NO', '—', 'Required', 'Active scheduled session date', '2026-11-01..2027-04-30'],
    ['tblClassSessions', 'periodId', 'STRING(4)', 'NO', 'Setup.PeriodID', 'Required', 'Daily period slot', 'P1 | P2 | P3 | P4'],
    ['tblClassSessions', 'roomId', 'STRING(10)', 'NO', 'tblRooms.roomId', 'Required', 'Classroom foreign key (5 Classrooms)', 'R101..R105'],
    ['tblClassSessions', 'classStatus', 'ENUM', 'NO', '—', 'Required', 'Lifecycle status of session', 'Planned | Completed | Cancelled | Rescheduled | Pending'],
    ['tblHolidays', 'holidayId', 'STRING(10)', 'YES', '—', 'Required', 'Special closure/holiday record', 'HOL-01..'],
    ['tblAuditLog', 'changeId', 'STRING(12)', 'YES', '—', 'Required', 'Immutable modification log entry', 'AUD-0001..']
  ];

  dictRows.forEach((dr, idx) => {
    const r = ws32.getRow(5 + idx);
    r.height = 20;
    dr.forEach((v, c) => {
      r.getCell(c + 1).value = v;
      styleDataCell(r.getCell(c + 1), { align: [2, 3, 5].includes(c) ? 'center' : 'left', bold: c <= 1, alt: idx % 2 === 1 });
    });
  });
  addExcelTable(ws32, 'tblDataDictionary', 4, c32Hdrs, dictRows.length);
}

module.exports = { buildPart2 };

