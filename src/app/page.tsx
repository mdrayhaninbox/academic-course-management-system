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
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isVerifying, setIsVerifying] = useState<boolean>(true);

  // 1. Initial authentication check (strictly requires biddabari / @#22#@ session)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Purge any lingering legacy persistent tokens
    localStorage.removeItem('biddabari_auth_session');

    // Check active session in sessionStorage
    const session = sessionStorage.getItem('biddabari_auth_session');
    if (session === 'true') {
      setIsAuthenticated(true);
      // Restore Firebase session in background if needed
      if (!auth.currentUser) {
        signInWithEmailAndPassword(auth, 'biddabari@biddabari.com', '@#22#@').catch(() => {});
      }
    } else {
      setIsAuthenticated(false);
    }
    setIsVerifying(false);
  }, []);

  // 2. Load database ONLY AFTER successful admin authentication
  useEffect(() => {
    if (!isAuthenticated) return;

    let isMounted = true;
    const loadData = async () => {
      try {
        const res = await fetch('/academic_db.json', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as AcademicDB;
        if (isMounted) setDb(json);
      } catch (err) {
        const saved = typeof window !== 'undefined' ? localStorage.getItem('ams_db_override_v2') : null;
        if (saved && isMounted) {
          setDb(JSON.parse(saved));
          return;
        }
        if (isMounted) setError(err instanceof Error ? err.message : 'Failed to load academic database');
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore
    }
    sessionStorage.removeItem('biddabari_auth_session');
    localStorage.removeItem('biddabari_auth_session');
    setIsAuthenticated(false);
    setDb(null);
  };

  const handleLoginSuccess = () => {
    sessionStorage.setItem('biddabari_auth_session', 'true');
    setIsAuthenticated(true);
  };

  // 1. Transient check state
  if (isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-[#0B132B] to-[#1C2541]">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // 2. Strict Admin Login Gate: If not authenticated, NEVER show app contents!
  if (!isAuthenticated) {
    return <AdminLoginGate onLoginSuccess={handleLoginSuccess} />;
  }

  // 3. Database loading screen (only visible after successful login)
  if (!db && !error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-[#0B132B] to-[#1C2541]">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto shadow-lg shadow-emerald-500/20" />
          <p className="text-sm font-bold text-slate-200">
            Welcome Admin! Initializing Academic Database...
          </p>
        </div>
      </div>
    );
  }

  // 4. Database load error screen
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] p-6">
        <div className="bg-white border border-rose-200 rounded-2xl p-6 max-w-md text-center shadow-lg">
          <h1 className="font-bold text-rose-700 text-lg">Database Load Error</h1>
          <p className="text-sm text-slate-600 mt-2">{error}</p>
          <button
            onClick={() => {
              setError('');
              setDb(null);
              fetch('/academic_db.json', { cache: 'no-store' })
                .then(r => r.json())
                .then(setDb)
                .catch(e => setError(e.message));
            }}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  // 5. Authorized Sole Admin Console
  return (
    <AcademicApp
      initialDb={db!}
      onReset={() => {
        setDb(null);
        fetch('/academic_db.json', { cache: 'no-store' })
          .then(r => r.json())
          .then(setDb)
          .catch(e => setError(e.message));
      }}
      onSignOut={handleSignOut}
    />
  );
}
