'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle, ArrowRight, BookOpen, Building2, Calendar, CalendarCheck, CheckCircle2,
  Clock, GraduationCap, Layers, Printer, RotateCcw, ShieldAlert, UserCheck, Users, X
} from 'lucide-react';
import { AcademicDB, ClassSession, Weekday } from '@/lib/types';
import { getMonthLabel, getWeekday, validateDatabase } from '@/lib/engine';

const MONTHS = ['Nov 2026', 'Dec 2026', 'Jan 2027', 'Feb 2027', 'Mar 2027', 'Apr 2027'];
const WEEKDAYS: Weekday[] = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const WEEKDAY_SHORT: Record<Weekday, string> = {
  Saturday: 'Sat',
  Sunday: 'Sun',
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri'
};

function getTargetDateForWeekday(currentDateStr: string, targetWeekday: Weekday, minDate: string, maxDate: string): string {
  const [y, m, d] = currentDateStr.split('-').map(Number);
  const currentDt = new Date(Date.UTC(y, m - 1, d));
  const currentWeekday = getWeekday(currentDateStr);
  if (currentWeekday === targetWeekday) return currentDateStr;

  const weekdayOrder: Record<Weekday, number> = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6
  };
  const diffDays = weekdayOrder[targetWeekday] - weekdayOrder[currentWeekday];
  let targetDt = new Date(currentDt.getTime() + diffDays * 86400000);
  let iso = targetDt.toISOString().slice(0, 10);
  if (iso < minDate) {
    targetDt = new Date(targetDt.getTime() + 7 * 86400000);
    iso = targetDt.toISOString().slice(0, 10);
  }
  if (iso > maxDate) {
    targetDt = new Date(targetDt.getTime() - 7 * 86400000);
    iso = targetDt.toISOString().slice(0, 10);
  }
  return iso;
}

import InfoCardButton from '@/components/InfoCardButton';

export interface CourseSpotlightSession {
  classId: string;
  courseId: string;
  courseName: string;
  periodId: string;
  periodLabel: string;
  timeDisplay: string;
  roomName: string;
  teacherName: string;
  subjectName: string;
  topicId: string;
  topicTitle: string;
  topicNo: string;
  chapterName: string;
  bookName: string;
  pageNumber: string;
  status: ClassSession['classStatus'];
}

export interface CourseSpotlightItem {
  courseId: string;
  courseName: string;
  teacherName: string;
  teacherId: string;
  subjectName: string;
  subjectId: string;
  roomName: string;
  count: number;
  completedCount: number;
  primaryTopic: string;
  allTopics: string[];
  sessions: CourseSpotlightSession[];
}

export default function DashboardTab({
  db,
  filteredSessions,
  validation,
  dailyDate,
  setDailyDate,
  fCourse,
  setFCourse,
  fSubject,
  setFSubject,
  fTeacher,
  setFTeacher,
  fMonth,
  setFMonth,
  fRoom,
  setFRoom,
  fStatus,
  setFStatus,
  onNavigate,
  onOpenHelp
}: {
  db: AcademicDB;
  filteredSessions: ClassSession[];
  validation: ReturnType<typeof validateDatabase>;
  dailyDate: string;
  setDailyDate?: (v: string) => void;
  fCourse: string;
  setFCourse: (v: string) => void;
  fSubject: string;
  setFSubject: (v: string) => void;
  fTeacher: string;
  setFTeacher: (v: string) => void;
  fMonth: string;
  setFMonth: (v: string) => void;
  fRoom: string;
  setFRoom: (v: string) => void;
  fStatus: string;
  setFStatus: (v: string) => void;
  onNavigate: (tab: 'daily' | 'weekly' | 'sessions' | 'distribution' | 'teachers' | 'content' | 'toc' | 'short' | 'setup' | 'conflicts') => void;
  onOpenHelp?: (key: string) => void;
}) {
  const [reportCourseId, setReportCourseId] = useState('C01');
  const [spotlightModalCourse, setSpotlightModalCourse] = useState<CourseSpotlightItem | null>(null);

  const handleWeekdaySelect = (targetWeekday: Weekday) => {
    const targetDate = getTargetDateForWeekday(
      dailyDate,
      targetWeekday,
      db.setup.startDate,
      db.setup.endDate
    );
    if (setDailyDate) {
      setDailyDate(targetDate);
    }
  };

  const courseMap = useMemo(() => new Map(db.courses.map(c => [c.courseId, c])), [db.courses]);
  const subjectMap = useMemo(() => new Map(db.subjects.map(s => [s.subjectId, s])), [db.subjects]);
  const teacherMap = useMemo(() => new Map(db.teachers.map(t => [t.teacherId, t])), [db.teachers]);
  const roomMap = useMemo(() => new Map(db.rooms.map(r => [r.roomId, r])), [db.rooms]);
  const bookMap = useMemo(() => new Map(db.books.map(b => [b.bookId, b])), [db.books]);
  const chapterMap = useMemo(() => new Map(db.chapters.map(c => [c.chapterId, c])), [db.chapters]);
  const topicMap = useMemo(() => new Map(db.topics.map(t => [t.topicId, t])), [db.topics]);
  const periodMap = useMemo(() => new Map((db.setup?.periods || []).map(p => [p.periodId, p])), [db.setup?.periods]);

  const metrics = useMemo(() => {
    const active = db.classSessions;
    const completed = active.filter(s => s.classStatus === 'Completed').length;
    const cancelled = active.filter(s => s.classStatus === 'Cancelled').length;
    const remaining = active.filter(s => ['Planned', 'Pending', 'Rescheduled'].includes(s.classStatus)).length;
    return {
      total: active.length,
      completed,
      cancelled,
      remaining,
      pct: active.length ? ((completed / active.length) * 100).toFixed(1) : '0.0'
    };
  }, [db.classSessions]);

  const todaySummary = useMemo(() => {
    const todayList = db.classSessions.filter(s => s.scheduledDate === dailyDate);
    const done = todayList.filter(s => s.classStatus === 'Completed').length;
    const periodRank: Record<string, number> = { P1: 1, P2: 2, P3: 3, P4: 4 };

    const byCourse: CourseSpotlightItem[] = db.courses
      .filter(c => c.courseType === 'Main')
      .map(c => {
        const rawList = todayList.filter(s => s.courseId === c.courseId);
        const sortedSessions = [...rawList].sort((a, b) => (periodRank[a.periodId] || 99) - (periodRank[b.periodId] || 99));
        const first = sortedSessions[0];
        const teacherName = first ? teacherMap.get(first.teacherId)?.teacherName || first.teacherId : '—';
        const teacherId = first?.teacherId || '';
        const subjectName = first ? subjectMap.get(first.subjectId)?.subjectName || first.subjectId : '—';
        const subjectId = first?.subjectId || '';
        const defaultRoom = roomMap.get(first?.roomId || c.defaultRoomId)?.roomName || c.defaultRoomId || 'Room 101';
        const completedCount = sortedSessions.filter(s => s.classStatus === 'Completed').length;

        const detailedSessions: CourseSpotlightSession[] = sortedSessions.map(s => {
          const pConfig = periodMap.get(s.periodId);
          const pLabel = pConfig?.labelBn || `${s.periodId} পিরিয়ড`;
          const timeStr = (s.startTime && s.endTime)
            ? `${s.startTime} - ${s.endTime}`
            : (pConfig ? `${pConfig.startDisplay} - ${pConfig.endDisplay} ${db.setup?.timeMode || 'PM'}` : s.periodId);
          const room = roomMap.get(s.roomId)?.roomName || s.roomId;
          const teacher = teacherMap.get(s.teacherId)?.teacherName || s.teacherId;
          const subject = subjectMap.get(s.subjectId)?.subjectName || s.subjectId;
          const chapter = chapterMap.get(s.chapterId)?.chapterName || '';
          const book = bookMap.get(s.bookId)?.bookName || '';
          const topObj = topicMap.get(s.topicId);

          let topicTitle = '';
          let topicNo = '';
          let pageNumber = '';

          if (topObj) {
            topicNo = topObj.topicNo || '';
            pageNumber = topObj.pageNumber || '';
            if (topObj.topicName && topObj.topicName !== 'শিরোনাম') {
              topicTitle = topObj.topicName;
            } else if (topObj.topicNo) {
              topicTitle = topObj.topicNo;
            } else {
              topicTitle = topObj.topicName || s.topicId;
            }
          } else if (s.topicId === 'PENDING') {
            topicTitle = 'টপিক নির্ধারণ বাকি (Pending)';
          } else if (s.topicId) {
            topicTitle = s.topicId;
          } else {
            topicTitle = 'টপিক বরাদ্দ নেই';
          }

          return {
            classId: s.classId,
            courseId: s.courseId,
            courseName: c.courseName,
            periodId: s.periodId,
            periodLabel: pLabel,
            timeDisplay: timeStr,
            roomName: room,
            teacherName: teacher,
            subjectName: subject,
            topicId: s.topicId,
            topicTitle,
            topicNo,
            chapterName: chapter,
            bookName: book,
            pageNumber,
            status: s.classStatus
          };
        });

        const uniqueTopics = Array.from(new Set(detailedSessions.map(ds => ds.topicTitle).filter(Boolean)));
        let primaryTopic = 'টপিক নির্ধারণ বাকি';
        if (uniqueTopics.length > 0) {
          primaryTopic = uniqueTopics[0];
        } else if (detailedSessions.length === 0) {
          primaryTopic = 'আজ কোনো ক্লাস নেই';
        }

        return {
          courseId: c.courseId,
          courseName: c.courseName,
          teacherName,
          teacherId,
          subjectName,
          subjectId,
          roomName: defaultRoom,
          count: sortedSessions.length,
          completedCount,
          primaryTopic,
          allTopics: uniqueTopics,
          sessions: detailedSessions
        };
      });

    return { total: todayList.length, done, byCourse };
  }, [db.classSessions, db.courses, db.setup, dailyDate, teacherMap, subjectMap, roomMap, bookMap, chapterMap, topicMap, periodMap]);

  const subjectReportRows = useMemo(() => {
    return db.subjects
      .filter(s => s.courseId === reportCourseId)
      .map(sub => {
        const list = filteredSessions.filter(x => x.subjectId === sub.subjectId && x.classStatus !== 'Cancelled');
        const done = list.filter(x => x.classStatus === 'Completed').length;
        return {
          ...sub,
          scheduled: list.length,
          completed: done,
          remaining: list.length - done
        };
      });
  }, [db.subjects, filteredSessions, reportCourseId]);

  const dailyFacultyReadiness = useMemo(() => {
    const activeWeekday = getWeekday(dailyDate);
    const todayTeacherIds = new Set(
      db.classSessions
        .filter(s => s.scheduledDate === dailyDate && s.classStatus !== 'Cancelled')
        .map(s => s.teacherId)
    );
    const availByTeacher = new Map(db.availability.map(a => [a.teacherId, a]));

    const freeStandby: { teacherId: string; teacherName: string; subjectGroup: string }[] = [];
    const busyToday: { teacherId: string; teacherName: string; subjectGroup: string }[] = [];
    const unverifiedToday: string[] = [];

    for (const t of db.teachers) {
      const av = availByTeacher.get(t.teacherId);
      const code = av?.[activeWeekday] || '-';
      if (code === 'Unverified') {
        unverifiedToday.push(t.teacherName);
      }
      if (code === 'OK') {
        if (todayTeacherIds.has(t.teacherId)) {
          busyToday.push({ teacherId: t.teacherId, teacherName: t.teacherName, subjectGroup: t.subjectGroup });
        } else {
          freeStandby.push({ teacherId: t.teacherId, teacherName: t.teacherName, subjectGroup: t.subjectGroup });
        }
      }
    }

    const weekdayCounts = WEEKDAYS.map(wd => ({
      weekday: wd,
      short: WEEKDAY_SHORT[wd],
      okCount: db.availability.filter(a => a[wd] === 'OK').length,
      isCurrent: wd === activeWeekday
    }));

    return { activeWeekday, freeStandby, busyToday, unverifiedToday, weekdayCounts };
  }, [dailyDate, db.availability, db.classSessions, db.teachers]);

  const operationalStatusSummary = useMemo(() => {
    const statusOrder = [
      { key: 'Planned', barColor: 'bg-[#1B365D]', badgeBg: 'bg-sky-50 text-sky-800 border-sky-200' },
      { key: 'Completed', barColor: 'bg-emerald-500', badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
      { key: 'Pending', barColor: 'bg-amber-500', badgeBg: 'bg-amber-50 text-amber-800 border-amber-200' },
      { key: 'Rescheduled', barColor: 'bg-indigo-500', badgeBg: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
      { key: 'Cancelled', barColor: 'bg-rose-500', badgeBg: 'bg-rose-50 text-rose-800 border-rose-200' }
    ];
    const totalFiltered = filteredSessions.length || 1;
    const statusRows = statusOrder.map(item => {
      const count = filteredSessions.filter(s => s.classStatus === item.key).length;
      return { ...item, count, pct: (count / totalFiltered) * 100 };
    });

    const unschedMap = new Map<string, number>();
    for (const u of db.unscheduledClasses || []) {
      const name = courseMap.get(u.courseId)?.courseName || u.courseId;
      unschedMap.set(name, (unschedMap.get(name) || 0) + 1);
    }
    const unschedByCourse = Array.from(unschedMap.entries());
    const pendingTocBooks = db.books.filter(b => b.totalTopics === 0).length;

    return { statusRows, unschedByCourse, pendingTocBooks };
  }, [filteredSessions, db.unscheduledClasses, db.books, courseMap]);

  const hasFilters = fCourse !== 'All' || fSubject !== 'All' || fTeacher !== 'All' || fMonth !== 'All' || fRoom !== 'All' || fStatus !== 'All';

  const resetFilters = () => {
    setFCourse('All');
    setFSubject('All');
    setFTeacher('All');
    setFMonth('All');
    setFRoom('All');
    setFStatus('All');
  };

  return (
    <div className="space-y-5">
      {/* 1. Hero Daily Operations Spotlight */}
      <div className="rounded-2xl bg-gradient-to-br from-[#1B365D] via-[#173258] to-[#0F2342] text-white p-5 shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-bold text-sky-200 bg-white/10 px-2.5 py-1 rounded-full">
              <CalendarCheck className="w-3.5 h-3.5" /> Daily Spotlight • {dailyDate}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold mt-2">
              আজকের কোর্স-ভিত্তিক শিক্ষক তালিকা ও দৈনিক সারসংক্ষেপ ({todaySummary.total} Classes • {todaySummary.done} Completed)
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              ১-শিক্ষক কোর্স-ডে ব্লক নিয়ম: প্রতিটি কোর্সে ওই দিনের সব পিরিয়ড ১ জন শিক্ষকের নিজ বিষয়ে বরাদ্দ • ৫টি ক্লাসরুম (Room 101–105)
            </p>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <button
              onClick={() => onNavigate('daily')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#1B365D] hover:bg-sky-50 text-xs font-bold shadow-xs"
            >
              <Printer className="w-4 h-4" /> Daily Schedule & A4 Print
            </button>
            <button
              onClick={() => onNavigate('content')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-400/20 border border-sky-200/30 text-white hover:bg-sky-400/30 text-xs font-bold"
            >
              <BookOpen className="w-4 h-4" /> Course Content Manager
            </button>
            {onOpenHelp && (
              <button
                type="button"
                onClick={() => onOpenHelp('dashboard_spotlight')}
                className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 transition flex items-center justify-center font-bold font-mono text-xs shadow-xs"
                title="ডেইলি স্পটলাইটের কাজ ও নিয়ম জানতে ক্লিক করুন"
              >
                ?
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-4">
          {todaySummary.byCourse.map(item => (
            <div
              key={item.courseName}
              onClick={() => setSpotlightModalCourse(item)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSpotlightModalCourse(item);
                }
              }}
              className="group cursor-pointer rounded-xl bg-white/10 hover:bg-white/18 active:scale-[0.98] transition-all duration-200 border border-white/15 hover:border-sky-300/60 p-3.5 flex flex-col justify-between hover:shadow-lg focus:outline-hidden focus:ring-2 focus:ring-sky-300 select-none"
              title={`${item.courseName} - ক্লিক করে আজকের ৪টি ক্লাসের শিডিউল ও টপিক দেখুন`}
            >
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-sky-200">
                  <span className="group-hover:text-white transition font-bold">{item.courseName}</span>
                  <span className="bg-white/15 group-hover:bg-sky-400/30 px-2 py-0.5 rounded text-[10px] text-white font-semibold transition">
                    {item.count} cls
                  </span>
                </div>
                <div className="font-extrabold text-sm text-white mt-1.5 truncate group-hover:text-sky-100 transition">
                  {item.teacherName}
                </div>
                <div className="text-[11px] text-slate-300 truncate font-medium">
                  {item.subjectName}
                </div>

                {/* টপিক শো করার সেকশন */}
                <div className="mt-2.5 pt-2 border-t border-white/15">
                  <div className="text-[10px] font-bold text-sky-300 flex items-center gap-1">
                    <BookOpen className="w-3 h-3 text-sky-300 shrink-0" />
                    <span>আজকের টপিক:</span>
                  </div>
                  <div className="text-xs text-white font-medium mt-0.5 line-clamp-2 leading-relaxed" title={item.primaryTopic}>
                    {item.primaryTopic}
                  </div>
                  {item.allTopics.length > 1 && (
                    <div className="text-[10px] text-sky-200/80 mt-0.5">
                      +{item.allTopics.length - 1}টি আরও টপিক
                    </div>
                  )}
                </div>
              </div>

              {/* শিডিউল দেখার বাটন / ইন্ডিকেটর */}
              <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-sky-200 group-hover:text-white font-medium transition">
                <span className="inline-flex items-center gap-1">
                  <span>{item.count > 0 ? `${item.count}টি ক্লাসের শিডিউল` : 'শিডিউল দেখুন'}</span>
                  <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="text-[10px] bg-white/15 px-1.5 py-0.5 rounded text-white/90 group-hover:bg-white/25">
                  ক্লিক করুন
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Interactive Filter Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-[#1B365D] text-sm">Interactive Global Filters (সব চার্ট ও রিপোর্ট ফিল্টার করুন)</h3>
            {hasFilters && (
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 px-2 py-0.5 rounded-lg border border-rose-200"
              >
                <RotateCcw className="w-3 h-3" /> Reset Filters
              </button>
            )}
            {onOpenHelp && <InfoCardButton infoKey="dashboard_filters" onClick={onOpenHelp} position="corner" />}
          </div>
          <span className="text-xs font-bold text-[#1B365D] bg-sky-50 border border-sky-200 px-3 py-1 rounded-full">
            Matched: {filteredSessions.length.toLocaleString()} / {db.classSessions.length.toLocaleString()} Sessions
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
          <select value={fCourse} onChange={e => setFCourse(e.target.value)} className="border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50 font-medium">
            <option value="All">Course: All (7)</option>
            {db.courses.map(c => <option key={c.courseId} value={c.courseName}>{c.courseName}</option>)}
          </select>
          <select value={fSubject} onChange={e => setFSubject(e.target.value)} className="border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50 font-medium">
            <option value="All">Subject: All</option>
            {[...new Set(db.subjects.map(s => s.subjectName))].map(sn => <option key={sn} value={sn}>{sn}</option>)}
          </select>
          <select value={fTeacher} onChange={e => setFTeacher(e.target.value)} className="border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50 font-medium">
            <option value="All">Teacher: All ({db.teachers.length})</option>
            {db.teachers.map(t => <option key={t.teacherId} value={t.teacherName}>{t.teacherName}</option>)}
          </select>
          <select value={fMonth} onChange={e => setFMonth(e.target.value)} className="border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50 font-medium">
            <option value="All">Month: All (6M)</option>
            {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={fRoom} onChange={e => setFRoom(e.target.value)} className="border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50 font-medium">
            <option value="All">Room: All (5)</option>
            {db.rooms.map(r => <option key={r.roomId} value={r.roomName}>{r.roomName}</option>)}
          </select>
          <select value={fStatus} onChange={e => setFStatus(e.target.value)} className="border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50 font-medium">
            <option value="All">Status: All</option>
            {['Planned', 'Completed', 'Cancelled', 'Rescheduled', 'Pending'].map(st => <option key={st} value={st}>{st}</option>)}
          </select>
        </div>
      </div>

      {/* 3. Clickable KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: 'Total Scheduled (6M)',
            val: metrics.total.toLocaleString(),
            sub: `${db.setup.totalCalendarDays} Days • 5 Main Courses`,
            icon: <GraduationCap className="w-5 h-5 text-sky-700" />,
            bg: 'bg-sky-50',
            target: 'sessions' as const
          },
          {
            label: 'Completed Classes',
            val: metrics.completed.toLocaleString(),
            sub: `${metrics.pct}% Progress Completed`,
            icon: <CheckCircle2 className="w-5 h-5 text-emerald-700" />,
            bg: 'bg-emerald-50',
            target: 'daily' as const
          },
          {
            label: 'Remaining Active',
            val: metrics.remaining.toLocaleString(),
            sub: `${metrics.cancelled} Cancelled Classes`,
            icon: <Layers className="w-5 h-5 text-indigo-700" />,
            bg: 'bg-indigo-50',
            target: 'distribution' as const
          },
          {
            label: 'Critical Conflicts',
            val: String(validation.criticalCount),
            sub: `${validation.warningCount} Source Warnings`,
            icon: <AlertTriangle className={`w-5 h-5 ${validation.criticalCount === 0 ? 'text-emerald-700' : 'text-rose-700'}`} />,
            bg: validation.criticalCount === 0 ? 'bg-emerald-50' : 'bg-rose-50',
            target: 'conflicts' as const
          },
          {
            label: 'Courses & Short Slots',
            val: `${db.courses.length}`,
            sub: '5 Main + Configurable Short',
            icon: <GraduationCap className="w-5 h-5 text-[#1B365D]" />,
            bg: 'bg-slate-100',
            target: 'setup' as const
          },
          {
            label: 'Unique Faculty',
            val: `${db.teachers.length}`,
            sub: '4 Periods/Day Course Block',
            icon: <Users className="w-5 h-5 text-[#1B365D]" />,
            bg: 'bg-slate-100',
            target: 'teachers' as const
          },
          {
            label: 'Classrooms',
            val: `${db.rooms.length}`,
            sub: 'Room 101 – Room 105',
            icon: <Building2 className="w-5 h-5 text-[#1B365D]" />,
            bg: 'bg-slate-100',
            target: 'short' as const
          },
          {
            label: 'Course Content & Books',
            val: `${db.books.length} / ${db.topics.length}`,
            sub: `${db.chapters.length} Chapters • Topics & Sub-Topics`,
            icon: <BookOpen className="w-5 h-5 text-sky-700" />,
            bg: 'bg-sky-50',
            target: 'content' as const
          }
        ].map((card, i) => (
          <button
            key={i}
            onClick={() => onNavigate(card.target)}
            className="text-left bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md hover:border-[#1B365D]/40 transition group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{card.label}</span>
              <span className={`p-2 rounded-xl ${card.bg} group-hover:scale-105 transition`}>{card.icon}</span>
            </div>
            <div className="text-2xl font-extrabold text-[#1B365D] mt-2">{card.val}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">{card.sub}</div>
          </button>
        ))}
      </div>

      {/* 4. Course Overview + Subject Progress Report */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <h3 className="font-bold text-[#1B365D] text-sm mb-3">Course-wise 6-Month Progress (কোর্সভিত্তিক সারসংক্ষেপ)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#1B365D] text-white">
                  <th className="p-2.5 text-left rounded-tl-lg">Course</th>
                  <th className="p-2.5 text-center">Daily</th>
                  <th className="p-2.5 text-center">Weekly</th>
                  <th className="p-2.5 text-center">6M Target</th>
                  <th className="p-2.5 text-center">Done</th>
                  <th className="p-2.5 text-center rounded-tr-lg">Progress</th>
                </tr>
              </thead>
              <tbody>
                {db.courses.filter(c => c.courseType === 'Main').map(c => {
                  const list = filteredSessions.filter(s => s.courseId === c.courseId && s.classStatus !== 'Cancelled');
                  const done = list.filter(s => s.classStatus === 'Completed').length;
                  const pct = list.length ? (done / list.length) * 100 : 0;
                  return (
                    <tr key={c.courseId} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-[#1B365D]">{c.courseName}</td>
                      <td className="p-2.5 text-center">{c.dailyTarget}</td>
                      <td className="p-2.5 text-center">{c.weeklyTarget}</td>
                      <td className="p-2.5 text-center font-semibold">{list.length}</td>
                      <td className="p-2.5 text-center text-emerald-700 font-bold">{done}</td>
                      <td className="p-2.5 text-center w-28">
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div className="bg-emerald-500 h-2 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[10px] font-semibold text-slate-600">{pct.toFixed(1)}%</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Subject-wise Progress Inspector */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-[#1B365D] text-sm">Subject-wise Class Report (বিষয়ভিত্তিক রিপোর্ট)</h3>
            <div className="flex items-center gap-2">
              <select
                value={reportCourseId}
                onChange={e => setReportCourseId(e.target.value)}
                className="border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold text-[#1B365D] bg-slate-50"
              >
                {db.courses.filter(c => c.courseType === 'Main').map(c => (
                  <option key={c.courseId} value={c.courseId}>{c.courseName}</option>
                ))}
              </select>
              {onOpenHelp && <InfoCardButton infoKey="dashboard_subject_progress" onClick={onOpenHelp} position="corner" />}
            </div>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {subjectReportRows.map(sub => {
              const pct = sub.scheduled ? (sub.completed / sub.scheduled) * 100 : 0;
              return (
                <div key={sub.subjectId} className="text-xs">
                  <div className="flex justify-between font-medium mb-1">
                    <span className="text-slate-800 font-semibold">
                      {sub.slotNo}. {sub.subjectName}
                      {sub.verificationStatus === 'Unverified' && (
                        <span className="ml-1.5 text-[10px] text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">Unverified</span>
                      )}
                    </span>
                    <span className="text-slate-600">{sub.completed} / {sub.scheduled} Done</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-sky-600 h-2 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. Monthly Trajectory, Daily Faculty Standby & Session Status Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-bold text-[#1B365D] text-sm">Monthly Class Schedule (মাসভিত্তিক ক্লাস)</h3>
            {onOpenHelp && <InfoCardButton infoKey="dashboard_monthly" onClick={onOpenHelp} position="corner" />}
          </div>
          <div className="space-y-2.5">
            {MONTHS.map(m => {
              const list = filteredSessions.filter(s => getMonthLabel(s.scheduledDate) === m && s.classStatus !== 'Cancelled');
              const done = list.filter(s => s.classStatus === 'Completed').length;
              const maxBar = 560;
              return (
                <div key={m} className="text-xs">
                  <div className="flex justify-between font-medium mb-1">
                    <span className="font-semibold text-slate-700">{m}</span>
                    <span>{list.length} ({done} Done)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden flex">
                    <div className="bg-emerald-500 h-2.5" style={{ width: `${(done / maxBar) * 100}%` }} />
                    <div className="bg-[#1B365D] h-2.5" style={{ width: `${((list.length - done) / maxBar) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Standby & Weekday Availability Coverage */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3 className="font-bold text-[#1B365D] text-sm flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-700" />
                Daily Standby &amp; Faculty Coverage ({dailyFacultyReadiness.activeWeekday})
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onNavigate('teachers')}
                  className="text-[11px] font-bold text-sky-700 hover:underline flex items-center gap-0.5 shrink-0"
                >
                  Matrix <ArrowRight className="w-3 h-3" />
                </button>
                {onOpenHelp && <InfoCardButton infoKey="dashboard_standby" onClick={onOpenHelp} position="corner" />}
              </div>
            </div>

            {/* Interactive Day Selection Buttons */}
            <div className="grid grid-cols-7 gap-1.5 mb-3">
              {dailyFacultyReadiness.weekdayCounts.map(w => (
                <button
                  type="button"
                  key={w.weekday}
                  onClick={() => handleWeekdaySelect(w.weekday)}
                  className={`rounded-xl py-2 px-1 text-center border transition-all duration-150 cursor-pointer select-none active:scale-95 ${
                    w.isCurrent
                      ? 'bg-[#1B365D] text-white border-[#1B365D] font-bold shadow-md ring-2 ring-indigo-500 scale-[1.03]'
                      : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-950 border-slate-200 hover:border-indigo-300 font-semibold hover:shadow-xs'
                  }`}
                  title={`Click to view ${w.weekday} standby faculty (${w.okCount} Verified OK)`}
                >
                  <div className="text-[11px] font-bold">{w.short}</div>
                  <div className={`text-xs font-extrabold mt-0.5 ${w.isCurrent ? 'text-sky-200 font-black' : 'text-[#1B365D]'}`}>
                    {w.okCount}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1.5">
              <span>ফ্রি / স্ট্যান্ডবাই শিক্ষক ({dailyDate})</span>
              <span className="text-emerald-700 font-bold">
                {dailyFacultyReadiness.freeStandby.length} Free • {dailyFacultyReadiness.busyToday.length} On Class
              </span>
            </div>

            {dailyFacultyReadiness.freeStandby.length === 0 ? (
              <div className="text-xs text-slate-500 bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                আজ সব প্রাপ্য (`OK`) শিক্ষক ক্লাসে নির্ধারিত আছেন।
              </div>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {dailyFacultyReadiness.freeStandby.map(t => (
                  <button
                    key={t.teacherId}
                    onClick={() => {
                      setFTeacher(t.teacherName);
                      onNavigate('sessions');
                    }}
                    className="w-full flex items-center justify-between gap-2 text-xs bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200/80 px-2.5 py-1.5 rounded-lg text-left transition"
                    title="Click to filter sessions for this standby teacher"
                  >
                    <span className="font-bold text-slate-800 truncate">{t.teacherName}</span>
                    <span className="text-[11px] font-semibold text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                      {t.subjectGroup} • Free
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {dailyFacultyReadiness.unverifiedToday.length > 0 && (
            <div className="text-[11px] bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-2.5 py-1.5 font-medium">
              <strong>Note:</strong> {dailyFacultyReadiness.unverifiedToday.join(', ')} ({dailyFacultyReadiness.activeWeekday} Unverified)
            </div>
          )}
        </div>

        {/* Session Status Breakdown & Unscheduled Bottleneck Alert */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-bold text-[#1B365D] text-sm flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                Session Status &amp; Unscheduled Alert
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onNavigate('conflicts')}
                  className="text-[11px] font-bold text-sky-700 hover:underline flex items-center gap-0.5 shrink-0"
                >
                  Queue <ArrowRight className="w-3 h-3" />
                </button>
                {onOpenHelp && <InfoCardButton infoKey="dashboard_status_alert" onClick={onOpenHelp} position="corner" />}
              </div>
            </div>

            <div className="space-y-2 mb-3">
              {operationalStatusSummary.statusRows.map(st => (
                <button
                  key={st.key}
                  onClick={() => {
                    setFStatus(fStatus === st.key ? 'All' : st.key);
                  }}
                  className={`w-full text-left text-xs rounded-lg p-1.5 transition ${
                    fStatus === st.key ? 'bg-sky-50 ring-1 ring-sky-300' : 'hover:bg-slate-50'
                  }`}
                  title="Click to toggle status filter"
                >
                  <div className="flex justify-between font-medium mb-1">
                    <span className="font-semibold text-slate-700">{st.key}</span>
                    <span className="font-bold text-[#1B365D]">{st.count.toLocaleString()} ({st.pct.toFixed(1)}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className={`${st.barColor} h-2 transition-all`} style={{ width: `${st.pct}%` }} />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-amber-50/90 border border-amber-200 p-2.5 text-xs space-y-1.5">
            <div className="flex items-center justify-between font-bold text-amber-900">
              <span>অমীমাংসিত I.A ক্লাস Queue</span>
              <span className="bg-amber-200/80 text-amber-950 px-2 py-0.5 rounded-full text-[11px]">
                {db.unscheduledClasses.length} Slots
              </span>
            </div>
            {operationalStatusSummary.unschedByCourse.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {operationalStatusSummary.unschedByCourse.map(([cName, cnt]) => (
                  <span key={cName} className="text-[10px] font-semibold bg-white border border-amber-200 text-amber-900 px-1.5 py-0.5 rounded">
                    {cName}: {cnt}
                  </span>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-600">
              <span>Pending Word TOC Books: <strong>{operationalStatusSummary.pendingTocBooks}</strong></span>
              <button
                onClick={() => onNavigate('content')}
                className="font-bold text-[#1B365D] hover:underline"
              >
                Manage Books →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Spotlight Course Day Schedule Modal */}
      {spotlightModalCourse && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={() => setSpotlightModalCourse(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#1B365D] via-[#1E3A8A] to-[#0F2342] text-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-white/20 text-white text-xs font-bold uppercase tracking-wider">
                      {spotlightModalCourse.courseName}
                    </span>
                    <span className="text-xs text-sky-200 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {dailyDate} ({getWeekday(dailyDate)})
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold border border-emerald-400/30">
                      {spotlightModalCourse.count}টি ক্লাস শিডিউল
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white mt-2">
                    {spotlightModalCourse.courseName} — আজকের ৪টি ক্লাসের শিডিউল ও টপিক
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-200 mt-1.5">
                    <span>শিক্ষক: <strong className="text-white">{spotlightModalCourse.teacherName}</strong></span>
                    <span>•</span>
                    <span>বিষয়: <strong className="text-white">{spotlightModalCourse.subjectName}</strong></span>
                    <span>•</span>
                    <span>রুম: <strong className="text-white">{spotlightModalCourse.roomName}</strong></span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSpotlightModalCourse(null)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition shrink-0"
                  title="বন্ধ করুন"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body: List of 4 sessions */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1 bg-slate-50/70">
              {spotlightModalCourse.sessions.length === 0 ? (
                <div className="text-center py-10 bg-white rounded-xl border border-dashed border-slate-300 p-6">
                  <p className="text-sm font-semibold text-slate-600">আজকের তারিখে এই কোর্সে কোনো ক্লাস শিডিউল নেই।</p>
                </div>
              ) : (
                spotlightModalCourse.sessions.map((sess, idx) => (
                  <div
                    key={sess.classId || idx}
                    className="bg-white rounded-xl border border-slate-200/90 p-3.5 sm:p-4 shadow-2xs hover:shadow-sm transition"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-[#1B365D] text-white text-xs font-black tracking-wide">
                          {sess.periodId}
                        </span>
                        <div>
                          <span className="text-xs font-bold text-slate-800">{sess.periodLabel}</span>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              {sess.timeDisplay}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-slate-400" />
                              {sess.roomName}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          sess.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          sess.status === 'Cancelled' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                          'bg-sky-50 text-sky-700 border-sky-200'
                        }`}>
                          {sess.status}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {sess.classId}
                        </span>
                      </div>
                    </div>

                    {/* Topic & Details */}
                    <div className="mt-3 bg-slate-50 rounded-lg p-2.5 border border-slate-100">
                      <div className="flex items-start gap-2">
                        <BookOpen className="w-4 h-4 text-[#1B365D] shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-500 text-[11px]">টপিক:</span>
                            <span className="text-[#1B365D] font-bold">{sess.topicTitle}</span>
                            {sess.topicNo && sess.topicNo !== sess.topicTitle && (
                              <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-mono">
                                {sess.topicNo}
                              </span>
                            )}
                          </div>
                          {(sess.chapterName || sess.bookName) && (
                            <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                              {sess.chapterName && <span>অধ্যায়: <span className="text-slate-700">{sess.chapterName}</span></span>}
                              {sess.bookName && <span>বই: <span className="text-slate-700">{sess.bookName}</span></span>}
                              {sess.pageNumber && <span>পৃষ্ঠা: <span className="text-slate-700">{sess.pageNumber}</span></span>}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Teacher & Subject footer of session */}
                    <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-400">শিক্ষক:</span>
                        <span className="font-semibold text-slate-800">{sess.teacherName}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-400">বিষয়:</span>
                        <span className="font-medium text-slate-700">{sess.subjectName}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-white border-t border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500 hidden sm:block">
                💡 <span className="font-medium">১-শিক্ষক কোর্স-ডে ব্লক নীতি অনুযায়ী এই কোর্সের আজকের সব ক্লাস একই শিক্ষক পরিচালনা করবেন।</span>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    setSpotlightModalCourse(null);
                    onNavigate('daily');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1B365D] hover:bg-[#152b4a] text-white text-xs font-bold transition shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" /> Daily Routine ট্যাবে বিস্তারিত দেখুন
                </button>
                <button
                  type="button"
                  onClick={() => setSpotlightModalCourse(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
