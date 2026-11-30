'use client';

import React, { useMemo, useState } from 'react';
import { CalendarOff, Clock, GraduationCap, Plus } from 'lucide-react';
import { AcademicDB, Course, Holiday, SetupConfig } from '@/lib/types';

export default function SetupCoursesTab({
  db,
  onSaveCourses,
  onSaveHolidays,
  onSaveSetup
}: {
  db: AcademicDB;
  onSaveCourses: (next: Course[]) => void;
  onSaveHolidays: (next: Holiday[]) => void;
  onSaveSetup: (next: SetupConfig) => void;
}) {
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseStart, setNewCourseStart] = useState(db.setup.startDate);
  const [newCourseEnd, setNewCourseEnd] = useState(db.setup.endDate);

  const [holDate, setHolDate] = useState('2026-12-16');
  const [holName, setHolName] = useState('');
  const [holScope, setHolScope] = useState('All Courses');

  const [calMonth, setCalMonth] = useState('Nov 2026');

  const filteredCalendar = useMemo(
    () => db.calendarDays.filter(d => d.month === calMonth),
    [db.calendarDays, calMonth]
  );

  const sessionCountByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of db.classSessions) {
      if (s.classStatus !== 'Cancelled') {
        map.set(s.scheduledDate, (map.get(s.scheduledDate) || 0) + 1);
      }
    }
    return map;
  }, [db.classSessions]);

  const handleToggleCourseStatus = (courseId: string) => {
    const next = db.courses.map(c =>
      c.courseId === courseId
        ? { ...c, status: c.status === 'Active' ? 'Inactive' : 'Active' }
        : c
    );
    onSaveCourses(next);
  };

  const handleCourseRename = (courseId: string, courseName: string) => {
    const trimmed = courseName.trim();
    if (!trimmed) return;
    const next = db.courses.map(c => (c.courseId === courseId ? { ...c, courseName: trimmed } : c));
    onSaveCourses(next);
  };

  const handleToggleCoursePeriod = (courseId: string, pid: string) => {
    const next = db.courses.map(c => {
      if (c.courseId !== courseId) return c;
      const exists = c.allowedPeriods.includes(pid);
      const allowedPeriods = exists
        ? c.allowedPeriods.filter(p => p !== pid)
        : [...c.allowedPeriods, pid].sort();
      return { ...c, allowedPeriods };
    });
    onSaveCourses(next);
  };

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseName.trim()) return;
    const nextNum = db.courses.filter(c => c.courseType === 'Short').length + 1;
    const newCourse: Course = {
      courseId: `S${String(nextNum).padStart(2, '0')}`,
      courseName: newCourseName.trim(),
      courseType: 'Short',
      startDate: newCourseStart,
      endDate: newCourseEnd,
      durationDays: Math.max(
        1,
        Math.round((new Date(newCourseEnd).getTime() - new Date(newCourseStart).getTime()) / 86400000) + 1
      ),
      allowedPeriods: ['P1', 'P2', 'P3', 'P4'],
      dailyTarget: 0,
      weeklyTarget: 0,
      sixMonthTarget: 0,
      defaultRoomId: 'R105',
      status: 'Active',
      remarks: 'Added via Web Setup Console'
    };
    onSaveCourses([...db.courses, newCourse]);
    setNewCourseName('');
  };

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!holName.trim() || !holDate) return;
    const next: Holiday[] = [
      ...db.holidays,
      {
        holidayId: `HOL-${String(db.holidays.length + 1).padStart(2, '0')}`,
        date: holDate,
        holidayName: holName.trim(),
        courseScope: holScope,
        status: 'Active',
        remarks: `Added via Web Console (${sessionCountByDate.get(holDate) || 0} classes on this day)`
      }
    ];
    onSaveHolidays(next);
    setHolName('');
  };

  const handleToggleTimeMode = () => {
    onSaveSetup({
      ...db.setup,
      timeMode: db.setup.timeMode === 'PM' ? 'AM' : 'PM'
    });
  };

  const handlePeriodTimeEdit = (periodId: string, field: 'startDisplay' | 'endDisplay', value: string) => {
    onSaveSetup({
      ...db.setup,
      periods: db.setup.periods.map(p => (p.periodId === periodId ? { ...p, [field]: value } : p))
    });
  };

  return (
    <div className="space-y-5">
      {/* 1. Course Database Configurator */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#1B365D]" />
            <div>
              <h2 className="font-bold text-[#1B365D] text-base">Course Database & Period Permissions (কোর্স কনফিগারেশন)</h2>
              <p className="text-xs text-slate-500">Edit course names, toggle Active/Inactive (historical records stay preserved), or add new Short Courses.</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleAddCourse} className="grid grid-cols-1 sm:grid-cols-5 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
          <input
            value={newCourseName}
            onChange={e => setNewCourseName(e.target.value)}
            placeholder="New Short Course Name..."
            className="border rounded px-2.5 py-1.5 bg-white sm:col-span-2"
          />
          <input type="date" value={newCourseStart} onChange={e => setNewCourseStart(e.target.value)} className="border rounded px-2 py-1.5 bg-white" />
          <input type="date" value={newCourseEnd} onChange={e => setNewCourseEnd(e.target.value)} className="border rounded px-2 py-1.5 bg-white" />
          <button type="submit" className="flex items-center justify-center gap-1 bg-[#1B365D] hover:bg-sky-900 text-white rounded px-3 py-1.5 font-semibold">
            <Plus className="w-3.5 h-3.5" /> Add Course
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#1B365D] text-white">
                <th className="p-2">ID</th>
                <th className="p-2 text-left">Course Name (Edit)</th>
                <th className="p-2">Type</th>
                <th className="p-2">Start – End</th>
                <th className="p-2">Allowed Periods</th>
                <th className="p-2">6M Target</th>
                <th className="p-2">Status (Toggle)</th>
              </tr>
            </thead>
            <tbody>
              {db.courses.map(c => (
                <tr key={c.courseId} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="p-2 text-center font-mono">{c.courseId}</td>
                  <td className="p-2">
                    <input
                      defaultValue={c.courseName}
                      onBlur={e => handleCourseRename(c.courseId, e.target.value)}
                      className="border rounded px-2 py-0.5 bg-amber-50/70 font-semibold text-[#1B365D] w-44"
                    />
                  </td>
                  <td className="p-2 text-center">{c.courseType}</td>
                  <td className="p-2 text-center font-mono text-[11px]">{c.startDate} → {c.endDate}</td>
                  <td className="p-2 text-center">
                    <div className="flex items-center justify-center gap-1">
                      {['P1', 'P2', 'P3', 'P4'].map(pid => {
                        const on = c.allowedPeriods.includes(pid);
                        return (
                          <button
                            key={pid}
                            onClick={() => handleToggleCoursePeriod(c.courseId, pid)}
                            className={`px-1.5 py-0.5 rounded text-[11px] font-bold border ${
                              on ? 'bg-sky-100 text-sky-900 border-sky-300' : 'bg-slate-100 text-slate-400 border-slate-200'
                            }`}
                          >
                            {pid}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="p-2 text-center font-bold">{c.sixMonthTarget}</td>
                  <td className="p-2 text-center">
                    <button
                      onClick={() => handleToggleCourseStatus(c.courseId)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        c.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-300'
                      }`}
                    >
                      {c.status}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Period Time Configuration + Holiday Manager */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#1B365D]" />
              <h3 className="font-bold text-[#1B365D] text-sm">Class Period Timing & AM/PM Setup</h3>
            </div>
            <button
              onClick={handleToggleTimeMode}
              className="px-3 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold border border-amber-300"
            >
              Mode: {db.setup.timeMode} (Switch)
            </button>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-700 text-white">
                <th className="p-2">Period</th>
                <th className="p-2 text-left">Label</th>
                <th className="p-2">Start ({db.setup.timeMode})</th>
                <th className="p-2">End ({db.setup.timeMode})</th>
                <th className="p-2">Minutes</th>
              </tr>
            </thead>
            <tbody>
              {db.setup.periods.map(p => (
                <tr key={p.periodId} className="border-b border-slate-100">
                  <td className="p-2 text-center font-bold">{p.periodId}</td>
                  <td className="p-2">{p.labelBn}</td>
                  <td className="p-2 text-center">
                    <input
                      defaultValue={p.startDisplay}
                      onBlur={e => handlePeriodTimeEdit(p.periodId, 'startDisplay', e.target.value)}
                      className="w-20 text-center border rounded py-0.5 bg-amber-50"
                    />
                  </td>
                  <td className="p-2 text-center">
                    <input
                      defaultValue={p.endDisplay}
                      onBlur={e => handlePeriodTimeEdit(p.periodId, 'endDisplay', e.target.value)}
                      className="w-20 text-center border rounded py-0.5 bg-amber-50"
                    />
                  </td>
                  <td className="p-2 text-center">{p.durationMin}m</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <CalendarOff className="w-5 h-5 text-rose-600" />
            <div>
              <h3 className="font-bold text-[#1B365D] text-sm">Special Holidays & Academic Closures</h3>
              <p className="text-[11px] text-slate-500">No weekly holiday is assumed (7-day calendar). Add special closures here.</p>
            </div>
          </div>

          <form onSubmit={handleAddHoliday} className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-200">
            <input type="date" min={db.setup.startDate} max={db.setup.endDate} value={holDate} onChange={e => setHolDate(e.target.value)} className="border rounded px-2 py-1 bg-white" />
            <input value={holName} onChange={e => setHolName(e.target.value)} placeholder="Holiday / Closure name..." className="border rounded px-2 py-1 bg-white sm:col-span-2" />
            <div className="flex gap-1">
              <select value={holScope} onChange={e => setHolScope(e.target.value)} className="border rounded px-1.5 py-1 bg-white flex-1">
                <option value="All Courses">All</option>
                {db.courses.map(c => <option key={c.courseId} value={c.courseName}>{c.courseName}</option>)}
              </select>
              <button type="submit" className="bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 rounded font-semibold">Add</button>
            </div>
          </form>

          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-700 text-white">
                <th className="p-2">ID</th>
                <th className="p-2">Date</th>
                <th className="p-2 text-left">Name</th>
                <th className="p-2">Scope</th>
                <th className="p-2">Impacted Classes</th>
              </tr>
            </thead>
            <tbody>
              {db.holidays.map(h => (
                <tr key={h.holidayId} className="border-b border-slate-100">
                  <td className="p-2 text-center font-mono">{h.holidayId}</td>
                  <td className="p-2 text-center">{h.date}</td>
                  <td className="p-2 font-medium">{h.holidayName}</td>
                  <td className="p-2 text-center">{h.courseScope}</td>
                  <td className="p-2 text-center font-semibold text-amber-700">
                    {h.date ? `${sessionCountByDate.get(h.date) || 0} classes` : '0'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. 181-Day Calendar Explorer */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-[#1B365D] text-sm">181-Day Master Academic Calendar (7 Days/Week)</h3>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {['Nov 2026', 'Dec 2026', 'Jan 2027', 'Feb 2027', 'Mar 2027', 'Apr 2027'].map(m => (
              <button
                key={m}
                onClick={() => setCalMonth(m)}
                className={`px-2.5 py-1 rounded-lg font-semibold border ${
                  calMonth === m ? 'bg-[#1B365D] text-white border-[#1B365D]' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 text-xs">
          {filteredCalendar.map(day => {
            const isHol = db.holidays.some(h => h.date === day.date && h.status === 'Active');
            const cnt = sessionCountByDate.get(day.date) || 0;
            return (
              <div
                key={day.dayIndex}
                className={`p-2 rounded-lg border ${
                  isHol ? 'bg-rose-50 border-rose-300' : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div className="flex justify-between items-center text-[10px] text-slate-500">
                  <span>Day {day.dayIndex}</span>
                  <span>{day.weekday.slice(0, 3)}</span>
                </div>
                <div className="font-bold text-[#1B365D] mt-0.5">{day.date}</div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">{cnt} Classes</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
