'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Lock, X } from 'lucide-react';
import { AcademicDB, ClassSession, Weekday } from '@/lib/types';

function getWeekdayName(dateStr: string): Weekday {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const names: Weekday[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return names[dt.getUTCDay()];
}

export default function SessionActionModal({
  session,
  db,
  isSignedIn,
  onClose,
  onSave
}: {
  session: ClassSession;
  db: AcademicDB;
  isSignedIn: boolean;
  onClose: () => void;
  onSave: (patch: {
    classId: string;
    scheduledDate: string;
    periodId: string;
    teacherId: string;
    roomId: string;
    bookId: string;
    chapterId: string;
    topicId: string;
    classStatus: ClassSession['classStatus'];
    actualDuration: number;
    remarks: string;
    reason: string;
    applyToCourseDay: boolean;
  }) => void;
}) {
  const [scheduledDate, setScheduledDate] = useState(session.scheduledDate);
  const [periodId, setPeriodId] = useState(session.periodId);
  const [teacherId, setTeacherId] = useState(session.teacherId);
  const [roomId, setRoomId] = useState(session.roomId);
  const [bookId, setBookId] = useState(session.bookId);
  const [topicId, setTopicId] = useState(session.topicId);
  const [classStatus, setClassStatus] = useState<ClassSession['classStatus']>(session.classStatus);
  const [actualDuration, setActualDuration] = useState<number>(Number(session.actualDuration || session.duration || 120));
  const [remarks, setRemarks] = useState(session.remarks || '');
  const [reason, setReason] = useState('Schedule adjustment via Daily Operations');
  const [applyToCourseDay, setApplyToCourseDay] = useState(false);

  const course = db.courses.find(c => c.courseId === session.courseId);
  const subject = db.subjects.find(s => s.subjectId === session.subjectId);
  const courseBooks = useMemo(() => db.books.filter(b => b.courseId === session.courseId), [db.books, session.courseId]);
  const bookTopics = useMemo(() => db.topics.filter(t => t.bookId === bookId), [db.topics, bookId]);
  const selectedTopic = bookTopics.find(t => t.topicId === topicId);
  const effectiveChapterId = selectedTopic?.chapterId || session.chapterId;
  const book = db.books.find(b => b.bookId === bookId);
  const chapter = db.chapters.find(c => c.chapterId === effectiveChapterId);

  // Live Pre-Save Constraint Check
  const liveWarnings = useMemo(() => {
    const warns: { severity: 'Critical' | 'Warning'; msg: string }[] = [];
    if (classStatus === 'Cancelled') return warns;

    const othersSameSlot = db.classSessions.filter(
      s => s.classId !== session.classId && s.classStatus !== 'Cancelled' && s.scheduledDate === scheduledDate && s.periodId === periodId
    );
    if (!applyToCourseDay && othersSameSlot.some(s => s.teacherId === teacherId)) {
      warns.push({ severity: 'Critical', msg: 'Selected teacher already has another class in this date & period.' });
    }
    if (!applyToCourseDay && othersSameSlot.some(s => s.roomId === roomId)) {
      warns.push({ severity: 'Critical', msg: 'Selected classroom is already booked in this date & period.' });
    }
    if (course && !course.allowedPeriods.includes(periodId)) {
      warns.push({
        severity: 'Critical',
        msg: `${course.courseName} is only permitted in periods: ${course.allowedPeriods.join(', ')}.`
      });
    }
    const weekday = getWeekdayName(scheduledDate);
    const av = db.availability.find(a => a.teacherId === teacherId);
    if (av && av[weekday] === '-') {
      warns.push({ severity: 'Critical', msg: `Teacher is marked unavailable (-) on ${weekday}.` });
    } else if (av && av[weekday] === 'Unverified') {
      warns.push({ severity: 'Warning', msg: `Teacher availability on ${weekday} is Unverified.` });
    }
    if (db.holidays.some(h => h.date === scheduledDate && h.status === 'Active')) {
      warns.push({ severity: 'Critical', msg: `${scheduledDate} is marked as an Active Holiday.` });
    }
    if (!applyToCourseDay && teacherId !== session.teacherId) {
      const sameCourseDayOtherPeriods = db.classSessions.some(
        s =>
          s.classId !== session.classId &&
          s.classStatus !== 'Cancelled' &&
          s.scheduledDate === scheduledDate &&
          s.courseId === session.courseId &&
          s.teacherId !== teacherId
      );
      if (sameCourseDayOtherPeriods) {
        warns.push({
          severity: 'Warning',
          msg: 'Course-Day Rule: Other periods of this course today have a different teacher. Enable "Apply Teacher/Status to all 4 course periods today" below to keep the day consistent.'
        });
      }
    }
    return warns;
  }, [
    classStatus,
    db.classSessions,
    db.availability,
    db.holidays,
    session.classId,
    session.teacherId,
    session.courseId,
    scheduledDate,
    periodId,
    teacherId,
    roomId,
    course,
    applyToCourseDay
  ]);

  const hasCritical = liveWarnings.some(w => w.severity === 'Critical');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 no-print">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden">
        <div className="bg-gradient-to-r from-[#1B365D] to-[#0F2342] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-sky-200 font-semibold">
              {session.classId} • {course?.courseName}
            </div>
            <h3 className="font-bold text-base mt-0.5">{subject?.subjectName} — Edit / Reschedule Session</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {!isSignedIn && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center gap-2 text-amber-900">
              <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Public Read-Only mode: Sign in with Firebase Auth from the sidebar to save edits to cloud.</span>
            </div>
          )}

          {/* Book, Chapter & Topic Traceability Selector */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
            <div className="font-semibold text-[#1B365D]">Syllabus Traceability ({book?.bookName || bookId})</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={bookId}
                onChange={e => {
                  const nextBk = e.target.value;
                  setBookId(nextBk);
                  const firstTp = db.topics.find(t => t.bookId === nextBk);
                  setTopicId(firstTp?.topicId || 'PENDING');
                }}
                className="border border-slate-300 rounded-lg px-2 py-1.5 bg-white text-[11px]"
              >
                {courseBooks.map(b => (
                  <option key={b.bookId} value={b.bookId}>{b.bookId}: {b.bookName}</option>
                ))}
              </select>
              <select
                value={topicId}
                onChange={e => setTopicId(e.target.value)}
                className="border border-slate-300 rounded-lg px-2 py-1.5 bg-white text-[11px]"
              >
                <option value="PENDING">PENDING / General Topic</option>
                {bookTopics.map(t => (
                  <option key={t.topicId} value={t.topicId}>
                    {t.topicNo}: {t.topicName.slice(0, 55)}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-slate-600 text-[11px]">
              <b>Chapter:</b> {chapter ? `${chapter.chapterNo} — ${chapter.chapterName}` : effectiveChapterId}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 block">Scheduled Date</span>
              <input
                type="date"
                min={db.setup.startDate}
                max={db.setup.endDate}
                value={scheduledDate}
                onChange={e => setScheduledDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 block">Period Slot</span>
              <select
                value={periodId}
                onChange={e => setPeriodId(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
              >
                {db.setup.periods.map(p => (
                  <option key={p.periodId} value={p.periodId}>
                    {p.periodId} ({p.startDisplay}–{p.endDisplay} {db.setup.timeMode})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 block">Assigned Teacher</span>
              <select
                value={teacherId}
                onChange={e => setTeacherId(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
              >
                {db.teachers.map(t => (
                  <option key={t.teacherId} value={t.teacherId}>
                    {t.teacherName} ({t.subjectGroup})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 block">Classroom (5 Classrooms)</span>
              <select
                value={roomId}
                onChange={e => setRoomId(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
              >
                {db.rooms.map(r => (
                  <option key={r.roomId} value={r.roomId}>
                    {r.roomName} — {r.purpose}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 block">Class Status</span>
              <select
                value={classStatus}
                onChange={e => setClassStatus(e.target.value as ClassSession['classStatus'])}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white font-semibold"
              >
                {['Planned', 'Completed', 'Cancelled', 'Rescheduled', 'Pending'].map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Actual Duration (min)
              </span>
              <input
                type="number"
                min={0}
                max={360}
                value={actualDuration}
                onChange={e => setActualDuration(Number(e.target.value || 0))}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
              />
            </label>
          </div>

          <label className="flex items-center gap-2 bg-sky-50 border border-sky-200 rounded-xl p-2.5 cursor-pointer text-sky-900 font-medium">
            <input
              type="checkbox"
              checked={applyToCourseDay}
              onChange={e => setApplyToCourseDay(e.target.checked)}
            />
            Apply Teacher & Status to ALL periods of {course?.courseName} on {session.scheduledDate} (enforces 4-period Teacher-Course block)
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 block">Session Remarks</span>
              <input
                value={remarks}
                onChange={e => setRemarks(e.target.value)}
                placeholder="Class topic / notes..."
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700 block">Audit Reason</span>
              <input
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="Reason for edit..."
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
              />
            </label>
          </div>

          {liveWarnings.length > 0 ? (
            <div className="space-y-1.5">
              {liveWarnings.map((w, i) => (
                <div
                  key={i}
                  className={`flex items-start gap-2 rounded-lg px-3 py-2 border ${
                    w.severity === 'Critical'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span><b>{w.severity}:</b> {w.msg}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg px-3 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Zero constraint conflicts detected for this change.
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            {hasCritical ? 'Warning: Critical conflicts exist above' : 'Ready to save & log audit entry'}
          </span>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              disabled={!isSignedIn}
              onClick={() => {
                onSave({
                  classId: session.classId,
                  scheduledDate,
                  periodId,
                  teacherId,
                  roomId,
                  bookId,
                  chapterId: effectiveChapterId,
                  topicId,
                  classStatus,
                  actualDuration,
                  remarks,
                  reason,
                  applyToCourseDay
                });
                onClose();
              }}
              className="px-4 py-2 rounded-lg bg-[#1B365D] hover:bg-[#0F2342] disabled:opacity-40 text-white text-xs font-bold"
            >
              Save & Sync to Cloud
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
