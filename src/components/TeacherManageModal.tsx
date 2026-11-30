'use client';

import React, { useState } from 'react';
import { CheckCircle2, UserCheck, UserPlus, X } from 'lucide-react';
import { Teacher } from '@/lib/types';

export default function TeacherManageModal({
  isOpen,
  teacher,
  existingIds,
  onClose,
  onSave
}: {
  isOpen: boolean;
  teacher?: Teacher | null; // if provided, edit mode; else create mode
  existingIds: string[];
  onClose: () => void;
  onSave: (teacher: Teacher, isNew: boolean) => void;
}) {
  const isNew = !teacher;

  const defaultId = () => {
    let max = 0;
    for (const id of existingIds) {
      const m = id.match(/\d+$/);
      if (m) {
        const n = Number(m[0]);
        if (n > max) max = n;
      }
    }
    return `T${String(max + 1).padStart(2, '0')}`;
  };

  const [teacherId, setTeacherId] = useState(teacher?.teacherId || defaultId());
  const [teacherName, setTeacherName] = useState(teacher?.teacherName || '');
  const [subjectGroup, setSubjectGroup] = useState(teacher?.subjectGroup || 'Bangla');
  const [teachingSubjects, setTeachingSubjects] = useState(teacher?.teachingSubjects || 'Bangla');
  const [assignedCourses, setAssignedCourses] = useState(teacher?.assignedCourses || 'BCS, Bank Job, Primary, NTRCA, 11-20th');
  const [dailyLimit, setDailyLimit] = useState<number>(teacher?.dailyLimit ?? 4);
  const [weeklyLimit, setWeeklyLimit] = useState<number>(teacher?.weeklyLimit ?? 20);
  const [status, setStatus] = useState(teacher?.status || 'Active');
  const [remarks, setRemarks] = useState(teacher?.remarks || 'Faculty Member');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherName.trim()) return;

    const savedTeacher: Teacher = {
      teacherId: teacherId.trim(),
      teacherName: teacherName.trim(),
      subjectGroup: subjectGroup.trim(),
      teachingSubjects: teachingSubjects.trim(),
      assignedCourses: assignedCourses.trim(),
      dailyLimit: Number(dailyLimit) || 4,
      weeklyLimit: Number(weeklyLimit) || 20,
      status,
      verificationStatus: teacher?.verificationStatus || 'Verified',
      remarks: remarks.trim()
    };

    onSave(savedTeacher, isNew);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 rounded-xl border border-indigo-400/30">
              {isNew ? <UserPlus className="w-5 h-5 text-indigo-300" /> : <UserCheck className="w-5 h-5 text-indigo-300" />}
            </div>
            <div>
              <h3 className="font-bold text-base">{isNew ? 'Add New Faculty Member' : `Edit Teacher (${teacherId})`}</h3>
              <p className="text-xs text-slate-300">Manage teacher profile, limits, and subject allocation</p>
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Teacher ID</label>
              <input
                type="text"
                required
                disabled={!isNew}
                value={teacherId}
                onChange={e => setTeacherId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Teacher Name</label>
            <input
              type="text"
              required
              value={teacherName}
              onChange={e => setTeacherName(e.target.value)}
              placeholder="e.g. ড. মোঃ রফিকুল ইসলাম"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject Group</label>
              <input
                type="text"
                required
                value={subjectGroup}
                onChange={e => setSubjectGroup(e.target.value)}
                placeholder="e.g. English, Math, Bangla"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Teaching Subjects</label>
              <input
                type="text"
                required
                value={teachingSubjects}
                onChange={e => setTeachingSubjects(e.target.value)}
                placeholder="e.g. Grammar, Vocabulary"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Daily Class Limit</label>
              <input
                type="number"
                min={1}
                max={8}
                value={dailyLimit}
                onChange={e => setDailyLimit(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Weekly Class Limit</label>
              <input
                type="number"
                min={1}
                max={40}
                value={weeklyLimit}
                onChange={e => setWeeklyLimit(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Remarks / Note</label>
            <input
              type="text"
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              placeholder="e.g. Senior Faculty Member"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium"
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
              <CheckCircle2 className="w-4 h-4" /> {isNew ? 'Create Teacher' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
