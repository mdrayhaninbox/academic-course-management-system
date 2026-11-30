'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarPlus, CheckCircle2, Clock, X } from 'lucide-react';
import { AcademicDB, ClassSession, Weekday } from '@/lib/types';

function getWeekdayName(dateStr: string): Weekday {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const names: Weekday[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return names[dt.getUTCDay()];
}

export default function CreateSessionModal({
  isOpen,
  db,
  initialDate,
  onClose,
  onCreate
}: {
  isOpen: boolean;
  db: AcademicDB;
  initialDate?: string;
  onClose: () => void;
  onCreate: (newSession: ClassSession) => void;
}) {
  const [courseId, setCourseId] = useState<string>(db.courses[0]?.courseId || 'C01');
  const courseSubjects = useMemo(() => db.subjects.filter(s => s.courseId === courseId), [db.subjects, courseId]);
  const [subjectId, setSubjectId] = useState<string>(courseSubjects[0]?.subjectId || '');

  const [scheduledDate, setScheduledDate] = useState<string>(initialDate || db.setup.startDate);
  const [periodId, setPeriodId] = useState<string>('P1');
  const [teacherId, setTeacherId] = useState<string>(db.teachers[0]?.teacherId || '');
  const [roomId, setRoomId] = useState<string>(db.rooms[0]?.roomId || 'R101');

  const courseBooks = useMemo(() => db.books.filter(b => b.courseId === courseId), [db.books, courseId]);
  const [bookId, setBookId] = useState<string>(courseBooks[0]?.bookId || '');
  const bookChapters = useMemo(() => db.chapters.filter(c => c.bookId === bookId), [db.chapters, bookId]);
  const [chapterId, setChapterId] = useState<string>(bookChapters[0]?.chapterId || '');
  const chapterTopics = useMemo(() => db.topics.filter(t => t.chapterId === chapterId), [db.topics, chapterId]);
  const [topicId, setTopicId] = useState<string>(chapterTopics[0]?.topicId || '');

  const [remarks, setRemarks] = useState('');

  // Live conflict pre-check
  const liveWarnings = useMemo(() => {
    const warns: { severity: 'Critical' | 'Warning'; msg: string }[] = [];
    if (!scheduledDate) return warns;

    const weekday = getWeekdayName(scheduledDate);

    // 1. Teacher double-booking
    const tBooked = db.classSessions.find(
      s => s.classStatus !== 'Cancelled' && s.scheduledDate === scheduledDate && s.periodId === periodId && s.teacherId === teacherId
    );
    if (tBooked) {
      warns.push({
        severity: 'Critical',
        msg: `Teacher ${teacherId} is already booked in class ${tBooked.classId} (${tBooked.courseId}) during this slot.`
      });
    }

    // 2. Room collision
    const rBooked = db.classSessions.find(
      s => s.classStatus !== 'Cancelled' && s.scheduledDate === scheduledDate && s.periodId === periodId && s.roomId === roomId
    );
    if (rBooked) {
      warns.push({
        severity: 'Critical',
        msg: `Room ${roomId} is already assigned to class ${rBooked.classId} (${rBooked.courseId}) during this slot.`
      });
    }

    // 3. Teacher availability for this weekday
    const avail = db.availability.find(a => a.teacherId === teacherId);
    if (avail && avail[weekday] === '-') {
      warns.push({
        severity: 'Critical',
        msg: `Teacher is marked unavailable (-) on ${weekday}.`
      });
    }

    // 4. Course period restriction
    const cObj = db.courses.find(c => c.courseId === courseId);
    if (cObj && !cObj.allowedPeriods.includes(periodId)) {
      warns.push({
        severity: 'Critical',
        msg: `${cObj.courseName} is restricted to periods [${cObj.allowedPeriods.join(', ')}].`
      });
    }

    return warns;
  }, [db.classSessions, db.availability, db.courses, scheduledDate, periodId, teacherId, roomId, courseId]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Generate new Class ID
    const maxNum = db.classSessions.reduce((max, s) => {
      const m = s.classId.match(/\d+$/);
      return m ? Math.max(max, Number(m[0])) : max;
    }, 0);
    const newClassId = `CLS-${String(maxNum + 1).padStart(4, '0')}`;

    const periodObj = db.setup.periods.find(p => p.periodId === periodId);
    const today = new Date().toISOString().slice(0, 10);

    const newSession: ClassSession = {
      classId: newClassId,
      courseId,
      subjectId: subjectId || courseSubjects[0]?.subjectId || 'SUB-01',
      teacherId,
      bookId: bookId || courseBooks[0]?.bookId || 'BK-01',
      chapterId: chapterId || bookChapters[0]?.chapterId || 'CH-01',
      topicId: topicId || chapterTopics[0]?.topicId || 'TP-01',
      originalDate: scheduledDate,
      scheduledDate,
      periodId,
      startTime: periodObj?.startDisplay || '09:00',
      endTime: periodObj?.endDisplay || '11:00',
      duration: periodObj?.durationMin || 120,
      roomId,
      classType: 'Regular',
      sessionNumber: maxNum + 1,
      originalRoutineId: 'NEW_SCHEDULE',
      modificationReference: 'Manual Schedule',
      classStatus: 'Planned',
      completionDate: '',
      actualDuration: periodObj?.durationMin || 120,
      remarks: remarks.trim(),
      createdDate: today,
      lastModifiedDate: today
    };

    onCreate(newSession);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 rounded-xl border border-indigo-400/30">
              <CalendarPlus className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h3 className="font-bold text-base">Schedule New Class Session</h3>
              <p className="text-xs text-slate-300">Add operational class with real-time conflict checking</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {liveWarnings.length > 0 && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 space-y-1 text-xs text-rose-900">
              <div className="font-bold flex items-center gap-1.5 text-rose-700">
                <AlertTriangle className="w-4 h-4 shrink-0" /> Conflict Warnings Detected:
              </div>
              <ul className="list-disc pl-5 space-y-0.5">
                {liveWarnings.map((w, idx) => (
                  <li key={idx} className={w.severity === 'Critical' ? 'font-semibold text-rose-700' : 'text-amber-700'}>
                    {w.msg}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course</label>
              <select
                value={courseId}
                onChange={e => {
                  setCourseId(e.target.value);
                  const newSubs = db.subjects.filter(s => s.courseId === e.target.value);
                  setSubjectId(newSubs[0]?.subjectId || '');
                  const newBks = db.books.filter(b => b.courseId === e.target.value);
                  setBookId(newBks[0]?.bookId || '');
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {db.courses.map(c => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.courseName} ({c.courseId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
              <select
                value={subjectId}
                onChange={e => setSubjectId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {courseSubjects.map(s => (
                  <option key={s.subjectId} value={s.subjectId}>
                    {s.subjectName} ({s.subjectId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Scheduled Date</label>
              <input
                type="date"
                required
                min={db.setup.startDate}
                max={db.setup.endDate}
                value={scheduledDate}
                onChange={e => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Period / Time Slot</label>
              <select
                value={periodId}
                onChange={e => setPeriodId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {db.setup.periods.map(p => (
                  <option key={p.periodId} value={p.periodId}>
                    {p.periodId}: {p.startDisplay}–{p.endDisplay} ({p.durationMin}m)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Teacher</label>
              <select
                value={teacherId}
                onChange={e => setTeacherId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {db.teachers.map(t => (
                  <option key={t.teacherId} value={t.teacherId}>
                    {t.teacherName} ({t.teacherId})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Classroom / Room</label>
              <select
                value={roomId}
                onChange={e => setRoomId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {db.rooms.map(r => (
                  <option key={r.roomId} value={r.roomId}>
                    {r.roomName} (Cap: {r.capacity})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Book Module</label>
              <select
                value={bookId}
                onChange={e => {
                  setBookId(e.target.value);
                  const newChs = db.chapters.filter(c => c.bookId === e.target.value);
                  setChapterId(newChs[0]?.chapterId || '');
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {courseBooks.map(b => (
                  <option key={b.bookId} value={b.bookId}>
                    {b.bookName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Chapter</label>
              <select
                value={chapterId}
                onChange={e => {
                  setChapterId(e.target.value);
                  const newTps = db.topics.filter(t => t.chapterId === e.target.value);
                  setTopicId(newTps[0]?.topicId || '');
                }}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {bookChapters.map(c => (
                  <option key={c.chapterId} value={c.chapterId}>
                    {c.chapterNo}. {c.chapterName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Specific Topic (Optional)</label>
            <select
              value={topicId}
              onChange={e => setTopicId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">-- General Class Session (No specific topic) --</option>
              {chapterTopics.map(t => (
                <option key={t.topicId} value={t.topicId}>
                  {t.topicName} (Pg: {t.pageNumber || '—'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks / Operational Note</label>
            <input
              type="text"
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              placeholder="e.g. Extra revision class or special session"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition hover:shadow-sm flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> Save & Schedule Class
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
