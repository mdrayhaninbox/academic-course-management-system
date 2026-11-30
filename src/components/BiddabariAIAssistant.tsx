'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  AlertCircle, BookOpen, Bot, Check, ChevronDown, Copy,
  ExternalLink, FileText, Image as ImageIcon, Layers, MessageSquare,
  Paperclip, RotateCcw, Send, Settings, Sparkles, Trash2, Upload, X,
  CheckCircle2, ArrowRight
} from 'lucide-react';
import JSZip from 'jszip';
import { AcademicDB, ClassSession, Weekday } from '@/lib/types';
import { getWeekday } from '@/lib/engine';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  mode?: 'chat' | 'toc_organizer' | 'routine_audit';
  attachmentName?: string;
  action?: {
    action: string;
    summary: string;
    details: any;
  };
  actionStatus?: 'pending' | 'applying' | 'applied' | 'cancelled' | 'failed';
  actionResultMsg?: string;
}

interface AttachedFile {
  file: File;
  name: string;
  size: string;
  mimeType: string;
  base64Data?: string;
  extractedText?: string;
  previewUrl?: string;
}

interface BiddabariAIAssistantProps {
  db: AcademicDB;
  dailyDate: string;
  onNavigate?: (tab: 'daily' | 'weekly' | 'sessions' | 'distribution' | 'teachers' | 'content' | 'toc' | 'short' | 'setup' | 'conflicts') => void;
  onExecuteAction?: (action: { action: string; summary: string; details: any }) => Promise<{ success: boolean; message: string }>;
}

// Helper: Format bytes to human readable size
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Helper: Extract clean text from .docx using JSZip
async function parseDocxText(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);
  const documentXml = await zip.file('word/document.xml')?.async('text');
  if (!documentXml) {
    throw new Error('Word ফাইলে document.xml পাওয়া যায়নি।');
  }

  // Replace paragraph endings with newlines and strip XML tags
  const text = documentXml
    .replace(/<w:p[^>]*>/g, '\n')
    .replace(/<w:tab[^>]*\/>/g, '\t')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    .trim();

  return text;
}

// Helper: Read file as pure Base64
function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = reader.result as string;
      const base64 = res.split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = error => reject(error);
    reader.readAsDataURL(file);
  });
}

// Helper: Extract Action JSON from Gemini's markdown response
function extractAIAction(text: string): { cleanText: string; action: any | null } {
  // Regex to match json code block containing "action"
  const jsonBlockRegex = /```(?:json)?\s*(\{[\s\S]*?"action"\s*:[\s\S]*?\})\s*```/i;
  const match = text.match(jsonBlockRegex);
  if (match) {
    try {
      const parsed = JSON.parse(match[1]);
      if (parsed && parsed.action) {
        const cleanText = text.replace(match[0], '').trim();
        return { cleanText, action: parsed };
      }
    } catch {
      // ignore
    }
  }

  // Also check if raw JSON with action exists
  const rawJsonRegex = /(\{[\s\S]*?"action"\s*:\s*"[A-Z_]+"[\s\S]*?\})/i;
  const rawMatch = text.match(rawJsonRegex);
  if (rawMatch) {
    try {
      const parsed = JSON.parse(rawMatch[1]);
      if (parsed && parsed.action) {
        const cleanText = text.replace(rawMatch[0], '').trim();
        return { cleanText, action: parsed };
      }
    } catch {
      // ignore
    }
  }

  return { cleanText: text, action: null };
}

export default function BiddabariAIAssistant({
  db,
  dailyDate,
  onNavigate,
  onExecuteAction
}: BiddabariAIAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'toc' | 'audit'>('chat');
  const [showSettings, setShowSettings] = useState(false);

  // API Key state
  const [apiKey, setApiKey] = useState('');
  const [savedKey, setSavedKey] = useState('');
  const [keyStatusMessage, setKeyStatusMessage] = useState('');

  // Chat state
  const [inputPrompt, setInputPrompt] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [chatAttachment, setChatAttachment] = useState<AttachedFile | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);

  // TOC Organizer Form state
  const [tocBookName, setTocBookName] = useState('');
  const [tocCourseName, setTocCourseName] = useState('BCS');
  const [tocSubjectName, setTocSubjectName] = useState('');
  const [tocProposedClasses, setTocProposedClasses] = useState(12);
  const [tocRawContent, setTocRawContent] = useState('');
  const [tocAttachment, setTocAttachment] = useState<AttachedFile | null>(null);
  const [tocResult, setTocResult] = useState('');
  const [isTocLoading, setIsTocLoading] = useState(false);
  const [copiedToc, setCopiedToc] = useState(false);
  const [isSavingToc, setIsSavingToc] = useState(false);
  const [tocSavedSuccess, setTocSavedSuccess] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatFileInputRef = useRef<HTMLInputElement>(null);
  const tocFileInputRef = useRef<HTMLInputElement>(null);

  // Load API Key from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('biddabari_gemini_api_key') || '';
      setSavedKey(stored);
      setApiKey(stored);
    }
  }, []);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (isOpen && activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen, activeTab]);

  // Construct structured live context for Gemini
  const liveSystemContext = useMemo(() => {
    const todaySessions = db.classSessions.filter(s => s.scheduledDate === dailyDate);
    const completedCount = todaySessions.filter(s => s.classStatus === 'Completed').length;
    const activeWeekday = getWeekday(dailyDate);

    const teacherMap = new Map(db.teachers.map(t => [t.teacherId, t]));
    const subjectMap = new Map(db.subjects.map(s => [s.subjectId, s]));
    const roomMap = new Map(db.rooms.map(r => [r.roomId, r]));
    const topicMap = new Map(db.topics.map(t => [t.topicId, t]));
    const courseMap = new Map(db.courses.map(c => [c.courseId, c]));

    const todayCourseSummary = db.courses
      .filter(c => c.courseType === 'Main')
      .map(c => {
        const list = todaySessions.filter(s => s.courseId === c.courseId);
        const first = list[0];
        const teacher = first ? teacherMap.get(first.teacherId)?.teacherName : 'নির্ধারিত হয়নি';
        const subject = first ? subjectMap.get(first.subjectId)?.subjectName : 'নির্ধারিত হয়নি';
        const room = first ? roomMap.get(first.roomId)?.roomName : c.defaultRoomId;
        const topic = first ? (topicMap.get(first.topicId)?.topicName || first.topicId) : 'টপিক বরাদ্দ নেই';
        return `- ${c.courseName}: ${list.length}টি ক্লাস, শিক্ষক: ${teacher}, বিষয়: ${subject}, রুম: ${room}, টপিক: ${topic}`;
      })
      .join('\n');

    const busyTeacherIds = new Set(todaySessions.filter(s => s.classStatus !== 'Cancelled').map(s => s.teacherId));
    const availMap = new Map(db.availability.map(a => [a.teacherId, a]));
    const freeStandbyTeachers = db.teachers
      .filter(t => {
        const av = availMap.get(t.teacherId);
        return av && av[activeWeekday] === 'OK' && !busyTeacherIds.has(t.teacherId);
      })
      .map(t => `${t.teacherName} (${t.subjectGroup})`);

    return `
তারিখ: ${dailyDate} (${activeWeekday})
মোট ক্লাস: ${todaySessions.length}টি (সম্পন্ন: ${completedCount}টি)
আজকের প্রধান কোর্সসমূহের পরিস্থিতি:
${todayCourseSummary}

আজকে ফ্রি/স্ট্যান্ডবাই শিক্ষক তালিকা (${freeStandbyTeachers.length} জন):
${freeStandbyTeachers.length > 0 ? freeStandbyTeachers.join(', ') : 'আজ কোনো অতিরিক্ত স্ট্যান্ডবাই শিক্ষক নেই'}

মোট নথিভুক্ত শিক্ষক: ${db.teachers.length} জন
মোট ক্লাসরুম: Room 101 থেকে Room 105 (৫টি রুম)
`;
  }, [db, dailyDate]);

  // Generic File Processor (Handles docx, images, pdf, txt, csv)
  const processIncomingFile = async (file: File): Promise<AttachedFile> => {
    const fileName = file.name;
    const lowerName = fileName.toLowerCase();
    const sizeStr = formatFileSize(file.size);

    let extractedText: string | undefined;
    let base64Data: string | undefined;
    let previewUrl: string | undefined;

    if (lowerName.endsWith('.docx')) {
      extractedText = await parseDocxText(file);
    } else if (file.type.startsWith('image/')) {
      base64Data = await readFileAsBase64(file);
      previewUrl = URL.createObjectURL(file);
    } else if (lowerName.endsWith('.pdf')) {
      base64Data = await readFileAsBase64(file);
    } else if (lowerName.endsWith('.txt') || lowerName.endsWith('.csv') || lowerName.endsWith('.md') || lowerName.endsWith('.json')) {
      extractedText = await file.text();
    } else {
      extractedText = await file.text().catch(() => '');
    }

    return {
      file,
      name: fileName,
      size: sizeStr,
      mimeType: file.type || 'application/octet-stream',
      base64Data,
      extractedText,
      previewUrl
    };
  };

  const handleChatFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    try {
      const processed = await processIncomingFile(file);
      setChatAttachment(processed);
    } catch (err) {
      alert(`ফাইল পড়তে সমস্যা হয়েছে: ${err instanceof Error ? err.message : 'ত্রুটি'}`);
    } finally {
      setIsProcessingFile(false);
      if (chatFileInputRef.current) chatFileInputRef.current.value = '';
    }
  };

  const handleTocFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    try {
      const processed = await processIncomingFile(file);
      setTocAttachment(processed);

      if (!tocBookName) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_|-]/g, ' ');
        setTocBookName(cleanName);
      }

      if (processed.extractedText) {
        setTocRawContent(processed.extractedText.slice(0, 3000));
      }
    } catch (err) {
      alert(`ফাইল পড়তে সমস্যা হয়েছে: ${err instanceof Error ? err.message : 'ত্রুটি'}`);
    } finally {
      setIsProcessingFile(false);
      if (tocFileInputRef.current) tocFileInputRef.current.value = '';
    }
  };

  const handleSaveApiKey = () => {
    const trimmed = apiKey.trim();
    if (typeof window !== 'undefined') {
      if (trimmed) {
        localStorage.setItem('biddabari_gemini_api_key', trimmed);
        setSavedKey(trimmed);
        setKeyStatusMessage('API Key সফলভাবে সেভ করা হয়েছে!');
      } else {
        localStorage.removeItem('biddabari_gemini_api_key');
        setSavedKey('');
        setKeyStatusMessage('API Key মুছে ফেলা হয়েছে।');
      }
      setTimeout(() => setKeyStatusMessage(''), 3000);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputPrompt).trim();
    if ((!query && !chatAttachment) || isLoading) return;

    const attachmentToSend = chatAttachment;
    const userMessage: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      text: query || (attachmentToSend ? `সংযুক্ত ফাইল (${attachmentToSend.name}) বিশ্লেষণ করুন।` : ''),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mode: 'chat',
      attachmentName: attachmentToSend?.name
    };

    setMessages(prev => [...prev, userMessage]);
    if (!textToSend) setInputPrompt('');
    setChatAttachment(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: query || 'সংযুক্ত ফাইলটি বিশ্লেষণ করে প্রাসঙ্গিক তথ্য দিন।',
          systemContext: liveSystemContext,
          mode: 'chat',
          apiKey: savedKey || undefined,
          history: messages.map(m => ({ role: m.role, text: m.text })),
          fileAttachment: attachmentToSend
            ? {
                fileName: attachmentToSend.name,
                mimeType: attachmentToSend.mimeType,
                base64Data: attachmentToSend.base64Data,
                extractedText: attachmentToSend.extractedText
              }
            : undefined
        })
      });

      const data = await res.json();

      if (data.success && data.text) {
        const { cleanText, action } = extractAIAction(data.text);
        const modelMessage: ChatMessage = {
          id: `mod_${Date.now()}`,
          role: 'model',
          text: cleanText || 'আপনার অনুরোধ বিশ্লেষণ করা হয়েছে। নিচে প্রস্তাবিত অ্যাকশন দেওয়া হলো:',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          mode: 'chat',
          action: action || undefined,
          actionStatus: action ? 'pending' : undefined
        };
        setMessages(prev => [...prev, modelMessage]);
      } else {
        const errorMessage: ChatMessage = {
          id: `err_${Date.now()}`,
          role: 'model',
          text: `⚠️ **সমস্যা হয়েছে:** ${data.message || data.error || 'উত্তর তৈরি করা যায়নি।'}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          mode: 'chat'
        };
        setMessages(prev => [...prev, errorMessage]);

        if (data.error === 'NO_API_KEY' || data.error === 'INVALID_API_KEY') {
          setShowSettings(true);
        }
      }
    } catch (err) {
      const networkErrorMessage: ChatMessage = {
        id: `err_${Date.now()}`,
        role: 'model',
        text: `⚠️ **নেটওয়ার্ক ত্রুটি:** সার্ভারের সাথে সংযোগ করা সম্ভব হয়নি। (${err instanceof Error ? err.message : ''})`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mode: 'chat'
      };
      setMessages(prev => [...prev, networkErrorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExecuteMessageAction = async (msgId: string, action: any) => {
    if (!onExecuteAction) {
      alert('সিস্টেমে অ্যাকশন এক্সিকিউটর সংযুক্ত নেই।');
      return;
    }

    setMessages(prev =>
      prev.map(m => (m.id === msgId ? { ...m, actionStatus: 'applying' } : m))
    );

    try {
      const res = await onExecuteAction(action);
      if (res.success) {
        setMessages(prev =>
          prev.map(m =>
            m.id === msgId
              ? { ...m, actionStatus: 'applied', actionResultMsg: res.message }
              : m
          )
        );
      } else {
        setMessages(prev =>
          prev.map(m =>
            m.id === msgId
              ? { ...m, actionStatus: 'failed', actionResultMsg: res.message }
              : m
          )
        );
      }
    } catch (err) {
      setMessages(prev =>
        prev.map(m =>
          m.id === msgId
            ? { ...m, actionStatus: 'failed', actionResultMsg: err instanceof Error ? err.message : 'ব্যর্থ হয়েছে' }
            : m
        )
      );
    }
  };

  const handleCancelMessageAction = (msgId: string) => {
    setMessages(prev =>
      prev.map(m => (m.id === msgId ? { ...m, actionStatus: 'cancelled' } : m))
    );
  };

  const handleRunTocOrganizer = async () => {
    if ((!tocRawContent.trim() && !tocAttachment) || isTocLoading) return;
    setIsTocLoading(true);
    setTocResult('');
    setTocSavedSuccess(null);

    const promptText = `
দয়া করে নিচের কাঁচা সূচিপত্র বা আপলোডকৃত ফাইলটি বিশ্লেষণ করে মোট ${tocProposedClasses}টি ক্লাসের জন্য নিখুঁতভাবে সাজিয়ে ও ভাগ করে দিন।

বইয়ের নাম: ${tocBookName || 'নির্ধারিত নয়'}
কোর্স: ${tocCourseName}
বিষয়: ${tocSubjectName || 'সাধারণ'}
প্রস্তাবিত ক্লাসের সংখ্যা: ${tocProposedClasses}টি ক্লাস

${tocRawContent ? `[প্রদত্ত সূচিপত্র / টপিক কনটেন্ট]:\n${tocRawContent}` : ''}
`;

    try {
      const res = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          mode: 'toc_organizer',
          apiKey: savedKey || undefined,
          bookDetails: {
            bookName: tocBookName,
            courseName: tocCourseName,
            subjectName: tocSubjectName,
            proposedClasses: tocProposedClasses
          },
          fileAttachment: tocAttachment
            ? {
                fileName: tocAttachment.name,
                mimeType: tocAttachment.mimeType,
                base64Data: tocAttachment.base64Data,
                extractedText: tocAttachment.extractedText
              }
            : undefined
        })
      });

      const data = await res.json();
      if (data.success && data.text) {
        setTocResult(data.text);
      } else {
        setTocResult(`⚠️ সমস্যা: ${data.message || 'সূচিপত্র প্রসেস করা যায়নি।'}`);
        if (data.error === 'NO_API_KEY' || data.error === 'INVALID_API_KEY') {
          setShowSettings(true);
        }
      }
    } catch (err) {
      setTocResult(`⚠️ নেটওয়ার্ক ত্রুটি: ${err instanceof Error ? err.message : 'ব্যর্থ হয়েছে'}`);
    } finally {
      setIsTocLoading(false);
    }
  };

  // Direct Save TOC to Database
  const handleDirectSaveToc = async () => {
    if (!tocResult || isSavingToc || !onExecuteAction) return;
    setIsSavingToc(true);
    setTocSavedSuccess(null);

    const lines = tocResult.split('\n').map(l => l.trim()).filter(Boolean);
    const chapters: { chapterName: string; topics: { topicName: string; pageNumber?: string }[] }[] = [];
    let currentChapter: { chapterName: string; topics: { topicName: string; pageNumber?: string }[] } | null = null;

    for (const line of lines) {
      if (line.startsWith('#') || line.includes('অধ্যায়') || line.includes('ক্লাস') || line.includes('লেকচার') || line.includes('Chapter')) {
        const cleanName = line.replace(/^[#*\s-]+/, '').trim();
        currentChapter = { chapterName: cleanName, topics: [] };
        chapters.push(currentChapter);
      } else if (line.startsWith('-') || line.startsWith('•') || line.startsWith('*') || /^\d+\./.test(line)) {
        const cleanTopic = line.replace(/^[-•*\d.\s]+/, '').trim();
        if (cleanTopic.length > 2) {
          if (!currentChapter) {
            currentChapter = { chapterName: 'সাধারণ অধ্যায়', topics: [] };
            chapters.push(currentChapter);
          }
          currentChapter.topics.push({ topicName: cleanTopic });
        }
      }
    }

    if (chapters.length === 0) {
      chapters.push({
        chapterName: 'সূচিপত্র অধ্যায় ১',
        topics: [{ topicName: tocBookName || 'লেকচার ১' }]
      });
    }

    const saveAction = {
      action: 'SAVE_BOOK_TOC',
      summary: `নতুন বই '${tocBookName || 'নতুন বই'}' এবং এর সূচিপত্র সেভ করা`,
      details: {
        bookName: tocBookName || 'নতুন বই',
        courseName: tocCourseName,
        subjectName: tocSubjectName || 'সাধারণ',
        chapters
      }
    };

    try {
      const res = await onExecuteAction(saveAction);
      if (res.success) {
        setTocSavedSuccess(res.message);
      } else {
        alert(`সেভ করতে সমস্যা হয়েছে: ${res.message}`);
      }
    } catch (err) {
      alert(`ত্রুটি: ${err instanceof Error ? err.message : 'ব্যর্থ হয়েছে'}`);
    } finally {
      setIsSavingToc(false);
    }
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRunQuickAudit = () => {
    const auditQuery = `আজকের রুটিন (${dailyDate})-এর একটি সামগ্রিক অডিট (Audit) করুন। কোন কোর্সে ক্লাস কম আছে কি না, কোনো শিক্ষকের ঘাটতি বা স্ট্যান্ডবাই ঘাটতি আছে কি না এবং ক্লাসরুমের বণ্টন ঠিক আছে কি না তা বুলেট পয়েন্টে জানান।`;
    setActiveTab('chat');
    handleSendMessage(auditQuery);
  };

  const quickPrompts = [
    { label: '📅 আজকের রুটিন ও শিক্ষক তালিকা', text: 'আজকের তারিখে ৫টি কোর্সে কোন কোন শিক্ষক ও বিষয়ে ক্লাস নিচ্ছেন তার পূর্ণাঙ্গ তালিকা দিন।' },
    { label: '⚡ BCS এর ৩য় ও ৪র্থ ক্লাস Completed করো', text: 'আজকের তারিখে BCS কোর্সের ৩য় ও ৪র্থ পিরিয়ডের ক্লাস দুটি Completed স্ট্যাটাস মার্ক করে দাও।' },
    { label: '👨‍🏫 প্রাইমারি বাংলা ক্লাসে বেলাল স্যারকে দাও', text: 'আজকের প্রাইমারি কোর্সের বাংলা ক্লাসে শিক্ষক হিসেবে Belal Sir কে অ্যাসাইন করো।' },
    { label: '🔍 ফ্রি স্ট্যান্ডবাই শিক্ষক কারা?', text: 'আজকের তারিখে কোন কোন শিক্ষক ফ্রি বা স্ট্যান্ডবাই আছেন?' }
  ];

  return (
    <>
      {/* 1. Floating AI Assistant Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          data-biddabari-ai-trigger="true"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-40 group flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-indigo-600 via-sky-600 to-[#1B365D] text-white shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 border border-white/20 select-none cursor-pointer"
          title="বিদ্যাবাড়ী AI অ্যাসিস্ট্যান্ট ওপেন করুন"
        >
          <div className="relative">
            <Bot className="w-5 h-5 text-sky-200" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full" />
          </div>
          <span className="font-bold text-xs tracking-wide flex items-center gap-1">
            <span>বিদ্যাবাড়ী AI</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
          </span>
        </button>
      )}

      {/* 2. AI Assistant Main Panel / Drawer */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-[95vw] sm:w-[500px] md:w-[560px] h-[88vh] max-h-[740px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#1B365D] via-[#1E3A8A] to-[#0F2342] text-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5 text-sky-300" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-sm text-white">বিদ্যাবাড়ী AI অ্যাসিস্ট্যান্ট</h3>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-sky-400/20 text-sky-200 border border-sky-400/30 font-mono">
                      Action Enabled
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 flex items-center gap-1 mt-0.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${savedKey ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                    <span>{savedKey ? 'অনলাইন ও সক্রিয়' : 'API Key প্রয়োজন'}</span>
                    <span>• {dailyDate}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowSettings(!showSettings)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition ${
                    showSettings ? 'bg-white text-[#1B365D]' : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                  title="এআই সেটিংস (API Key কনফিগারেশন)"
                >
                  <Settings className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
                  title="চ্যাট হিস্ট্রি ক্লিয়ার করুন"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
                  title="বন্ধ করুন"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-white/15 text-xs font-semibold">
              <button
                type="button"
                onClick={() => { setActiveTab('chat'); setShowSettings(false); }}
                className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'chat' && !showSettings ? 'bg-white text-[#1B365D] shadow-xs' : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>রুটিন ও অ্যাকশন চ্যাট</span>
              </button>
              <button
                type="button"
                onClick={() => { setActiveTab('toc'); setShowSettings(false); }}
                className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'toc' && !showSettings ? 'bg-white text-[#1B365D] shadow-xs' : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>TOC ও ফাইল অর্গানাইজার</span>
              </button>
              <button
                type="button"
                onClick={() => { setActiveTab('audit'); setShowSettings(false); }}
                className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'audit' && !showSettings ? 'bg-white text-[#1B365D] shadow-xs' : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>রুটিন অডিট</span>
              </button>
            </div>
          </div>

          {/* Settings Overlay Drawer */}
          {showSettings && (
            <div className="bg-slate-50 border-b border-slate-200 p-4 space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Settings className="w-3.5 h-3.5 text-indigo-600" /> Google Gemini API Key সেটিংস
                </span>
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="text-xs text-slate-500 hover:text-slate-700"
                >
                  ✕ বন্ধ করুন
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-slate-600 block">
                  আপনার Gemini API Key প্রবেশ করান (ব্রাউজারে নিরাপদে সংরক্ষিত থাকে):
                </label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={e => setApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="flex-1 text-xs border border-slate-300 rounded-lg px-2.5 py-2 font-mono bg-white focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={handleSaveApiKey}
                    className="px-3.5 py-2 rounded-lg bg-[#1B365D] hover:bg-[#152b4a] text-white text-xs font-bold transition shrink-0"
                  >
                    সেভ করুন
                  </button>
                </div>
                {keyStatusMessage && (
                  <p className="text-[11px] font-medium text-emerald-600">{keyStatusMessage}</p>
                )}
              </div>

              <div className="bg-white rounded-lg border border-slate-200 p-2.5 text-[11px] text-slate-600 space-y-1">
                <div className="font-semibold text-slate-800 flex items-center gap-1">
                  💡 সম্পূর্ণ ফ্রি API Key কীভাবে পাবেন?
                </div>
                <p>
                  গুগল এআই স্টুডিওতে প্রতিদিন ১৫০০টি রিকোয়েস্ট বিনামূল্যে ব্যবহার করা যায়। নিচের লিঙ্কে গিয়ে ১ মিনিটে ফ্রি কি নিতে পারেন:
                </p>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-600 font-bold hover:underline"
                >
                  Get Free Gemini API Key <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}

          {/* TAB 1: ROUTINE & ACTION CHAT */}
          {activeTab === 'chat' && !showSettings && (
            <div className="flex-1 flex flex-col min-h-0 bg-slate-50/70">
              {/* Message List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
                {messages.length === 0 && (
                  <div className="text-center py-6 space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-800">বিদ্যাবাড়ী এআই রুটিন ও অ্যাকশন অ্যাসিস্ট্যান্ট</h4>
                      <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                        রুটিন তথ্য জানার পাশাপাশি সরাসরি ডেটাবেজে ক্লাস স্ট্যাটাস আপডেট, শিক্ষক পরিবর্তন বা নতুন ক্লাস তৈরি করার নির্দেশ দিন।
                      </p>
                    </div>

                    {/* Quick Prompts */}
                    <div className="pt-2 text-left space-y-1.5 max-w-sm mx-auto">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block px-1">
                        এক ক্লিকে কমান্ড দিন:
                      </span>
                      {quickPrompts.map((qp, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleSendMessage(qp.text)}
                          className="w-full text-left px-3 py-2 rounded-xl bg-white hover:bg-indigo-50 border border-slate-200/80 hover:border-indigo-200 text-xs text-slate-700 transition flex items-center justify-between group shadow-2xs"
                        >
                          <span>{qp.label}</span>
                          <span className="text-indigo-400 group-hover:translate-x-0.5 transition-transform text-[11px]">→</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map(msg => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    {msg.attachmentName && (
                      <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full mb-1 flex items-center gap-1">
                        <Paperclip className="w-2.5 h-2.5" />
                        <span>সংযুক্ত ফাইল: {msg.attachmentName}</span>
                      </span>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs ${
                        msg.role === 'user'
                          ? 'bg-[#1B365D] text-white rounded-br-xs'
                          : 'bg-white border border-slate-200/90 text-slate-800 rounded-bl-xs'
                      }`}
                    >
                      <div className="whitespace-pre-wrap">{msg.text}</div>

                      {/* Interactive Action Card if AI proposed database modification */}
                      {msg.action && (
                        <div className="mt-3 p-3 rounded-xl bg-amber-50/90 border border-amber-200 text-xs space-y-2 text-left text-slate-800">
                          <div className="flex items-center justify-between text-amber-900 font-bold">
                            <span className="flex items-center gap-1.5">
                              <Sparkles className="w-4 h-4 text-amber-600" />
                              <span>প্রস্তাবিত ডেটাবেজ অ্যাকশন:</span>
                            </span>
                            <span className="text-[10px] bg-amber-200/80 text-amber-950 px-2 py-0.5 rounded-full font-mono uppercase font-bold">
                              {msg.action.action}
                            </span>
                          </div>
                          <p className="text-amber-900 font-medium">{msg.action.summary}</p>

                          {/* Action Parameters */}
                          <div className="bg-white rounded-lg p-2.5 border border-amber-200/70 text-[11px] text-slate-700 space-y-1">
                            {msg.action.details?.courseName && (
                              <div>কোর্স: <strong>{msg.action.details.courseName}</strong></div>
                            )}
                            {msg.action.details?.teacherName && (
                              <div>শিক্ষক: <strong>{msg.action.details.teacherName}</strong></div>
                            )}
                            {msg.action.details?.newStatus && (
                              <div>নতুন স্ট্যাটাস: <strong className="text-emerald-700">{msg.action.details.newStatus}</strong></div>
                            )}
                            {msg.action.details?.roomName && (
                              <div>ক্লাসরুম: <strong>{msg.action.details.roomName}</strong></div>
                            )}
                            {msg.action.details?.scheduledDate && (
                              <div>তারিখ: <strong>{msg.action.details.scheduledDate}</strong></div>
                            )}
                            {msg.action.details?.periodId && (
                              <div>পিরিয়ড: <strong>{msg.action.details.periodId}</strong></div>
                            )}
                          </div>

                          {/* Action Action Buttons or Feedback */}
                          {(!msg.actionStatus || msg.actionStatus === 'pending') && (
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => handleExecuteMessageAction(msg.id, msg.action!)}
                                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition"
                              >
                                <Check className="w-3.5 h-3.5" /> পরিবর্তন নিশ্চিত করুন (Apply)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCancelMessageAction(msg.id)}
                                className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium text-xs transition"
                              >
                                বাতিল
                              </button>
                            </div>
                          )}

                          {msg.actionStatus === 'applying' && (
                            <div className="flex items-center gap-2 text-indigo-700 font-semibold pt-1">
                              <Sparkles className="w-3.5 h-3.5 animate-spin" />
                              <span>ডেটাবেজ ও ক্লাউডে পরিবর্তন করা হচ্ছে...</span>
                            </div>
                          )}

                          {msg.actionStatus === 'applied' && (
                            <div className="text-emerald-700 font-bold flex items-center gap-1.5 pt-1 bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              <span>{msg.actionResultMsg || 'সফলভাবে ডেটাবেজ ও ক্লাউডে সেভ করা হয়েছে!'}</span>
                            </div>
                          )}

                          {msg.actionStatus === 'cancelled' && (
                            <div className="text-slate-500 text-[11px] pt-1">
                              অ্যাকশন বাতিল করা হয়েছে।
                            </div>
                          )}

                          {msg.actionStatus === 'failed' && (
                            <div className="text-rose-700 font-medium text-[11px] pt-1">
                              ⚠️ {msg.actionResultMsg || 'অ্যাকশন সম্পন্ন করতে ব্যর্থ হয়েছে।'}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 px-1">
                      <span className="text-[10px] text-slate-400">{msg.timestamp}</span>
                      {msg.role === 'model' && (
                        <button
                          type="button"
                          onClick={() => handleCopyText(msg.text, msg.id)}
                          className="text-[10px] text-slate-400 hover:text-slate-600 flex items-center gap-0.5"
                          title="উত্তর কপি করুন"
                        >
                          {copiedId === msg.id ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <Copy className="w-2.5 h-2.5" />}
                          <span>{copiedId === msg.id ? 'কপি হয়েছে' : 'কপি'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200 px-3.5 py-2.5 rounded-2xl w-fit shadow-2xs">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-spin" />
                    <span>বিদ্যাবাড়ী এআই চিন্তা করছে ও উত্তর তৈরি করছে...</span>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Attachment Chip */}
              {chatAttachment && (
                <div className="px-3 py-1.5 bg-indigo-50/90 border-t border-indigo-200 flex items-center justify-between text-xs text-indigo-900">
                  <div className="flex items-center gap-1.5 truncate">
                    {chatAttachment.previewUrl ? (
                      <img src={chatAttachment.previewUrl} alt="preview" className="w-6 h-6 object-cover rounded border border-indigo-200" />
                    ) : (
                      <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                    )}
                    <span className="font-semibold truncate">{chatAttachment.name}</span>
                    <span className="text-[10px] text-indigo-600">({chatAttachment.size})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setChatAttachment(null)}
                    className="w-5 h-5 rounded-full hover:bg-indigo-200 flex items-center justify-center text-indigo-700 transition"
                    title="ফাইল বাদ দিন"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              {/* Chat Input Bar */}
              <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
                <input
                  ref={chatFileInputRef}
                  type="file"
                  onChange={handleChatFileSelect}
                  accept=".docx,.pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.md,.json"
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => chatFileInputRef.current?.click()}
                  disabled={isProcessingFile || isLoading}
                  className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-slate-600 hover:text-indigo-600 flex items-center justify-center transition shrink-0 cursor-pointer"
                  title="ফাইল আপলোড করুন (Word .docx, PDF, ছবি বা টেক্সট)"
                >
                  <Paperclip className="w-4 h-4" />
                </button>

                <input
                  type="text"
                  value={inputPrompt}
                  onChange={e => setInputPrompt(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder={
                    chatAttachment
                      ? `সংযুক্ত: ${chatAttachment.name} (কিছু লিখতে পারেন বা সরাসরি পাঠাতে পারেন)`
                      : 'রুটিন তথ্য জানুন বা ডেটা পরিবর্তনের নির্দেশ দিন...'
                  }
                  className="flex-1 text-xs border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1B365D]"
                />
                <button
                  type="button"
                  onClick={() => handleSendMessage()}
                  disabled={(!inputPrompt.trim() && !chatAttachment) || isLoading || isProcessingFile}
                  className="w-10 h-10 rounded-xl bg-[#1B365D] hover:bg-[#152b4a] disabled:opacity-50 text-white flex items-center justify-center transition shadow-xs shrink-0 cursor-pointer"
                  title="পাঠান"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: SMART TOC & FILE ORGANIZER */}
          {activeTab === 'toc' && !showSettings && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/70">
              <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl p-3 text-xs text-indigo-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-indigo-700" /> ফাইল আপলোড ও স্মার্ট TOC অর্গানাইজার
                </div>
                <p className="text-[11px] text-indigo-700 leading-relaxed">
                  বইয়ের যে কোনো <strong>Word ফাইল (.docx)</strong>, <strong>বইয়ের সূচিপত্রের ছবি (Image/Scan)</strong>, <strong>PDF</strong> অথবা টেক্সট আপলোড করুন। এআই পুরো সিলেবাস ভাগ করে দেবে এবং এক ক্লিকে সিস্টেমে সেভও করে নিতে পারবেন।
                </p>
              </div>

              {/* File Upload Drop Zone */}
              <div className="bg-white rounded-xl border border-dashed border-indigo-300 p-4 text-center space-y-2 hover:border-indigo-500 transition">
                <input
                  ref={tocFileInputRef}
                  type="file"
                  onChange={handleTocFileSelect}
                  accept=".docx,.pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.md"
                  className="hidden"
                />

                {tocAttachment ? (
                  <div className="flex items-center justify-between bg-indigo-50 rounded-lg p-2.5 border border-indigo-200 text-left">
                    <div className="flex items-center gap-2">
                      {tocAttachment.previewUrl ? (
                        <img src={tocAttachment.previewUrl} alt="preview" className="w-10 h-10 object-cover rounded border" />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-700">
                          <FileText className="w-5 h-5" />
                        </div>
                      )}
                      <div>
                        <div className="font-bold text-xs text-slate-800">{tocAttachment.name}</div>
                        <div className="text-[10px] text-indigo-600">{tocAttachment.size} • প্রস্তুত রয়েছে</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTocAttachment(null);
                        setTocRawContent('');
                      }}
                      className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> মুছে ফেলুন
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-2">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div className="text-xs font-bold text-slate-800">
                      সরাসরি সূচিপত্রের ফাইল আপলোড করুন
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Word (.docx), PDF, বইয়ের সূচিপত্রের ছবি (JPG/PNG), বা Text ফাইল
                    </p>
                    <button
                      type="button"
                      onClick={() => tocFileInputRef.current?.click()}
                      className="mt-2.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-2xs"
                    >
                      ফাইল নির্বাচন করুন
                    </button>
                  </div>
                )}
              </div>

              {/* Book Details Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">বইয়ের নাম (Book Title):</label>
                  <input
                    type="text"
                    value={tocBookName}
                    onChange={e => setTocBookName(e.target.value)}
                    placeholder="যেমন: BCS মেন্টাল এবিলিটি স্পেশাল"
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">কোর্স নির্বাচন:</label>
                  <select
                    value={tocCourseName}
                    onChange={e => setTocCourseName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
                  >
                    {db.courses.map(c => (
                      <option key={c.courseId} value={c.courseName}>{c.courseName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">বিষয়ের নাম (Subject):</label>
                  <input
                    type="text"
                    value={tocSubjectName}
                    onChange={e => setTocSubjectName(e.target.value)}
                    placeholder="যেমন: গণিত / বাংলা"
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">প্রস্তাবিত ক্লাসের সংখ্যা (Classes):</label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={tocProposedClasses}
                    onChange={e => setTocProposedClasses(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg px-2.5 py-2 bg-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-xs text-slate-700 block mb-1">
                  সূচিপত্র বা টপিক টেক্সট (ফাইল দিলে স্বয়ংক্রিয়ভাবে পূরণ হবে):
                </label>
                <textarea
                  rows={5}
                  value={tocRawContent}
                  onChange={e => setTocRawContent(e.target.value)}
                  placeholder="ফাইল আপলোড করলে লেখা এখানে স্বয়ংক্রিয়ভাবে চলে আসবে, অথবা ম্যানুয়ালি পেস্ট করতে পারেন..."
                  className="w-full border border-slate-200 rounded-xl p-3 text-xs bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1B365D]"
                />
              </div>

              <button
                type="button"
                onClick={handleRunTocOrganizer}
                disabled={(!tocRawContent.trim() && !tocAttachment) || isTocLoading}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-[#1B365D] hover:from-indigo-700 hover:to-[#152b4a] disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
              >
                {isTocLoading ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin text-amber-300" />
                    <span>এআই ফাইল বিশ্লেষণ ও ক্লাস ভাগ করছে...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>এআই দিয়ে সাজান ও {tocProposedClasses}টি ক্লাসে ভাগ করুন</span>
                  </>
                )}
              </button>

              {/* TOC Results Display & Save Button */}
              {tocResult && (
                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> প্রস্তাবিত সিলেবাস ও লেকচার ডিস্ট্রিবিউশন
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(tocResult);
                        setCopiedToc(true);
                        setTimeout(() => setCopiedToc(false), 2000);
                      }}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                    >
                      {copiedToc ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedToc ? 'কপি হয়েছে' : 'কপি করুন'}</span>
                    </button>
                  </div>
                  <div className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto font-sans">
                    {tocResult}
                  </div>

                  {/* Direct Save to Course Content Button */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <button
                      type="button"
                      onClick={handleDirectSaveToc}
                      disabled={isSavingToc}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
                    >
                      {isSavingToc ? (
                        <>
                          <Sparkles className="w-4 h-4 animate-spin" />
                          <span>সিস্টেম ডেটাবেজে সেভ হচ্ছে...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>📥 এই সিলেবাস সরাসরি সিস্টেমে সেভ করুন (Save to Course Content)</span>
                        </>
                      )}
                    </button>

                    {tocSavedSuccess && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 text-xs text-emerald-900 font-semibold flex items-center justify-between">
                        <span>✓ {tocSavedSuccess}</span>
                        {onNavigate && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsOpen(false);
                              onNavigate('content');
                            }}
                            className="underline text-emerald-700 font-bold ml-2"
                          >
                            দেখুন →
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ROUTINE AUDIT */}
          {activeTab === 'audit' && !showSettings && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/70">
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-xs">
                <div className="flex items-center gap-2 text-slate-800 font-bold text-xs">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <span>দৈনিক রুটিন অডিট ও হেলথ চেক ({dailyDate})</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  এআই স্বয়ংক্রিয়ভাবে আজকের রুটিনের সব পিরিয়ড ও শিক্ষক অ্যাসাইনমেন্ট স্ক্যান করে সম্ভাব্য কোনো ঘাটতি, মিসিং টপিক বা স্ট্যান্ডবাই ঘাটতি চিহ্নিত করবে।
                </p>

                <button
                  type="button"
                  onClick={handleRunQuickAudit}
                  className="w-full py-2.5 rounded-xl bg-[#1B365D] hover:bg-[#152b4a] text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>আজকের রুটিনের পূর্ণাঙ্গ অডিট রিপোর্ট নিন</span>
                </button>
              </div>

              {/* Quick Jump Buttons to tabs */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-xs">
                <span className="text-[11px] font-bold text-slate-700 block uppercase tracking-wide">
                  সংশ্লিষ্ট ম্যানেজমেন্টে দ্রুত যান:
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onNavigate && onNavigate('daily')}
                    className="p-2.5 rounded-lg border border-slate-200 hover:bg-sky-50 text-slate-800 font-medium text-left flex items-center justify-between"
                  >
                    <span>Daily Routine</span>
                    <span className="text-sky-600">→</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate && onNavigate('content')}
                    className="p-2.5 rounded-lg border border-slate-200 hover:bg-sky-50 text-slate-800 font-medium text-left flex items-center justify-between"
                  >
                    <span>Content & TOC</span>
                    <span className="text-sky-600">→</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate && onNavigate('teachers')}
                    className="p-2.5 rounded-lg border border-slate-200 hover:bg-sky-50 text-slate-800 font-medium text-left flex items-center justify-between"
                  >
                    <span>Teacher Availability</span>
                    <span className="text-sky-600">→</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate && onNavigate('distribution')}
                    className="p-2.5 rounded-lg border border-slate-200 hover:bg-sky-50 text-slate-800 font-medium text-left flex items-center justify-between"
                  >
                    <span>Class Distribution</span>
                    <span className="text-sky-600">→</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Footer bar */}
          <div className="bg-slate-100 border-t border-slate-200 px-4 py-2 flex items-center justify-between text-[11px] text-slate-500">
            <span>বিদ্যাবাড়ী একাডেমি • এআই অ্যাকশন ও ডেটা চেঞ্জ সক্রিয়</span>
            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              className="text-indigo-600 hover:underline font-semibold"
            >
              {savedKey ? 'API Key কনফিগারড' : 'API Key সেট করুন'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
