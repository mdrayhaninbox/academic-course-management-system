import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import {
  AcademicDB,
  AvailCode,
  ClassDistribution,
  ClassSession,
  Course,
  Holiday,
  ShortCourseSession,
  SubTopic,
  TeacherAvailability,
  TopicItem
} from './types';

export interface ExcelImportPreview {
  fileName: string;
  sheetsFound: string[];
  changedSessions: ClassSession[];
  changedTopics: TopicItem[];
  updatedAvailability: TeacherAvailability[] | null;
  updatedDistribution: ClassDistribution[] | null;
  updatedShortCourses: ShortCourseSession[] | null;
  updatedCourses: Course[] | null;
  updatedHolidays: Holiday[] | null;
  summary: {
    sessionsChanged: number;
    sessionsAdded: number;
    topicsChanged: number;
    availabilityChanged: number;
    distributionChanged: number;
    shortCoursesCount: number | null;
    coursesChanged: number;
    holidaysCount: number | null;
  };
  warnings: string[];
}

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  if (typeof val === 'object') {
    if ('result' in val && val.result !== undefined && val.result !== null) {
      return cellToString(val.result as ExcelJS.CellValue);
    }
    if ('text' in val && typeof val.text === 'string') return val.text;
    if ('richText' in val && Array.isArray(val.richText)) {
      return val.richText.map(r => r.text).join('');
    }
    if ('hyperlink' in val && typeof val.text === 'string') return val.text;
    return String(val);
  }
  return String(val).trim();
}

function normalizeAvail(raw: string): AvailCode {
  const s = raw.trim().toUpperCase();
  if (s === 'OK' || s === 'YES' || s === 'AVAILABLE') return 'OK';
  if (s === '-' || s === 'NO' || s === 'UNAVAILABLE' || s === 'N/A') return '-';
  return 'Unverified';
}

function styleHeaderRow(row: ExcelJS.Row, colCount: number, bg = '1B365D') {
  row.height = 24;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'CBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'CBD5E1' } },
      left: { style: 'thin', color: { argb: 'CBD5E1' } },
      right: { style: 'thin', color: { argb: 'CBD5E1' } }
    };
  }
}

function addStyledSheet(
  wb: ExcelJS.Workbook,
  sheetName: string,
  headers: string[],
  rows: (string | number)[][],
  widths: number[]
) {
  const ws = wb.addWorksheet(sheetName.slice(0, 31));
  const titleRow = ws.addRow([`${sheetName} — Exported from Academic Management Web Console (${new Date().toISOString().slice(0, 10)})`]);
  ws.mergeCells(1, 1, 1, headers.length);
  titleRow.height = 24;
  titleRow.getCell(1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  titleRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0F2744' } };
  titleRow.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  const hdrRow = ws.addRow(headers);
  styleHeaderRow(hdrRow, headers.length);

  rows.forEach((r, idx) => {
    const row = ws.addRow(r);
    row.height = 19;
    const alt = idx % 2 === 1;
    for (let c = 1; c <= headers.length; c++) {
      const cell = row.getCell(c);
      cell.font = { name: 'Calibri', size: 9.5, color: { argb: '1E293B' } };
      if (alt) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F8FAFC' } };
      }
      cell.border = {
        top: { style: 'hair', color: { argb: 'E2E8F0' } },
        bottom: { style: 'hair', color: { argb: 'E2E8F0' } },
        left: { style: 'hair', color: { argb: 'E2E8F0' } },
        right: { style: 'hair', color: { argb: 'E2E8F0' } }
      };
    }
  });

  widths.forEach((w, idx) => {
    ws.getColumn(idx + 1).width = w;
  });
  ws.views = [{ state: 'frozen', ySplit: 2 }];
  return ws;
}

function triggerDownload(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportSingleSheetXlsx<T extends object>(
  filename: string,
  sheetName: string,
  rows: T[]
) {
  if (!rows.length) return;
  const wb = new ExcelJS.Workbook();
  const headers = Object.keys(rows[0]);
  const body = rows.map(r => headers.map(h => {
    const v = (r as Record<string, unknown>)[h];
    return typeof v === 'number' ? v : String(v ?? '');
  }));
  const widths = headers.map(h => Math.max(14, Math.min(38, h.length + 6)));
  addStyledSheet(wb, sheetName, headers, body, widths);
  const buf = await wb.xlsx.writeBuffer();
  triggerDownload(buf, filename);
}

export async function exportAcademicWorkbookXlsx(db: AcademicDB) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Academic & Course Management System';
  wb.created = new Date();

  const cMap = new Map(db.courses.map(c => [c.courseId, c.courseName]));
  const sMap = new Map(db.subjects.map(s => [s.subjectId, s.subjectName]));
  const tMap = new Map(db.teachers.map(t => [t.teacherId, t.teacherName]));
  const rMap = new Map(db.rooms.map(r => [r.roomId, r.roomName]));
  const bMap = new Map(db.books.map(b => [b.bookId, b.bookName]));

  // Summary Sheet
  const mainCourses = db.courses.filter(c => c.courseType === 'Main');
  addStyledSheet(
    wb,
    '01. Summary',
    ['Metric / Course', 'Planned / Target', 'Completed', 'Remaining / Info'],
    [
      ['Planning Start Date', db.setup.startDate, '-', `End: ${db.setup.endDate}`],
      ['Total Calendar Days', db.setup.totalCalendarDays, '-', `${db.setup.weeklyClassDays} Days / Week`],
      ['Total Class Sessions', db.classSessions.length, db.classSessions.filter(x => x.classStatus === 'Completed').length, db.classSessions.filter(x => ['Planned', 'Pending', 'Rescheduled'].includes(x.classStatus)).length],
      ['Short Course Sessions', db.shortCourseSessions.length, db.shortCourseSessions.filter(x => x.classStatus === 'Completed').length, 'Counted Separately'],
      ...mainCourses.map(c => {
        const list = db.classSessions.filter(x => x.courseId === c.courseId && x.classStatus !== 'Cancelled');
        const done = list.filter(x => x.classStatus === 'Completed').length;
        return [c.courseName, list.length, done, list.length - done];
      })
    ],
    [28, 18, 16, 26]
  );

  // Courses
  addStyledSheet(
    wb,
    '04. Course Database',
    ['Course ID', 'Course Name', 'Type', 'Start Date', 'End Date', 'Duration Days', 'Allowed Periods', 'Daily Target', 'Weekly Target', '6M Target', 'Default Room', 'Status', 'Remarks'],
    db.courses.map(c => [
      c.courseId, c.courseName, c.courseType, c.startDate, c.endDate, c.durationDays,
      c.allowedPeriods.join(','), c.dailyTarget, c.weeklyTarget, c.sixMonthTarget,
      c.defaultRoomId, c.status, c.remarks
    ]),
    [12, 20, 10, 13, 13, 14, 18, 13, 13, 12, 13, 12, 34]
  );

  // Teacher Availability
  addStyledSheet(
    wb,
    '08. Teacher Availability',
    ['Avail ID', 'Teacher ID', 'Teacher Name', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Verification Status', 'Source'],
    db.availability.map(a => [
      a.availId, a.teacherId, a.teacherName, a.Saturday, a.Sunday, a.Monday,
      a.Tuesday, a.Wednesday, a.Thursday, a.Friday, a.verificationStatus, a.sourceReference
    ]),
    [10, 11, 20, 12, 12, 12, 12, 12, 12, 12, 18, 30]
  );

  // Class Distribution
  addStyledSheet(
    wb,
    '12. Class Distribution',
    ['Dist ID', 'Course ID', 'Course Name', 'Subject ID', 'Subject Name', 'Subject Group', 'Books', 'Chapters', 'Topics', 'Proposed Classes', 'Approved Classes', 'Adjustment', 'Approval Status', 'Verification'],
    db.classDistribution.map(d => [
      d.distId, d.courseId, d.courseName, d.subjectId, d.subjectName, d.subjectGroup,
      d.totalBooks, d.chaptersCount, d.topicsCount, d.proposedClasses, d.approvedClasses,
      d.adjustment, d.approvalStatus, d.verificationStatus
    ]),
    [10, 11, 18, 12, 24, 18, 9, 10, 10, 15, 16, 12, 22, 14]
  );

  // Short Courses
  addStyledSheet(
    wb,
    '18. Short Course Management',
    ['Class ID', 'Course ID', 'Short Course Title', 'Subject Name', 'Teacher ID', 'Teacher Name', 'Scheduled Date', 'Period ID', 'Start', 'End', 'Duration', 'Room ID', 'Status', 'Remarks'],
    db.shortCourseSessions.map(sc => [
      sc.classId, sc.courseId, sc.shortCourseTitle, sc.subjectName, sc.teacherId,
      tMap.get(sc.teacherId) || '', sc.scheduledDate, sc.periodId, sc.startTime, sc.endTime,
      sc.duration, sc.roomId, sc.classStatus, sc.remarks
    ]),
    [11, 11, 18, 26, 11, 18, 14, 10, 10, 10, 10, 10, 14, 28]
  );

  // Class Sessions (matching round-trip import structure)
  addStyledSheet(
    wb,
    '19. Class Sessions',
    [
      'Class ID', 'Course ID', 'Course Name', 'Subject ID', 'Subject Name',
      'Teacher ID', 'Teacher Name', 'Book ID', 'Chapter ID', 'Topic ID',
      'Original Date', 'Scheduled Date', 'Period ID', 'Start Time', 'End Time',
      'Duration', 'Room ID', 'Class Type', 'Session #', 'Class Status',
      'Completion Date', 'Actual Duration', 'Remarks', 'Last Modified'
    ],
    db.classSessions.map(s => [
      s.classId, s.courseId, cMap.get(s.courseId) || s.courseId, s.subjectId, sMap.get(s.subjectId) || s.subjectId,
      s.teacherId, tMap.get(s.teacherId) || s.teacherId, s.bookId, s.chapterId, s.topicId,
      s.originalDate, s.scheduledDate, s.periodId, s.startTime, s.endTime,
      s.duration, s.roomId, s.classType, s.sessionNumber, s.classStatus,
      s.completionDate, String(s.actualDuration ?? ''), s.remarks, s.lastModifiedDate
    ]),
    [11, 10, 16, 11, 22, 11, 18, 10, 11, 11, 13, 13, 10, 11, 11, 10, 10, 12, 10, 14, 14, 14, 26, 13]
  );

  // Holidays
  addStyledSheet(
    wb,
    '29. Holiday Database',
    ['Holiday ID', 'Date', 'Holiday Name', 'Course Scope', 'Status', 'Remarks'],
    db.holidays.map(h => [h.holidayId, h.date, h.holidayName, h.courseScope, h.status, h.remarks]),
    [12, 14, 28, 18, 14, 34]
  );

  // TOC & Course Content Snapshot (includes Sub-Topics, Scheduled Date & Teacher)
  const sessionsByTopicExport = new Map<string, ClassSession[]>();
  const sessionsByChapExport = new Map<string, ClassSession[]>();
  for (const s of db.classSessions) {
    if (s.classStatus === 'Cancelled') continue;
    if (s.topicId && s.topicId !== 'PENDING') {
      if (!sessionsByTopicExport.has(s.topicId)) sessionsByTopicExport.set(s.topicId, []);
      sessionsByTopicExport.get(s.topicId)!.push(s);
    }
    if (s.chapterId && s.chapterId !== 'PENDING') {
      if (!sessionsByChapExport.has(s.chapterId)) sessionsByChapExport.set(s.chapterId, []);
      sessionsByChapExport.get(s.chapterId)!.push(s);
    }
  }
  const chapMapExport = new Map(db.chapters.map(c => [c.chapterId, c]));
  const topicLiveMapExport = new Map(db.topics.map(t => [t.topicId, t]));
  const seenTocTopicIds = new Set<string>();
  const tocExportRows: (string | number)[][] = db.tocEntries.map(t => {
    seenTocTopicIds.add(t.topicId);
    const liveTp = topicLiveMapExport.get(t.topicId);
    const liveCh = chapMapExport.get(t.chapterId);
    const subs = liveTp?.subTopics || t.subTopics || [];
    const subStr = subs.map((st, i) => `${i + 1}. ${st.title}${st.completed ? ' [Done]' : ''}`).join(' | ');
    const sess = sessionsByTopicExport.get(t.topicId) || sessionsByChapExport.get(t.chapterId) || [];
    const datesStr = sess.map(s => `${s.scheduledDate} (${s.periodId})`).join(', ') || 'Not Assigned';
    const teachStr = Array.from(new Set(sess.map(s => tMap.get(s.teacherId) || s.teacherId))).join(', ') || '—';
    return [
      t.topicId, t.fileId, t.bookId, t.courseName, t.subjectName, t.chapterId,
      liveCh?.chapterNo || t.chapterNo, liveCh?.chapterName || t.chapterName,
      liveTp?.topicNo || t.topicNo, liveTp?.topicName || t.topicName,
      liveTp?.pageNumber || t.pageNumber, liveTp?.verification || t.verification,
      subStr, sess.length, datesStr, teachStr
    ];
  });
  for (const tp of db.topics) {
    if (seenTocTopicIds.has(tp.topicId)) continue;
    const bk = db.books.find(b => b.bookId === tp.bookId);
    const ch = chapMapExport.get(tp.chapterId);
    const subStr = (tp.subTopics || []).map((st, i) => `${i + 1}. ${st.title}${st.completed ? ' [Done]' : ''}`).join(' | ');
    const sess = sessionsByTopicExport.get(tp.topicId) || sessionsByChapExport.get(tp.chapterId) || [];
    const datesStr = sess.map(s => `${s.scheduledDate} (${s.periodId})`).join(', ') || 'Not Assigned';
    const teachStr = Array.from(new Set(sess.map(s => tMap.get(s.teacherId) || s.teacherId))).join(', ') || '—';
    tocExportRows.push([
      tp.topicId, bk?.sourceFileId || 'WEB-ADDED', tp.bookId,
      cMap.get(tp.courseId) || tp.courseId, sMap.get(tp.subjectId) || bk?.subjectName || tp.subjectId,
      tp.chapterId, ch?.chapterNo || '', ch?.chapterName || '',
      tp.topicNo, tp.topicName, tp.pageNumber, tp.verification,
      subStr, sess.length, datesStr, teachStr
    ]);
  }
  addStyledSheet(
    wb,
    '10. Table of Contents',
    [
      'Topic ID', 'File ID', 'Book ID', 'Course Name', 'Subject Name', 'Chapter ID',
      'Chapter No', 'Chapter Name', 'Topic No', 'Topic Name', 'Page Number',
      'Verification', 'Sub-Topics', 'Scheduled Classes', 'Scheduled Dates', 'Assigned Teachers'
    ],
    tocExportRows,
    [11, 10, 10, 16, 22, 11, 12, 28, 12, 36, 13, 14, 38, 14, 24, 22]
  );

  // Rooms + Audit Log
  addStyledSheet(
    wb,
    '13. Room Database',
    ['Room ID', 'Room Name', 'Purpose', 'Capacity', 'Type', 'Availability', 'Status', 'Remarks'],
    db.rooms.map(r => [r.roomId, r.roomName, r.purpose, r.capacity, r.roomType, r.availability, r.status, r.remarks]),
    [10, 14, 28, 10, 18, 18, 12, 32]
  );

  addStyledSheet(
    wb,
    '28. Audit Log',
    ['Change ID', 'Class ID', 'Field', 'Old Value', 'New Value', 'Modified By', 'Date', 'Reason'],
    db.auditLog.map(a => [a.changeId, a.classId, a.changedField, a.oldValue, a.newValue, a.modifiedBy, a.modificationDate, a.reason]),
    [18, 12, 16, 18, 18, 22, 14, 32]
  );

  void bMap;
  void rMap;

  const buf = await wb.xlsx.writeBuffer();
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(buf, `Complete_Academic_Management_System_${stamp}.xlsx`);
}

function findHeaderRowIndex(ws: ExcelJS.Worksheet, expectedKeywords: string[]): number {
  const maxCheck = Math.min(10, ws.rowCount);
  for (let r = 1; r <= maxCheck; r++) {
    const row = ws.getRow(r);
    const vals: string[] = [];
    row.eachCell({ includeEmpty: false }, c => vals.push(cellToString(c.value).toLowerCase()));
    const joined = vals.join(' | ');
    if (expectedKeywords.every(k => joined.includes(k.toLowerCase()))) return r;
  }
  return -1;
}

function mapColumns(row: ExcelJS.Row): Record<string, number> {
  const map: Record<string, number> = {};
  row.eachCell({ includeEmpty: false }, (c, colNumber) => {
    const key = cellToString(c.value).toLowerCase().replace(/\s+/g, ' ').trim();
    if (key) map[key] = colNumber;
  });
  return map;
}

function getCol(map: Record<string, number>, row: ExcelJS.Row, aliases: string[]): string {
  for (const a of aliases) {
    const col = map[a.toLowerCase()];
    if (col) return cellToString(row.getCell(col).value);
  }
  return '';
}

async function loadWorkbookSafe(buf: ArrayBuffer): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(buf);
    return wb;
  } catch {
    // Strip chart/drawing XML when loading desktop-saved Excel files that ExcelJS reconciler cannot parse
    const zip = await JSZip.loadAsync(buf);
    for (const key of Object.keys(zip.files)) {
      if (key.startsWith('xl/drawings/') || key.startsWith('xl/charts/')) {
        zip.remove(key);
      } else if (key.startsWith('xl/worksheets/_rels/') && key.endsWith('.rels')) {
        const xml = await zip.file(key)?.async('string');
        if (xml) zip.file(key, xml.replace(/<Relationship[^>]+drawing[^>]*\/>/g, ''));
      } else if (key.startsWith('xl/worksheets/') && key.endsWith('.xml')) {
        const xml = await zip.file(key)?.async('string');
        if (xml && xml.includes('<drawing')) {
          zip.file(key, xml.replace(/<drawing[^>]*\/>/g, ''));
        }
      }
    }
    const cleaned = await zip.generateAsync({ type: 'arraybuffer' });
    const retryWb = new ExcelJS.Workbook();
    await retryWb.xlsx.load(cleaned);
    return retryWb;
  }
}

export async function parseExcelWorkbookImport(
  file: File,
  currentDb: AcademicDB
): Promise<ExcelImportPreview> {
  const buf = await file.arrayBuffer();
  const wb = await loadWorkbookSafe(buf);

  const sheetsFound = wb.worksheets.map(s => s.name);
  const warnings: string[] = [];
  const changedSessions: ClassSession[] = [];
  const changedTopics: TopicItem[] = [];
  let sessionsAdded = 0;
  let updatedAvailability: TeacherAvailability[] | null = null;
  let availabilityChanged = 0;
  let updatedDistribution: ClassDistribution[] | null = null;
  let distributionChanged = 0;
  let updatedShortCourses: ShortCourseSession[] | null = null;
  let updatedCourses: Course[] | null = null;
  let coursesChanged = 0;
  let updatedHolidays: Holiday[] | null = null;

  const teacherNameToId = new Map(currentDb.teachers.map(t => [t.teacherName.trim(), t.teacherId]));
  const roomNameToId = new Map(currentDb.rooms.map(r => [r.roomName.trim(), r.roomId]));
  const sessMap = new Map(currentDb.classSessions.map(s => [s.classId, s]));
  const periodMap = new Map(currentDb.setup.periods.map(p => [p.periodId, p]));

  // 1. Parse Class Sessions sheet
  const wsSess = wb.worksheets.find(s => s.name.toLowerCase().includes('class sessions'));
  if (wsSess) {
    const hIdx = findHeaderRowIndex(wsSess, ['class id']);
    if (hIdx > 0) {
      const cols = mapColumns(wsSess.getRow(hIdx));
      for (let r = hIdx + 1; r <= wsSess.rowCount; r++) {
        const row = wsSess.getRow(r);
        const classId = getCol(cols, row, ['class id']);
        if (!classId || !classId.startsWith('CLS-')) continue;

        const existing = sessMap.get(classId);
        const rawBookId = getCol(cols, row, ['book id']) || existing?.bookId || 'BK-009';
        const rawChapterId = getCol(cols, row, ['chapter id']) || existing?.chapterId || 'CHP-0076';
        const rawTopicId = getCol(cols, row, ['topic id']) || existing?.topicId || 'TOP-0105';
        const rawDate = getCol(cols, row, ['scheduled date', 'date']);
        const rawPeriod = getCol(cols, row, ['period id', 'period']);
        const rawTeacherId = getCol(cols, row, ['teacher id']);
        const rawTeacherName = getCol(cols, row, ['teacher name', 'teacher', 'teacher (edit)']);
        const teacherId = rawTeacherId || teacherNameToId.get(rawTeacherName) || existing?.teacherId || '';
        const rawRoomId = getCol(cols, row, ['room id']);
        const rawRoomName = getCol(cols, row, ['room', 'room (edit)']);
        const roomId = rawRoomId || roomNameToId.get(rawRoomName) || existing?.roomId || '';
        const rawStatus = getCol(cols, row, ['class status', 'status', 'status (edit)']);
        const validStatuses = ['Planned', 'Completed', 'Cancelled', 'Rescheduled', 'Pending'];
        const classStatus = (validStatuses.includes(rawStatus) ? rawStatus : existing?.classStatus || 'Planned') as ClassSession['classStatus'];
        const completionDate = getCol(cols, row, ['completion date']) || existing?.completionDate || '';
        const remarks = getCol(cols, row, ['remarks']) ?? existing?.remarks ?? '';
        const pObj = periodMap.get(rawPeriod || existing?.periodId || 'P1');

        if (existing) {
          const nextDate = rawDate || existing.scheduledDate;
          const nextPeriod = rawPeriod || existing.periodId;
          const modified =
            nextDate !== existing.scheduledDate ||
            nextPeriod !== existing.periodId ||
            teacherId !== existing.teacherId ||
            roomId !== existing.roomId ||
            rawBookId !== existing.bookId ||
            rawChapterId !== existing.chapterId ||
            rawTopicId !== existing.topicId ||
            classStatus !== existing.classStatus ||
            remarks !== (existing.remarks || '') ||
            completionDate !== (existing.completionDate || '');

          if (modified) {
            changedSessions.push({
              ...existing,
              bookId: rawBookId,
              chapterId: rawChapterId,
              topicId: rawTopicId,
              scheduledDate: nextDate,
              periodId: nextPeriod,
              startTime: pObj?.startDisplay || existing.startTime,
              endTime: pObj?.endDisplay || existing.endTime,
              teacherId,
              roomId,
              classStatus,
              completionDate,
              remarks,
              lastModifiedDate: new Date().toISOString().slice(0, 10)
            });
          }
        } else {
          sessionsAdded++;
          changedSessions.push({
            classId,
            courseId: getCol(cols, row, ['course id']) || 'C01',
            subjectId: getCol(cols, row, ['subject id']) || 'SUB-01',
            teacherId: teacherId || 'T001',
            bookId: getCol(cols, row, ['book id']) || 'BK-009',
            chapterId: getCol(cols, row, ['chapter id']) || 'CHP-0076',
            topicId: getCol(cols, row, ['topic id']) || 'TPC-0105',
            originalDate: getCol(cols, row, ['original date']) || rawDate || currentDb.setup.startDate,
            scheduledDate: rawDate || currentDb.setup.startDate,
            periodId: rawPeriod || 'P1',
            startTime: pObj?.startDisplay || '03:00',
            endTime: pObj?.endDisplay || '05:00',
            duration: currentDb.setup.classDurationMinutes || 120,
            roomId: roomId || 'R101',
            classType: getCol(cols, row, ['class type']) || 'Regular',
            sessionNumber: Number(getCol(cols, row, ['session #']) || currentDb.classSessions.length + sessionsAdded),
            originalRoutineId: '',
            modificationReference: 'Imported from Excel',
            classStatus,
            completionDate,
            actualDuration: Number(getCol(cols, row, ['actual duration']) || 0),
            remarks: remarks || 'Imported from Excel',
            createdDate: new Date().toISOString().slice(0, 10),
            lastModifiedDate: new Date().toISOString().slice(0, 10)
          });
        }
      }
    } else {
      warnings.push('Found "Class Sessions" sheet but could not locate header row containing "Class ID".');
    }
  }

  // 2. Parse Teacher Availability sheet
  const wsAvail = wb.worksheets.find(s => s.name.toLowerCase().includes('teacher availability'));
  if (wsAvail) {
    const hIdx = findHeaderRowIndex(wsAvail, ['teacher id', 'saturday']);
    if (hIdx > 0) {
      const cols = mapColumns(wsAvail.getRow(hIdx));
      const avMap = new Map(currentDb.availability.map(a => [a.teacherId, { ...a }]));
      for (let r = hIdx + 1; r <= wsAvail.rowCount; r++) {
        const row = wsAvail.getRow(r);
        const tid = getCol(cols, row, ['teacher id']);
        const target = avMap.get(tid);
        if (!target) continue;
        const days = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;
        let rowChanged = false;
        for (const d of days) {
          const val = normalizeAvail(getCol(cols, row, [d]));
          if (val !== target[d]) {
            target[d] = val;
            rowChanged = true;
          }
        }
        const rawVer = getCol(cols, row, ['verification status', 'status']);
        if (rowChanged) {
          availabilityChanged++;
          target.verificationStatus = rawVer || 'Verified (Excel Import)';
          target.sourceReference = `Imported from ${file.name}`;
        }
      }
      if (availabilityChanged > 0) {
        updatedAvailability = Array.from(avMap.values());
      }
    }
  }

  // 3. Parse Class Distribution sheet
  const wsDist = wb.worksheets.find(s => s.name.toLowerCase().includes('class distribution'));
  if (wsDist) {
    const hIdx = findHeaderRowIndex(wsDist, ['dist id', 'approved classes']);
    if (hIdx > 0) {
      const cols = mapColumns(wsDist.getRow(hIdx));
      const dMap = new Map(currentDb.classDistribution.map(d => [d.distId, { ...d }]));
      for (let r = hIdx + 1; r <= wsDist.rowCount; r++) {
        const row = wsDist.getRow(r);
        const distId = getCol(cols, row, ['dist id']);
        const target = dMap.get(distId);
        if (!target) continue;
        const rawApproved = Number(getCol(cols, row, ['approved classes']));
        if (!Number.isNaN(rawApproved) && rawApproved !== target.approvedClasses) {
          distributionChanged++;
          target.approvedClasses = rawApproved;
          target.adjustment = rawApproved - target.proposedClasses;
          target.approvalStatus = 'Imported from Excel';
        }
      }
      if (distributionChanged > 0) {
        updatedDistribution = Array.from(dMap.values());
      }
    }
  }

  // 4. Parse Course Database sheet
  const wsCourses = wb.worksheets.find(s => s.name.toLowerCase().includes('course database'));
  if (wsCourses) {
    const hIdx = findHeaderRowIndex(wsCourses, ['course id', 'course name']);
    if (hIdx > 0) {
      const cols = mapColumns(wsCourses.getRow(hIdx));
      const cMap = new Map(currentDb.courses.map(c => [c.courseId, { ...c }]));
      for (let r = hIdx + 1; r <= wsCourses.rowCount; r++) {
        const row = wsCourses.getRow(r);
        const cid = getCol(cols, row, ['course id']);
        const target = cMap.get(cid);
        if (!target) continue;
        const nextName = getCol(cols, row, ['course name']) || target.courseName;
        const nextStatus = getCol(cols, row, ['status']) || target.status;
        const nextStart = getCol(cols, row, ['start date']) || target.startDate;
        const nextEnd = getCol(cols, row, ['end date']) || target.endDate;
        if (nextName !== target.courseName || nextStatus !== target.status || nextStart !== target.startDate || nextEnd !== target.endDate) {
          coursesChanged++;
          target.courseName = nextName;
          target.status = nextStatus;
          target.startDate = nextStart;
          target.endDate = nextEnd;
        }
      }
      if (coursesChanged > 0) {
        updatedCourses = Array.from(cMap.values());
      }
    }
  }

  // 5. Parse Short Course Management sheet
  const wsShort = wb.worksheets.find(s => s.name.toLowerCase().includes('short course'));
  if (wsShort) {
    const hIdx = findHeaderRowIndex(wsShort, ['class id', 'short course']);
    if (hIdx > 0) {
      const cols = mapColumns(wsShort.getRow(hIdx));
      const parsed: ShortCourseSession[] = [];
      for (let r = hIdx + 1; r <= wsShort.rowCount; r++) {
        const row = wsShort.getRow(r);
        const id = getCol(cols, row, ['class id']);
        if (!id || !id.startsWith('SC-')) continue;
        const pId = getCol(cols, row, ['period id']) || 'P1';
        const pObj = periodMap.get(pId);
        parsed.push({
          classId: id,
          courseId: getCol(cols, row, ['course id']) || 'S01',
          shortCourseTitle: getCol(cols, row, ['short course title']) || 'Short Course',
          subjectName: getCol(cols, row, ['subject name']) || 'Special Class',
          teacherId: getCol(cols, row, ['teacher id']) || 'T001',
          scheduledDate: getCol(cols, row, ['scheduled date']) || currentDb.setup.startDate,
          periodId: pId,
          startTime: pObj?.startDisplay || '03:00',
          endTime: pObj?.endDisplay || '05:00',
          duration: Number(getCol(cols, row, ['duration']) || 120),
          roomId: getCol(cols, row, ['room id']) || 'R105',
          bookId: 'BK-033',
          chapterId: 'CHP-0430',
          topicId: 'TPC-0440',
          classStatus: getCol(cols, row, ['status']) || 'Planned',
          remarks: getCol(cols, row, ['remarks']) || 'Imported from Excel'
        });
      }
      if (parsed.length > 0 && JSON.stringify(parsed) !== JSON.stringify(currentDb.shortCourseSessions)) {
        updatedShortCourses = parsed;
      }
    }
  }

  // 6. Parse Holiday Database sheet
  const wsHol = wb.worksheets.find(s => s.name.toLowerCase().includes('holiday'));
  if (wsHol) {
    const hIdx = findHeaderRowIndex(wsHol, ['holiday id', 'holiday name']);
    if (hIdx > 0) {
      const cols = mapColumns(wsHol.getRow(hIdx));
      const parsed: Holiday[] = [];
      for (let r = hIdx + 1; r <= wsHol.rowCount; r++) {
        const row = wsHol.getRow(r);
        const hid = getCol(cols, row, ['holiday id']);
        const hName = getCol(cols, row, ['holiday name']);
        if (!hid && !hName) continue;
        parsed.push({
          holidayId: hid || `HOL-${String(parsed.length + 1).padStart(2, '0')}`,
          date: getCol(cols, row, ['date']),
          holidayName: hName || 'Holiday',
          courseScope: getCol(cols, row, ['course scope']) || 'All Courses',
          status: getCol(cols, row, ['status']) || 'Active',
          remarks: getCol(cols, row, ['remarks']) || ''
        });
      }
      if (parsed.length > 0 && JSON.stringify(parsed) !== JSON.stringify(currentDb.holidays)) {
        updatedHolidays = parsed;
      }
    }
  }

  // 7. Parse Table of Contents / Course Content Topics & Sub-Topics sheet
  const wsToc = wb.worksheets.find(s => s.name.toLowerCase().includes('table of contents'));
  if (wsToc) {
    const hIdx = findHeaderRowIndex(wsToc, ['topic id', 'topic name']);
    if (hIdx > 0) {
      const cols = mapColumns(wsToc.getRow(hIdx));
      const existingTopicMap = new Map(currentDb.topics.map(t => [t.topicId, t]));
      const bookLookup = new Map(currentDb.books.map(b => [b.bookId, b]));
      for (let r = hIdx + 1; r <= wsToc.rowCount; r++) {
        const row = wsToc.getRow(r);
        const topicId = getCol(cols, row, ['topic id']);
        if (!topicId || !topicId.startsWith('TOP-')) continue;
        const rawTopicName = getCol(cols, row, ['topic name']);
        if (!rawTopicName) continue;
        const rawTopicNo = getCol(cols, row, ['topic no', 'topic no.']);
        const rawPage = getCol(cols, row, ['page number']);
        const rawVer = getCol(cols, row, ['verification']) || 'Verified';
        const rawSubStr = getCol(cols, row, ['sub-topics', 'sub topics']);
        const parsedSubs: SubTopic[] = rawSubStr
          ? rawSubStr
              .split('|')
              .map(s => s.trim())
              .filter(Boolean)
              .map((entry, idx) => {
                const done = entry.endsWith('[Done]');
                const cleaned = entry
                  .replace(/\[Done\]$/i, '')
                  .replace(/^\d+\.\s*/, '')
                  .trim();
                return {
                  subTopicId: `ST-IMP-${topicId}-${idx + 1}`,
                  title: cleaned,
                  completed: done
                };
              })
          : [];

        const existing = existingTopicMap.get(topicId);
        if (existing) {
          const prevSubNorm = (existing.subTopics || []).map(s => `${s.title}|${Boolean(s.completed)}`).join(';');
          const nextSubNorm = parsedSubs.map(s => `${s.title}|${Boolean(s.completed)}`).join(';');
          const hasSubCol = Boolean(cols['sub-topics'] || cols['sub topics']);
          const nextSubs = hasSubCol ? parsedSubs : existing.subTopics || [];
          const changed =
            rawTopicName !== existing.topicName ||
            (rawTopicNo && rawTopicNo !== existing.topicNo) ||
            (rawPage && rawPage !== existing.pageNumber) ||
            rawVer !== existing.verification ||
            (hasSubCol && nextSubNorm !== prevSubNorm);
          if (changed) {
            changedTopics.push({
              ...existing,
              topicNo: rawTopicNo || existing.topicNo,
              topicName: rawTopicName,
              pageNumber: rawPage || existing.pageNumber,
              verification: rawVer,
              subTopics: nextSubs
            });
          }
        } else {
          const bookId = getCol(cols, row, ['book id']) || 'BK-009';
          const bk = bookLookup.get(bookId);
          changedTopics.push({
            topicId,
            chapterId: getCol(cols, row, ['chapter id']) || 'CHP-0001',
            bookId,
            courseId: bk?.courseId || 'C01',
            subjectId: bk?.subjectId || 'SUB-01',
            topicNo: rawTopicNo || '1',
            topicName: rawTopicName,
            pageNumber: rawPage || '-',
            sourceReference: `Imported from ${file.name}`,
            verification: rawVer,
            subTopics: parsedSubs
          });
        }
      }
    }
  }

  if (
    changedSessions.length === 0 &&
    changedTopics.length === 0 &&
    !updatedAvailability &&
    !updatedDistribution &&
    !updatedShortCourses &&
    !updatedCourses &&
    !updatedHolidays
  ) {
    warnings.push('No differences found compared to the currently loaded Academic Database.');
  }

  return {
    fileName: file.name,
    sheetsFound,
    changedSessions,
    changedTopics,
    updatedAvailability,
    updatedDistribution,
    updatedShortCourses,
    updatedCourses,
    updatedHolidays,
    summary: {
      sessionsChanged: changedSessions.length - sessionsAdded,
      sessionsAdded,
      topicsChanged: changedTopics.length,
      availabilityChanged,
      distributionChanged,
      shortCoursesCount: updatedShortCourses ? updatedShortCourses.length : null,
      coursesChanged,
      holidaysCount: updatedHolidays ? updatedHolidays.length : null
    },
    warnings
  };
}
