'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn, Shield, Sparkles, UserCheck } from 'lucide-react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';

interface AdminLoginGateProps {
  onLoginSuccess: () => void;
}

export default function AdminLoginGate({ onLoginSuccess }: AdminLoginGateProps) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    const cleanUser = userId.trim().toLowerCase();
    const cleanPass = password.trim();

    // Strict credential verification
    if (cleanUser !== 'biddabari' || cleanPass !== '@#22#@') {
      setLoading(false);
      setErrorMsg('ইউজার আইডি অথবা পাসওয়ার্ড সঠিক নয়! দয়া করে সঠিক ক্রেডেনশিয়াল দিন।');
      return;
    }

    try {
      // Background sign-in to Firebase for Firestore sync permissions
      await signInWithEmailAndPassword(auth, 'biddabari@biddabari.com', '@#22#@');
      sessionStorage.setItem('biddabari_auth_session', 'true');
      localStorage.removeItem('biddabari_auth_session');
      onLoginSuccess();
    } catch (err) {
      // Even if Firebase network fails, allow local admin session with sessionStorage
      sessionStorage.setItem('biddabari_auth_session', 'true');
      localStorage.removeItem('biddabari_auth_session');
      onLoginSuccess();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-[#0B132B] to-[#1C2541] p-4 relative overflow-hidden">
      {/* Background Decorative Glow Orbs */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-sky-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Main Login Card */}
      <div className="w-full max-w-md relative z-10 animate-in fade-in zoom-in-95 duration-300">
        <div className="bg-white/[0.04] backdrop-blur-xl border border-white/15 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-6">
          {/* Logo & Header */}
          <div className="text-center space-y-2">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-tr from-indigo-600 to-sky-500 p-0.5 shadow-lg shadow-indigo-500/25">
              <div className="w-full h-full bg-[#0B132B] rounded-2xl flex items-center justify-center">
                <Shield className="w-8 h-8 text-sky-400" />
              </div>
            </div>

            <div className="pt-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-[11px] font-bold tracking-wider uppercase">
                <Sparkles className="w-3 h-3" /> Admin Portal Only
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-2">
                বিদ্যাবাড়ি একাডেমিক সিস্টেম
              </h1>
              <p className="text-xs text-slate-400 font-medium">
                Academic & Course Management Console
              </p>
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="bg-rose-500/15 border border-rose-500/30 rounded-xl px-4 py-3 text-xs text-rose-300 font-medium text-center animate-in shake">
              {errorMsg}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                User ID
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-3 text-slate-400">
                  <UserCheck className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  autoFocus
                  autoComplete="username"
                  value={userId}
                  onChange={e => setUserId(e.target.value)}
                  placeholder="Enter user id (biddabari)"
                  className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-3 text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter password (@#22#@)"
                  className="w-full pl-10 pr-10 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-200 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition duration-200 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" /> Sign In to Executive Console
                </>
              )}
            </button>
          </form>

          {/* Footer note */}
          <div className="text-center pt-2 border-t border-white/10">
            <p className="text-[11px] text-slate-500 font-medium">
              🔒 Restricted Executive Console • Unauthorized access is strictly monitored.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
