'use client';

import React, { useState } from 'react';
import { LogIn, Mail, ShieldCheck, X } from 'lucide-react';
import type { User } from 'firebase/auth';

export default function AuthModal({
  isOpen,
  user,
  onClose,
  onGoogleSignIn,
  onEmailAuth,
  onSignOut
}: {
  isOpen: boolean;
  user: User | null;
  onClose: () => void;
  onGoogleSignIn: () => void;
  onEmailAuth: (mode: 'signin' | 'signup', em: string, pass: string) => void;
  onSignOut: () => void;
}) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 rounded-xl border border-indigo-400/30">
              <ShieldCheck className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h3 className="font-bold text-base">Academic Admin Access</h3>
              <p className="text-xs text-slate-300">Authentication & Cloud Sync Privileges</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {user ? (
            <div className="space-y-4 text-center py-2">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 border-2 border-emerald-500 flex items-center justify-center text-emerald-600 font-bold text-xl">
                {user.email?.charAt(0).toUpperCase() || 'A'}
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-emerald-600 font-bold">Currently Signed In</div>
                <div className="font-bold text-slate-900 text-base mt-0.5">{user.email || user.displayName || user.uid}</div>
                <div className="text-xs text-slate-500 mt-1">Full edit permissions enabled (Cloud Real-Time Sync Active)</div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  onClick={() => {
                    onSignOut();
                    onClose();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold text-sm transition"
                >
                  Sign Out of Console
                </button>
                <button
                  onClick={onClose}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white hover:bg-slate-800 font-semibold text-sm transition"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Public viewers have <b>Read-Only access</b>. Sign in with an authorized administrator account to edit classes, syllabus, rooms, and save changes live to Firebase Cloud Firestore.
              </p>

              <button
                onClick={() => {
                  onGoogleSignIn();
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold py-2.5 px-4 rounded-xl shadow-xs transition hover:shadow-sm"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                Continue with Google
              </button>

              <div className="relative flex items-center justify-center my-3">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-[11px] uppercase tracking-wider text-slate-400 font-semibold absolute">Or with email</span>
              </div>

              <form
                onSubmit={e => {
                  e.preventDefault();
                  if (email && password) {
                    onEmailAuth(mode, email, password);
                    onClose();
                  }
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="admin@biddabari.com"
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm shadow-xs transition"
                  >
                    {mode === 'signin' ? 'Sign In as Admin' : 'Register Admin Account'}
                  </button>
                </div>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setMode(m => (m === 'signin' ? 'signup' : 'signin'))}
                    className="text-xs text-indigo-600 hover:underline font-medium"
                  >
                    {mode === 'signin' ? 'Need to register a new admin?' : 'Already have credentials? Sign in'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
