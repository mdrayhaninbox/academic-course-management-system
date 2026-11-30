import { AcademicDB, ClassSession, Weekday } from './types';

export interface SessionConflict {
  conflictId: string;
  classId: string;
  severity: 'Critical' | 'Warning' | 'Information';
  type: string;
  date: string;
  periodId: string;
  courseName: string;
  teacherName: string;
  roomName: string;
  description: string;
  suggestion: string;
}

export function getWeekday(dateStr: string): Weekday {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const names: Weekday[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return names[dt.getUTCDay()];
}

export function getMonthLabel(dateStr: string): string {
  const [y, m] = dateStr.split('-').map(Number);
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${names[(m || 1) - 1]} ${y}`;
}

export function validateDatabase(db: AcademicDB): {
  conflicts: SessionConflict[];
  criticalCount: number;
  warningCount: number;
  sessionSeverity: Record<string, { severity: 'OK' | 'Warning' | 'Critical'; reason: string }>;
} {
  const conflicts: SessionConflict[] = [];
  const sessionSeverity: Record<string, { severity: 'OK' | 'Warning' | 'Critical'; reason: string }> = {};

  const courseMap = new Map(db.courses.map(c => [c.courseId, c]));
  const teacherMap = new Map(db.teachers.map(t => [t.teacherId, t]));
  const roomMap = new Map(db.rooms.map(r => [r.roomId, r]));
  const availMap = new Map(db.availability.map(a => [a.teacherId, a]));
  const holidaySet = new Set(db.holidays.filter(h => h.status === 'Active').map(h => h.date));
  const allocSet = new Set(db.teacherAllocations.filter(a => a.status === 'Active').map(a => `${a.teacherId}|${a.subjectId}`));

  const slotTeacherCount = new Map<string, number>();
  const slotRoomCount = new Map<string, number>();
  const slotCourseCount = new Map<string, number>();
  const teacherDayCount = new Map<string, number>();
  const teacherWeekCount = new Map<string, number>();
  const courseDayTeachers = new Map<string, Set<string>>();

  const startMs = Date.parse(db.setup.startDate + 'T00:00:00Z');
  const endMs = Date.parse(db.setup.endDate + 'T00:00:00Z');

  for (const s of db.classSessions) {
    if (s.classStatus === 'Cancelled') continue;
    const tKey = `${s.scheduledDate}|${s.periodId}|${s.teacherId}`;
    const rKey = `${s.scheduledDate}|${s.periodId}|${s.roomId}`;
    const cKey = `${s.scheduledDate}|${s.periodId}|${s.courseId}`;
    const tdKey = `${s.scheduledDate}|${s.teacherId}`;
    const cdKey = `${s.scheduledDate}|${s.courseId}`;
    const wk = Math.floor((Date.parse(s.scheduledDate + 'T00:00:00Z') - startMs) / (7 * 86400000)) + 1;
    const twKey = `${wk}|${s.teacherId}`;

    slotTeacherCount.set(tKey, (slotTeacherCount.get(tKey) || 0) + 1);
    slotRoomCount.set(rKey, (slotRoomCount.get(rKey) || 0) + 1);
    slotCourseCount.set(cKey, (slotCourseCount.get(cKey) || 0) + 1);
    teacherDayCount.set(tdKey, (teacherDayCount.get(tdKey) || 0) + 1);
    teacherWeekCount.set(twKey, (teacherWeekCount.get(twKey) || 0) + 1);
    if (!courseDayTeachers.has(cdKey)) courseDayTeachers.set(cdKey, new Set());
    courseDayTeachers.get(cdKey)!.add(s.teacherId);
  }

  // Also add Short Course sessions into teacher/room occupancy checks
  for (const sc of db.shortCourseSessions) {
    if (sc.classStatus === 'Cancelled') continue;
    const tKey = `${sc.scheduledDate}|${sc.periodId}|${sc.teacherId}`;
    const rKey = `${sc.scheduledDate}|${sc.periodId}|${sc.roomId}`;
    slotTeacherCount.set(tKey, (slotTeacherCount.get(tKey) || 0) + 1);
    slotRoomCount.set(rKey, (slotRoomCount.get(rKey) || 0) + 1);
  }

  let cSeq = 1;
  const pushConflict = (
    s: Pick<ClassSession, 'classId' | 'scheduledDate' | 'periodId' | 'courseId' | 'teacherId' | 'roomId'>,
    severity: 'Critical' | 'Warning',
    type: string,
    description: string,
    suggestion: string
  ) => {
    conflicts.push({
      conflictId: `CNF-${String(cSeq++).padStart(4, '0')}`,
      classId: s.classId,
      severity,
      type,
      date: s.scheduledDate,
      periodId: s.periodId,
      courseName: courseMap.get(s.courseId)?.courseName || s.courseId,
      teacherName: teacherMap.get(s.teacherId)?.teacherName || s.teacherId,
      roomName: roomMap.get(s.roomId)?.roomName || s.roomId,
      description,
      suggestion
    });
  };

  for (const s of db.classSessions) {
    if (s.classStatus === 'Cancelled') {
      sessionSeverity[s.classId] = { severity: 'OK', reason: 'Cancelled' };
      continue;
    }
    const course = courseMap.get(s.courseId);
    const teacher = teacherMap.get(s.teacherId);
    const room = roomMap.get(s.roomId);
    const avail = availMap.get(s.teacherId);
    const weekday = getWeekday(s.scheduledDate);
    const wk = Math.floor((Date.parse(s.scheduledDate + 'T00:00:00Z') - startMs) / (7 * 86400000)) + 1;

    let sev: 'OK' | 'Warning' | 'Critical' = 'OK';
    const reasons: string[] = [];

    if ((slotTeacherCount.get(`${s.scheduledDate}|${s.periodId}|${s.teacherId}`) || 0) > 1) {
      sev = 'Critical';
      reasons.push('Teacher double-booked');
      pushConflict(s, 'Critical', 'Teacher Double-Booking', 'Same teacher assigned to 2+ classes in this slot', 'Assign a qualified backup teacher');
    }
    if ((slotRoomCount.get(`${s.scheduledDate}|${s.periodId}|${s.roomId}`) || 0) > 1) {
      sev = 'Critical';
      reasons.push('Room double-booked');
      pushConflict(s, 'Critical', 'Room Double-Booking', 'Room assigned to multiple simultaneous classes', 'Move to a free slot in Room 105 (P1-P2) or free room');
    }
    if ((slotCourseCount.get(`${s.scheduledDate}|${s.periodId}|${s.courseId}`) || 0) > 1) {
      sev = 'Critical';
      reasons.push('Duplicate course slot');
      pushConflict(s, 'Critical', 'Duplicate Course Slot', 'Course has duplicate entries in same period', 'Remove or reschedule duplicate');
    }
    if (course && !course.allowedPeriods.includes(s.periodId)) {
      sev = 'Critical';
      reasons.push('Unauthorized course period');
      pushConflict(s, 'Critical', 'Course Time Restriction', `${course.courseName} is only allowed in ${course.allowedPeriods.join(', ')}`, 'Move to allowed period');
    }
    const avVal = avail ? avail[weekday] : 'Unverified';
    if (avVal === '-') {
      sev = 'Critical';
      reasons.push('Teacher unavailable');
      pushConflict(s, 'Critical', 'Teacher Unavailable (-)', `${teacher?.teacherName || s.teacherId} is unavailable on ${weekday}`, 'Reassign available teacher');
    } else if (avVal === 'Unverified' && db.setup.unverifiedAvailabilityMode === 'Strict OK Only') {
      sev = 'Critical';
      reasons.push('Strict mode: unverified availability');
      pushConflict(s, 'Critical', 'Unverified Availability (Strict)', 'Teacher availability unverified under Strict OK Only mode', 'Verify teacher image');
    }
    if (teacher && (teacherDayCount.get(`${s.scheduledDate}|${s.teacherId}`) || 0) > teacher.dailyLimit) {
      sev = 'Critical';
      reasons.push('Daily limit exceeded');
      pushConflict(s, 'Critical', 'Daily Workload Exceeded', `Exceeds daily limit (${teacher.dailyLimit})`, 'Redistribute daily load');
    }
    if (teacher && (teacherWeekCount.get(`${wk}|${s.teacherId}`) || 0) > teacher.weeklyLimit) {
      sev = 'Critical';
      reasons.push('Weekly limit exceeded');
      pushConflict(s, 'Critical', 'Weekly Workload Exceeded', `Exceeds weekly limit (${teacher.weeklyLimit})`, 'Redistribute weekly load');
    }
    const sMs = Date.parse(s.scheduledDate + 'T00:00:00Z');
    if (Number.isNaN(sMs) || sMs < startMs || sMs > endMs) {
      sev = 'Critical';
      reasons.push('Date out of range');
      pushConflict(s, 'Critical', 'Date Outside Duration', `Date ${s.scheduledDate} outside ${db.setup.startDate}..${db.setup.endDate}`, 'Correct session date');
    }
    if (holidaySet.has(s.scheduledDate)) {
      sev = 'Critical';
      reasons.push('Scheduled on active holiday');
      pushConflict(s, 'Critical', 'Holiday Conflict', `${s.scheduledDate} is marked as an active holiday`, 'Reschedule to active day');
    }
    if (!allocSet.has(`${s.teacherId}|${s.subjectId}`)) {
      sev = 'Critical';
      reasons.push('Unqualified teacher-subject');
      pushConflict(s, 'Critical', 'Invalid Teacher Allocation', 'Teacher not allocated to this subject', 'Update Teacher Allocation or teacher');
    }
    if (teacher?.status === 'Inactive' || room?.status === 'Inactive') {
      sev = 'Critical';
      reasons.push('Inactive resource');
      pushConflict(s, 'Critical', 'Inactive Teacher/Room', 'Assigned teacher or room is Inactive', 'Select an Active resource');
    }
    if ((courseDayTeachers.get(`${s.scheduledDate}|${s.courseId}`)?.size || 0) > 1) {
      sev = 'Critical';
      reasons.push('Course-day split across multiple teachers');
      pushConflict(s, 'Critical', 'Course-Day Teacher Rule', 'All 4 daily classes of a course (or 2 for Bank Job) must be taken by one teacher on that day', 'Assign one consistent teacher for all periods of this course-day');
    }

    if (sev === 'OK' && (avVal === 'Unverified' || s.bookId === 'PENDING' || s.chapterId === 'PENDING')) {
      sev = 'Warning';
      reasons.push('Unverified availability / pending TOC');
    }

    sessionSeverity[s.classId] = { severity: sev, reason: reasons.join('; ') || 'OK' };
  }

  // Class distribution quota mismatch check
  for (const c of db.courses.filter(x => x.courseType === 'Main')) {
    const sumApp = db.classDistribution.filter(d => d.courseId === c.courseId).reduce((acc, d) => acc + d.approvedClasses, 0);
    if (sumApp !== c.sixMonthTarget) {
      conflicts.push({
        conflictId: `CNF-${String(cSeq++).padStart(4, '0')}`,
        classId: c.courseId,
        severity: 'Critical',
        type: 'Subject Allocation Mismatch',
        date: '—',
        periodId: '—',
        courseName: c.courseName,
        teacherName: '—',
        roomName: '—',
        description: `Approved subject sum (${sumApp}) != course target (${c.sixMonthTarget})`,
        suggestion: 'Adjust approved classes in Class Distribution'
      });
    }
  }

  // Summary warnings for unverified source records
  const unvAvailCount = db.availability.filter(a => a.verificationStatus === 'Unverified').length;
  if (unvAvailCount > 0) {
    conflicts.push({
      conflictId: `CNF-${String(cSeq++).padStart(4, '0')}`,
      classId: 'AVAILABILITY',
      severity: 'Warning',
      type: 'Teacher Availability Unverified',
      date: '—',
      periodId: '—',
      courseName: 'All Courses',
      teacherName: `${unvAvailCount} Teachers`,
      roomName: '—',
      description: 'Updated Teacher Availability image was not present locally; weekday cells marked Unverified.',
      suggestion: 'Upload teacher image and mark OK / - in Teacher Availability'
    });
  }

  const criticalCount = conflicts.filter(c => c.severity === 'Critical').length;
  const warningCount = conflicts.filter(c => c.severity === 'Warning').length;
  return { conflicts, criticalCount, warningCount, sessionSeverity };
}

export function exportToCSV<T extends object>(filename: string, rows: T[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [
    headers.join(','),
    ...rows.map(r => headers.map(h => esc((r as Record<string, unknown>)[h])).join(',')),
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToJSON(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
