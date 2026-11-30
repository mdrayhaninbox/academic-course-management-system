'use client';

import React from 'react';
import { HelpCircle } from 'lucide-react';

interface InfoCardButtonProps {
  infoKey: string;
  onClick: (key: string) => void;
  label?: string;
  position?: 'inline' | 'corner' | 'bottom-right';
}

export default function InfoCardButton({
  infoKey,
  onClick,
  label,
  position = 'inline'
}: InfoCardButtonProps) {
  if (position === 'corner') {
    return (
      <button
        type="button"
        onClick={e => {
          e.stopPropagation();
          onClick(infoKey);
        }}
        title="এই বক্সের কাজ, ব্যবহারের নিয়ম ও তথ্য জানতে ক্লিক করুন"
        aria-label="Info & help for this card"
        className="w-6 h-6 rounded-full bg-slate-100/90 hover:bg-indigo-600 text-slate-500 hover:text-white border border-slate-200/80 hover:border-indigo-600 transition duration-150 flex items-center justify-center shadow-2xs hover:shadow-xs active:scale-95 shrink-0"
      >
        <span className="text-[11px] font-black leading-none font-mono">?</span>
      </button>
    );
  }

  if (position === 'bottom-right') {
    return (
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            onClick(infoKey);
          }}
          title="এই বক্সের কাজ ও সম্পৃক্ততার তথ্য জানতে ক্লিক করুন"
          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-indigo-700 bg-slate-100 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 px-2.5 py-1 rounded-lg transition active:scale-95"
        >
          <span className="w-3.5 h-3.5 rounded-full bg-slate-400/30 group-hover:bg-indigo-600 text-slate-600 text-[10px] font-bold flex items-center justify-center font-mono">
            ?
          </span>
          <span>{label || 'কীভাবে কাজ করে?'}</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={e => {
        e.stopPropagation();
        onClick(infoKey);
      }}
      title="এই বক্সের কাজ ও বিবরণ জানতে ক্লিক করুন"
      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600 bg-slate-50 hover:bg-indigo-50/70 border border-slate-200 px-2 py-0.5 rounded-md transition active:scale-95"
    >
      <span className="w-3.5 h-3.5 rounded-full bg-indigo-100 text-indigo-700 text-[9px] font-extrabold flex items-center justify-center font-mono">
        ?
      </span>
      {label && <span>{label}</span>}
    </button>
  );
}
