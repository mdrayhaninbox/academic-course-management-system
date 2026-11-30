'use client';

import React, { useEffect } from 'react';
import { HelpCircle, X, ArrowRight, Sparkles, CheckCircle2, Link2, Shield, Lightbulb } from 'lucide-react';
import { HELP_KNOWLEDGE_BASE, HelpTopic } from '@/lib/helpKnowledge';

interface HelpInfoModalProps {
  topicKey: string | null;
  onClose: () => void;
  onNavigateToGuide?: (tabKey?: string) => void;
}

export default function HelpInfoModal({
  topicKey,
  onClose,
  onNavigateToGuide
}: HelpInfoModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!topicKey) return null;
  const topic: HelpTopic | undefined = HELP_KNOWLEDGE_BASE[topicKey];

  if (!topic) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#1B365D] via-[#1E3A8A] to-[#0F2342] text-white p-5 sm:p-6 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-sky-400/20 border border-sky-300/30 flex items-center justify-center text-sky-200 shrink-0 mt-0.5">
              <HelpCircle className="w-6 h-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-sky-200 text-[11px] font-bold tracking-wide uppercase">
                <Sparkles className="w-3 h-3" /> {topic.tabName}
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-white mt-1 leading-snug">
                {topic.title}
              </h3>
              <p className="text-xs text-sky-100/80 font-medium">
                {topic.titleEn}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-sky-200 hover:text-white hover:bg-white/10 transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto text-xs leading-relaxed text-slate-700">
          {/* Section 1: Purpose */}
          <div className="bg-sky-50/80 border border-sky-100 rounded-2xl p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-[#1B365D] text-sm">
              <span className="w-6 h-6 rounded-lg bg-sky-600 text-white flex items-center justify-center text-xs">🎯</span>
              কোনটার কী কাজ? (Function &amp; Purpose)
            </div>
            <p className="text-slate-800 font-medium text-xs sm:text-[13px] leading-relaxed pt-0.5">
              {topic.purpose}
            </p>
          </div>

          {/* Section 2: How It Works */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#1B365D] text-sm">
              <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs">⚙️</span>
              কীভাবে কাজ করছে? (Operational Workflow)
            </div>
            <ul className="space-y-1.5 pl-1">
              {topic.howItWorks.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2 text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Section 3: Dependencies / Connections */}
          <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 font-bold text-emerald-900 text-sm">
              <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs">🔗</span>
              কোনটার সাথে সম্পৃক্ত? (Data Connections &amp; Interdependencies)
            </div>
            <ul className="space-y-1.5 pl-1">
              {topic.connections.map((conn, idx) => (
                <li key={idx} className="flex items-start gap-2 text-emerald-950 font-medium">
                  <Link2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{conn}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Section 4: Rules (if any) */}
          {topic.rules && topic.rules.length > 0 && (
            <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-2 font-bold text-amber-900 text-sm">
                <span className="w-6 h-6 rounded-lg bg-amber-600 text-white flex items-center justify-center text-xs">🛡️</span>
                একাডেমিক নিয়ম ও রুলস (Business Rules)
              </div>
              <ul className="space-y-1.5 pl-1">
                {topic.rules.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-amber-950">
                    <Shield className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Section 5: Admin Tip (if any) */}
          {topic.tip && (
            <div className="bg-indigo-50/80 border border-indigo-100 rounded-2xl p-3.5 flex items-start gap-2.5 text-indigo-950">
              <Lightbulb className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-indigo-900">অ্যাডমিন প্রো-টিপ: </span>
                <span>{topic.tip}</span>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-5 py-3.5 flex items-center justify-between gap-3">
          {onNavigateToGuide && (
            <button
              onClick={() => {
                onClose();
                onNavigateToGuide(topic.tabKey);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-900 transition hover:underline"
            >
              সম্পূর্ণ ইউজার গাইড দেখুন <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={onClose}
            className="ml-auto px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition"
          >
            বুঝেছি (Close)
          </button>
        </div>
      </div>
    </div>
  );
}
