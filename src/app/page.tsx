'use client';

import React, { useEffect, useState } from 'react';
import AcademicApp from '@/components/AcademicApp';
import AdminLoginGate from '@/components/AdminLoginGate';
import { AcademicDB } from '@/lib/types';
import { auth } from '@/lib/firebase';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';

export default function HomePage() {
  const [db, setDb] = useState<AcademicDB | null>(null);
  const [error, setError] = useState<string>('');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  const checkAuth = async () => {
    if (typeof window === 'undefined') return;
    const session = localStorage.getItem('biddabari_auth_session');
    if (session === 'true') {
      try {
        if (!auth.currentUser) {
          await signInWithEmailAndPassword(auth, 'biddabari@biddabari.com', '@#22#@');
        }
      } catch {
        // Continue with local admin session even if offline
      }
      setIsAuthenticated(true);
    } else {
      setIsAuthenticated(false);
    }
  };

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
    checkAuth();
    loadFresh();
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore
    }
    localStorage.removeItem('biddabari_auth_session');
    setIsAuthenticated(false);
  };

  // 1. Loading check
  if (isAuthenticated === null || !db) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-[#0B132B] to-[#1C2541]">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto shadow-lg shadow-indigo-500/20" />
          <p className="text-sm font-bold text-slate-300">
            {isAuthenticated === null ? 'Verifying Admin Security Clearance...' : 'Loading Academic Management Console...'}
          </p>
        </div>
      </div>
    );
  }

  // 2. Strict Admin Login Gate (No Guest, No Read-Only)
  if (!isAuthenticated) {
    return <AdminLoginGate onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  // 3. Error screen
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] p-6">
        <div className="bg-white border border-rose-200 rounded-2xl p-6 max-w-md text-center shadow-lg">
          <h1 className="font-bold text-rose-700 text-lg">Database Load Error</h1>
          <p className="text-sm text-slate-600 mt-2">{error}</p>
          <button
            onClick={loadFresh}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  // 4. Authenticated Sole Admin Application
  return (
    <AcademicApp
      initialDb={db}
      onReset={() => {
        setDb(null);
        loadFresh();
      }}
      onSignOut={handleSignOut}
    />
  );
}
