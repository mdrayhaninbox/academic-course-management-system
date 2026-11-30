'use client';

import React, { useState } from 'react';
import { FileSpreadsheet, Upload, X, CheckCircle2, AlertTriangle, Lock } from 'lucide-react';
import { AcademicDB } from '@/lib/types';
import { ExcelImportPreview, parseExcelWorkbookImport } from '@/lib/excelSync';

export default function ExcelImportModal({
  db,
  isSignedIn,
  onClose,
  onApply
}: {
  db: AcademicDB;
  isSignedIn: boolean;
  onClose: () => void;
  onApply: (preview: ExcelImportPreview) => Promise<void>;
}) {
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<ExcelImportPreview | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setLoading(true);
    try {
      const parsed = await parseExcelWorkbookImport(file, db);
      setPreview(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to read Excel file (.xlsx)');
    } finally {
      setLoading(false);
    }
  };

  const hasChanges =
    preview &&
    (preview.changedSessions.length > 0 ||
      preview.changedTopics.length > 0 ||
      preview.updatedAvailability ||
      preview.updatedDistribution ||
      preview.updatedShortCourses ||
      preview.updatedCourses ||
      preview.updatedHolidays);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="bg-[#1B365D] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-emerald-300" />
            <div>
              <h3 className="font-bold text-sm sm:text-base">Import Excel Workbook (.xlsx)</h3>
              <p className="text-[11px] text-sky-200">
                Complete_Academic_Management_System.xlsx বা এক্সপোর্ট করা Excel ফাইল আপলোড করুন
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/15">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {!isSignedIn && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center gap-2 text-amber-900">
              <Lock className="w-4 h-4 shrink-0 text-amber-600" />
              <span>
                You can preview Excel diffs now. Please <b>Sign in with Firebase Auth</b> (sidebar) to save imported edits to the live Cloud Firestore database.
              </span>
            </div>
          )}

          <label className="block border-2 border-dashed border-slate-300 hover:border-[#1B365D] rounded-xl p-6 text-center cursor-pointer transition bg-slate-50/70">
            <Upload className="w-7 h-7 text-[#1B365D] mx-auto mb-2" />
            <div className="font-bold text-slate-800 text-sm">
              {loading ? 'Analyzing Excel worksheets...' : 'Click to select an .xlsx file'}
            </div>
            <div className="text-slate-500 mt-1">
              Supports: <code>19. Class Sessions</code>, <code>10. Table of Contents</code> (Topics & Sub-Topics), <code>08. Teacher Availability</code>, <code>12. Class Distribution</code>, <code>18. Short Course Management</code>, <code>04. Course Database</code>, <code>29. Holiday Database</code>
            </div>
            <input
              type="file"
              accept=".xlsx"
              onChange={e => handleFile(e.target.files?.[0])}
              className="hidden"
            />
          </label>

          {error && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-rose-700 font-medium">
              {error}
            </div>
          )}

          {preview && (
            <div className="space-y-3 border border-slate-200 rounded-xl p-4 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-[#1B365D] text-sm">{preview.fileName}</div>
                <span className="text-[11px] bg-slate-100 px-2 py-0.5 rounded font-medium">
                  {preview.sheetsFound.length} sheets scanned
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  ['Sessions Updated / Added', `${preview.summary.sessionsChanged} / ${preview.summary.sessionsAdded}`],
                  ['Topics & Sub-Topics Changed', preview.summary.topicsChanged],
                  ['Teacher Availability Rows', preview.summary.availabilityChanged],
                  ['Distribution Rows', preview.summary.distributionChanged],
                  ['Courses Updated', preview.summary.coursesChanged],
                  ['Short Courses / Holidays', `${preview.summary.shortCoursesCount ?? 0} / ${preview.summary.holidaysCount ?? 0}`]
                ].map(([label, val]) => (
                  <div key={String(label)} className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <div className="text-[11px] text-slate-500">{label}</div>
                    <div className="font-bold text-base text-[#1B365D]">{val}</div>
                  </div>
                ))}
              </div>

              {preview.warnings.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 space-y-1 text-amber-800">
                  {preview.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            disabled={!hasChanges || applying || !isSignedIn}
            onClick={async () => {
              if (!preview) return;
              setApplying(true);
              try {
                await onApply(preview);
                onClose();
              } catch (e) {
                setError(e instanceof Error ? e.message : 'Failed to apply Excel import');
              } finally {
                setApplying(false);
              }
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold"
          >
            <CheckCircle2 className="w-4 h-4" />
            {applying ? 'Syncing to Web & Firebase...' : 'Apply & Sync to Cloud'}
          </button>
        </div>
      </div>
    </div>
  );
}
