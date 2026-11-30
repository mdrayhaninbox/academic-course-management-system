'use client';

import React, { useEffect, useState } from 'react';
import AcademicApp from '@/components/AcademicApp';
import { AcademicDB } from '@/lib/types';

export default function HomePage() {
  const [db, setDb] = useState<AcademicDB | null>(null);
  const [error, setError] = useState<string>('');

  const loadFresh = async () => {
    try {
      const res = await fetch('/academic_db.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as AcademicDB;
      setDb(json);
    } catch (err) {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('ams_db_override_v2') : null;
      if (saved) {
        setDb(JSON.parse(saved));
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load academic database');
    }
  };

  useEffect(() => {
    loadFresh();
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] p-6">
        <div className="bg-white border border-rose-200 rounded-xl p-6 max-w-md text-center shadow-sm">
          <h1 className="font-bold text-rose-700 text-lg">Database Load Error</h1>
          <p className="text-sm text-slate-600 mt-2">{error}</p>
        </div>
      </div>
    );
  }

  if (!db) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9]">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 border-4 border-[#1B365D] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-[#1B365D]">Loading 6-Month Academic Database (3,258 Sessions & 893 TOC Topics)...</p>
        </div>
      </div>
    );
  }

  return <AcademicApp initialDb={db} onReset={() => { setDb(null); loadFresh(); }} />;
}
