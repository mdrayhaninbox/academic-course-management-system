'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle, ArrowRight, BookOpen, Building2, CalendarCheck, CheckCircle2,
  GraduationCap, Layers, Printer, RotateCcw, ShieldAlert, UserCheck, Users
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
    const byCourse = db.courses
      .filter(c => c.courseType === 'Main')
      .map(c => {
        const list = todayList.filter(s => s.courseId === c.courseId);
        const first = list[0];
        return {
          courseName: c.courseName,
          teacherName: first ? teacherMap.get(first.teacherId)?.teacherName || first.teacherId : '—',
          subjectName: first ? subjectMap.get(first.subjectId)?.subjectName || first.subjectId : '—',
          count: list.length
        };
      });
    return { total: todayList.length, done, byCourse };
  }, [db.classSessions, db.courses, dailyDate, teacherMap, subjectMap]);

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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 mt-4">
          {todaySummary.byCourse.map(item => (
            <div key={item.courseName} className="rounded-xl bg-white/10 backdrop-blur border border-white/15 p-3">
              <div className="flex items-center justify-between text-xs font-bold text-sky-200">
                <span>{item.courseName}</span>
                <span className="bg-white/15 px-1.5 py-0.5 rounded text-[10px]">{item.count} cls</span>
              </div>
              <div className="font-bold text-sm text-white mt-1 truncate">{item.teacherName}</div>
              <div className="text-[11px] text-slate-300 truncate">{item.subjectName}</div>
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
    </div>
  );
}
