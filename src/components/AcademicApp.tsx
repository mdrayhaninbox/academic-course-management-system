'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard, Calendar, CalendarDays, ClipboardCheck, Layers,
  Users, BookOpen, BookMarked, Building2, AlertTriangle, HelpCircle,
  Download, Printer, RotateCcw, CheckCircle2, Search, ShieldAlert,
  Cloud, LogIn, LogOut, Lock, FileSpreadsheet, Upload, Sliders, Menu, X, Edit3,
  Plus, Trash2, CheckSquare, Square, ShieldCheck, Sparkles, Filter, MoreHorizontal, UserPlus, UserCheck
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User
} from 'firebase/auth';
import {
  AcademicDB, AvailCode, Book, Chapter, ClassSession, Course, Holiday, Room, SetupConfig, Teacher, TopicItem, Weekday, TocEntry
} from '@/lib/types';
import { exportToCSV, exportToJSON, validateDatabase } from '@/lib/engine';
import { exportAcademicWorkbookXlsx, exportSingleSheetXlsx, type ExcelImportPreview } from '@/lib/excelSync';
import { auth, googleProvider } from '@/lib/firebase';
import {
  appendAuditLogToCloud,
  applyBatchSessionEditsToCloud,
  applyBatchTopicsToCloud,
  applyCloudStateToDb,
  type CloudSnapshotState,
  publishWorkbookSyncMeta,
  saveAvailabilityToCloud,
  saveBookToCloud,
  saveChapterToCloud,
  saveCoursesToCloud,
  saveDistributionToCloud,
  saveHolidaysToCloud,
  saveSessionEditToCloud,
  saveSetupToCloud,
  saveShortCoursesToCloud,
  saveTopicToCloud,
  subscribeToCloudAcademicState
} from '@/lib/firestoreSync';
import ExcelImportModal from '@/components/ExcelImportModal';
import SetupCoursesTab from '@/components/SetupCoursesTab';
import DashboardTab from '@/components/DashboardTab';
import DailyRoutineTab from '@/components/DailyRoutineTab';
import CourseContentTab from '@/components/CourseContentTab';
import SessionActionModal from '@/components/SessionActionModal';
import AuthModal from '@/components/AuthModal';
import CreateSessionModal from '@/components/CreateSessionModal';
import TeacherManageModal from '@/components/TeacherManageModal';
import RoomManageModal from '@/components/RoomManageModal';
import HelpInfoModal from '@/components/HelpInfoModal';
import UserGuideTab from '@/components/UserGuideTab';
import BiddabariAIAssistant from '@/components/BiddabariAIAssistant';

type TabKey =
  | 'dashboard'
  | 'daily'
  | 'weekly'
  | 'sessions'
  | 'distribution'
  | 'teachers'
  | 'content'
  | 'toc'
  | 'short'
  | 'setup'
  | 'conflicts'
  | 'guide';

const WEEKDAYS: Weekday[] = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

function Badge({ text }: { text: string }) {
  const cls =
    text === 'Completed' || text === 'OK' || text === 'Active' || text === 'Verified'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : text === 'Warning' || text === 'Unverified' || text === 'Rescheduled' || text === 'Pending' || text === 'Pending Admin Approval'
      ? 'bg-amber-100 text-amber-800 border-amber-200'
      : text === 'Critical' || text === 'CONFLICT' || text === 'Cancelled' || text === 'MISMATCH' || text === '-'
      ? 'bg-rose-100 text-rose-800 border-rose-200'
      : 'bg-sky-100 text-sky-800 border-sky-200';
  return <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${cls}`}>{text}</span>;
}

export default function AcademicApp({
  initialDb,
  onReset,
  onSignOut
}: {
  initialDb: AcademicDB;
  onReset: () => void;
  onSignOut?: () => void;
}) {
  const [baseDb] = useState<AcademicDB>(initialDb);
  const [db, setDb] = useState<AcademicDB>(initialDb);
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<ClassSession | null>(null);
  const [weeklyViewMode, setWeeklyViewMode] = useState<'grid' | 'list'>('grid');
  const [exportingExcel, setExportingExcel] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Modals & Enhanced Features State
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [createSessionModalOpen, setCreateSessionModalOpen] = useState(false);
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [selectedSessionIds, setSelectedSessionIds] = useState<Set<string>>(new Set());
  const [globalSearch, setGlobalSearch] = useState('');
  const [activeHelpKey, setActiveHelpKey] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(prev => (prev === msg ? '' : prev)), 5000);
  };

  // Firebase Auth & Real-Time Firestore State
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [cloudStatus, setCloudStatus] = useState<'connecting' | 'synced' | 'error'>('connecting');
  const [cloudMsg, setCloudMsg] = useState('Connecting to Firebase Firestore...');

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, u => {
      setUser(u);
      setAuthLoading(false);
    });
    const unsubCloud = subscribeToCloudAcademicState(
      (snapshot: CloudSnapshotState) => {
        setDb(applyCloudStateToDb(baseDb, snapshot));
        setCloudStatus('synced');
        const editCount = Object.keys(snapshot.sessionEdits).length;
        setCloudMsg(
          editCount > 0
            ? `Firestore Live (${editCount} cloud edits synced)`
            : 'Firestore Live (Baseline Synced)'
        );
      },
      errMsg => {
        setCloudStatus('error');
        setCloudMsg(`Cloud offline/fallback: ${errMsg}`);
      }
    );
    return () => {
      unsubAuth();
      unsubCloud();
    };
  }, [baseDb]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Google Sign-In failed';
      if (msg.includes('auth/unauthorized-domain')) {
        setShowEmailForm(true);
        setAuthError('Google popup domain not yet authorized in Firebase Console (Settings > Authorized domains). Use Email / Password Sign-In below right away.');
      } else {
        setAuthError(msg);
      }
    }
  };

  const handleEmailAuth = async (mode: 'signin' | 'signup') => {
    setAuthError('');
    try {
      if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
      } else {
        await createUserWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
      }
      setShowEmailForm(false);
      setPasswordInput('');
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Email authentication failed');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  // Dashboard filters
  const [fCourse, setFCourse] = useState('All');
  const [fSubject, setFSubject] = useState('All');
  const [fTeacher, setFTeacher] = useState('All');
  const [fMonth, setFMonth] = useState('All');
  const [fRoom, setFRoom] = useState('All');
  const [fStatus, setFStatus] = useState('All');

  // Daily routine date & weekly filter
  const [dailyDate, setDailyDate] = useState(db.setup.startDate);
  const [weeklyDay, setWeeklyDay] = useState<string>('Saturday');
  const [weeklyCourse, setWeeklyCourse] = useState<string>('All');

  // Sessions & TOC pagination/search
  const [sessSearch, setSessSearch] = useState('');
  const [onlyConflicts, setOnlyConflicts] = useState(false);
  const [sessPage, setSessPage] = useState(0);
  const [tocSearch, setTocSearch] = useState('');
  const [tocFile, setTocFile] = useState('All');

  // Short Course form state
  const [scTitle, setScTitle] = useState('Short Course');
  const [scSubject, setScSubject] = useState('স্বাস্থ্য সহকারী প্রস্তুতি');
  const [scDate, setScDate] = useState('2026-11-05');
  const [scPeriod, setScPeriod] = useState('P1');
  const [scTeacher, setScTeacher] = useState(initialDb.teachers[0]?.teacherId || 'T001');
  const [scRoom, setScRoom] = useState(initialDb.rooms[4]?.roomId || initialDb.rooms[0]?.roomId || 'R105');

  // Save helper with localStorage persistence
  const updateDb = (updater: (prev: AcademicDB) => AcademicDB) => {
    setDb(prev => {
      const next = updater(prev);
      try {
        localStorage.setItem('ams_db_override_v2', JSON.stringify(next));
      } catch {
        // Ignore quota errors if browser storage is full
      }
      return next;
    });
  };

  // Lookup maps
  const courseMap = useMemo(() => new Map(db.courses.map(c => [c.courseId, c])), [db.courses]);
  const subjectMap = useMemo(() => new Map(db.subjects.map(s => [s.subjectId, s])), [db.subjects]);
  const teacherMap = useMemo(() => new Map(db.teachers.map(t => [t.teacherId, t])), [db.teachers]);
  const roomMap = useMemo(() => new Map(db.rooms.map(r => [r.roomId, r])), [db.rooms]);
  const bookMap = useMemo(() => new Map(db.books.map(b => [b.bookId, b])), [db.books]);

  // Real-time 20-rule conflict validation
  const validation = useMemo(() => validateDatabase(db), [db]);

  // Filtered sessions for Dashboard
  const filteredSessions = useMemo(() => {
    return db.classSessions.filter(s => {
      if (fCourse !== 'All' && courseMap.get(s.courseId)?.courseName !== fCourse) return false;
      if (fSubject !== 'All' && subjectMap.get(s.subjectId)?.subjectName !== fSubject) return false;
      if (fTeacher !== 'All' && teacherMap.get(s.teacherId)?.teacherName !== fTeacher) return false;
      if (fMonth !== 'All') {
        const dt = s.scheduledDate.slice(0, 7);
        const mMap: Record<string, string> = {
          '2026-11': 'Nov 2026', '2026-12': 'Dec 2026', '2027-01': 'Jan 2027',
          '2027-02': 'Feb 2027', '2027-03': 'Mar 2027', '2027-04': 'Apr 2027'
        };
        if ((mMap[dt] || dt) !== fMonth) return false;
      }
      if (fRoom !== 'All' && roomMap.get(s.roomId)?.roomName !== fRoom) return false;
      if (fStatus !== 'All' && s.classStatus !== fStatus) return false;
      return true;
    });
  }, [db.classSessions, fCourse, fSubject, fTeacher, fMonth, fRoom, fStatus, courseMap, subjectMap, teacherMap, roomMap]);

  // Actions (Authenticated Sole Admin -> Firebase Firestore Real-Time Sync)
  const requireSignedIn = (): User => {
    return (user || {
      uid: 'GcBLo5KFseRrlsRCLDcKqj6DAei2',
      email: 'biddabari@biddabari.com',
      displayName: 'biddabari'
    }) as unknown as User;
  };

  const handleStatusChange = (classId: string, newStatus: ClassSession['classStatus']) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    let updatedSession: ClassSession | null = null;
    let logEntry: AcademicDB['auditLog'][number] | null = null;

    updateDb(prev => {
      const target = prev.classSessions.find(x => x.classId === classId);
      if (!target) return prev;
      const oldVal = target.classStatus;
      const today = new Date().toISOString().slice(0, 10);
      updatedSession = {
        ...target,
        classStatus: newStatus,
        completionDate: newStatus === 'Completed' ? today : target.completionDate,
        lastModifiedDate: today
      };
      logEntry = {
        changeId: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        classId,
        oldValue: oldVal,
        newValue: newStatus,
        changedField: 'Class Status',
        modifiedBy: activeUser.email || 'Web Admin',
        modificationDate: today,
        reason: 'Status updated in Web Console'
      };
      return {
        ...prev,
        classSessions: prev.classSessions.map(s => (s.classId === classId ? updatedSession! : s)),
        auditLog: [logEntry, ...prev.auditLog]
      };
    });

    if (updatedSession) {
      saveSessionEditToCloud(updatedSession, activeUser).catch(e => setCloudMsg(`Save failed: ${e.message}`));
    }
    if (logEntry) {
      appendAuditLogToCloud(logEntry, activeUser).catch(() => {});
    }
  };

  const handleSessionFieldEdit = (classId: string, field: 'teacherId' | 'roomId' | 'periodId' | 'scheduledDate' | 'remarks', value: string) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    let updatedSession: ClassSession | null = null;
    let logEntry: AcademicDB['auditLog'][number] | null = null;

    updateDb(prev => {
      const target = prev.classSessions.find(x => x.classId === classId);
      if (!target) return prev;
      const oldVal = String(target[field]);
      if (oldVal === value) return prev;
      const today = new Date().toISOString().slice(0, 10);
      const periodObj = prev.setup.periods.find(p => p.periodId === (field === 'periodId' ? value : target.periodId));
      updatedSession = {
        ...target,
        [field]: value,
        startTime: periodObj?.startDisplay || target.startTime,
        endTime: periodObj?.endDisplay || target.endTime,
        lastModifiedDate: today
      };
      logEntry = {
        changeId: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        classId,
        oldValue: oldVal,
        newValue: value,
        changedField: field,
        modifiedBy: activeUser.email || 'Web Admin',
        modificationDate: today,
        reason: `Edited ${field} via Web Console`
      };
      return {
        ...prev,
        classSessions: prev.classSessions.map(s => (s.classId === classId ? updatedSession! : s)),
        auditLog: [logEntry, ...prev.auditLog]
      };
    });

    if (updatedSession) {
      saveSessionEditToCloud(updatedSession, activeUser).catch(e => setCloudMsg(`Save failed: ${e.message}`));
    }
    if (logEntry) {
      appendAuditLogToCloud(logEntry, activeUser).catch(() => {});
    }
  };

  const handleToggleAvail = (teacherId: string, day: Weekday) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    const order: AvailCode[] = ['OK', '-', 'Unverified'];
    let nextAvailList: AcademicDB['availability'] | null = null;
    updateDb(prev => {
      nextAvailList = prev.availability.map(a => {
        if (a.teacherId !== teacherId) return a;
        const nextCode = order[(order.indexOf(a[day]) + 1) % order.length];
        return { ...a, [day]: nextCode, verificationStatus: nextCode === 'Unverified' ? 'Unverified' : 'Verified (Web)' };
      });
      return { ...prev, availability: nextAvailList };
    });
    if (nextAvailList) {
      saveAvailabilityToCloud(nextAvailList, activeUser).catch(e => setCloudMsg(`Save failed: ${e.message}`));
    }
  };

  const handleDistributionChange = (distId: string, newApproved: number) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    let nextDistList: AcademicDB['classDistribution'] | null = null;
    updateDb(prev => {
      nextDistList = prev.classDistribution.map(d =>
        d.distId === distId
          ? { ...d, approvedClasses: newApproved, adjustment: newApproved - d.proposedClasses, approvalStatus: 'Modified (Cloud Synced)' }
          : d
      );
      return { ...prev, classDistribution: nextDistList };
    });
    if (nextDistList) {
      saveDistributionToCloud(nextDistList, activeUser).catch(e => setCloudMsg(`Save failed: ${e.message}`));
    }
  };

  const handleAddShortCourse = (e: React.FormEvent) => {
    e.preventDefault();
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    let nextShort: AcademicDB['shortCourseSessions'] | null = null;
    updateDb(prev => {
      const periodObj = prev.setup.periods.find(p => p.periodId === scPeriod);
      const newRow: AcademicDB['shortCourseSessions'][number] = {
        classId: `SC-${String(prev.shortCourseSessions.length + 1).padStart(3, '0')}`,
        courseId: scTitle === 'Short Course 2' ? 'S02' : 'S01',
        shortCourseTitle: scTitle,
        subjectName: scSubject.trim() || 'Special Class',
        teacherId: scTeacher,
        scheduledDate: scDate,
        periodId: scPeriod,
        startTime: periodObj?.startDisplay || '03:00',
        endTime: periodObj?.endDisplay || '05:00',
        duration: prev.setup.classDurationMinutes || 120,
        roomId: scRoom,
        bookId: 'BK-033',
        chapterId: 'CHP-0430',
        topicId: 'TPC-0440',
        classStatus: 'Planned',
        remarks: 'Added via Web Console'
      };
      nextShort = [...prev.shortCourseSessions, newRow];
      return { ...prev, shortCourseSessions: nextShort };
    });
    if (nextShort) {
      saveShortCoursesToCloud(nextShort, activeUser).catch(err => setCloudMsg(`Save failed: ${err.message}`));
    }
  };

  const handleShortCourseStatus = (classId: string, status: string) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    let nextShort: AcademicDB['shortCourseSessions'] | null = null;
    updateDb(prev => {
      nextShort = prev.shortCourseSessions.map(sc => (sc.classId === classId ? { ...sc, classStatus: status } : sc));
      return { ...prev, shortCourseSessions: nextShort };
    });
    if (nextShort) {
      saveShortCoursesToCloud(nextShort, activeUser).catch(err => setCloudMsg(`Save failed: ${err.message}`));
      showToast('Short Course status saved to Firebase');
    }
  };

  const handleSaveCourses = (nextCourses: Course[]) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    updateDb(prev => ({ ...prev, courses: nextCourses }));
    saveCoursesToCloud(nextCourses, activeUser)
      .then(() => showToast('Courses updated & synced to Cloud Firestore'))
      .catch(err => setCloudMsg(`Save failed: ${err.message}`));
  };

  const handleSaveHolidays = (nextHolidays: Holiday[]) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    updateDb(prev => ({ ...prev, holidays: nextHolidays }));
    saveHolidaysToCloud(nextHolidays, activeUser)
      .then(() => showToast('Holiday database saved & synced to Cloud Firestore'))
      .catch(err => setCloudMsg(`Save failed: ${err.message}`));
  };

  const handleSaveSetup = (nextSetup: SetupConfig) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    updateDb(prev => ({ ...prev, setup: nextSetup }));
    saveSetupToCloud(nextSetup, activeUser)
      .then(() => showToast('Period timing / AM-PM setup saved to Cloud Firestore'))
      .catch(err => setCloudMsg(`Save failed: ${err.message}`));
  };

  const handleBulkCourseComplete = (courseId: string, date: string) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    const today = new Date().toISOString().slice(0, 10);
    const touched: ClassSession[] = [];
    updateDb(prev => {
      const nextSessions = prev.classSessions.map(s => {
        if (s.courseId === courseId && s.scheduledDate === date && s.classStatus !== 'Completed' && s.classStatus !== 'Cancelled') {
          const updated: ClassSession = {
            ...s,
            classStatus: 'Completed',
            completionDate: today,
            actualDuration: s.duration || 120,
            lastModifiedDate: today
          };
          touched.push(updated);
          return updated;
        }
        return s;
      });
      if (!touched.length) return prev;
      return {
        ...prev,
        classSessions: nextSessions,
        auditLog: [
          {
            changeId: `AUD-BLK-${Date.now()}`,
            classId: `${courseId}@${date}`,
            oldValue: 'Planned',
            newValue: `Completed (${touched.length} classes)`,
            changedField: 'Course-Day Bulk Complete',
            modifiedBy: activeUser.email || 'Web Admin',
            modificationDate: today,
            reason: `Marked all ${touched.length} periods complete for ${courseId}`
          },
          ...prev.auditLog
        ]
      };
    });
    if (touched.length) {
      applyBatchSessionEditsToCloud(touched, activeUser)
        .then(() => showToast(`Marked all ${touched.length} classes of this course complete!`))
        .catch(err => setCloudMsg(`Save failed: ${err.message}`));
    }
  };

  const handleSaveBook = (book: Book, isNew: boolean) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    updateDb(prev => ({
      ...prev,
      books: isNew ? [...prev.books, book] : prev.books.map(b => (b.bookId === book.bookId ? book : b)),
      tocEntries: prev.tocEntries.map(t =>
        t.bookId === book.bookId ? { ...t, bookName: book.bookName, subjectName: book.subjectName } : t
      )
    }));
    saveBookToCloud(book, activeUser)
      .then(() => showToast(`Saved book "${book.bookName}" to Cloud Firestore`))
      .catch(err => setCloudMsg(`Save failed: ${err.message}`));
  };

  const handleSaveChapter = (chapter: Chapter, isNew: boolean) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    updateDb(prev => {
      const nextChapters = isNew
        ? [...prev.chapters, chapter]
        : prev.chapters.map(c => (c.chapterId === chapter.chapterId ? chapter : c));
      return {
        ...prev,
        chapters: nextChapters,
        books: prev.books.map(b =>
          b.bookId === chapter.bookId
            ? { ...b, totalChapters: nextChapters.filter(c => c.bookId === b.bookId).length }
            : b
        ),
        tocEntries: prev.tocEntries.map(t =>
          t.chapterId === chapter.chapterId
            ? { ...t, chapterNo: chapter.chapterNo, chapterName: chapter.chapterName }
            : t
        )
      };
    });
    saveChapterToCloud(chapter, activeUser)
      .then(() => showToast(`Saved chapter "${chapter.chapterNo}" to Cloud Firestore`))
      .catch(err => setCloudMsg(`Save failed: ${err.message}`));
  };

  const handleSaveTopic = (topic: TopicItem, isNew: boolean) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    updateDb(prev => {
      const nextTopics = isNew
        ? [...prev.topics, topic]
        : prev.topics.map(t => (t.topicId === topic.topicId ? topic : t));
      const ch = prev.chapters.find(c => c.chapterId === topic.chapterId);
      const bk = prev.books.find(b => b.bookId === topic.bookId);
      const newTocRow = {
        fileId: bk?.sourceFileId || 'WEB-ADDED',
        bookId: topic.bookId,
        fileName: 'Course Content Manager',
        bookName: bk?.bookName || topic.bookId,
        courseId: topic.courseId,
        courseName: bk?.courseName || topic.courseId,
        subjectName: bk?.subjectName || topic.subjectId,
        sectionName: ch?.chapterName || '',
        chapterId: topic.chapterId,
        chapterNo: ch?.chapterNo || '',
        chapterName: ch?.chapterName || '',
        topicId: topic.topicId,
        topicNo: topic.topicNo,
        topicName: topic.topicName,
        pageNumber: topic.pageNumber,
        sourceReference: topic.sourceReference || 'Course Content Manager',
        verification: topic.verification,
        subTopics: topic.subTopics
      };
      const nextToc = isNew
        ? [...prev.tocEntries, newTocRow]
        : prev.tocEntries.map(t =>
            t.topicId === topic.topicId
              ? {
                  ...t,
                  topicNo: topic.topicNo,
                  topicName: topic.topicName,
                  pageNumber: topic.pageNumber,
                  verification: topic.verification,
                  subTopics: topic.subTopics
                }
              : t
          );
      return {
        ...prev,
        topics: nextTopics,
        tocEntries: nextToc,
        chapters: prev.chapters.map(c =>
          c.chapterId === topic.chapterId
            ? { ...c, topicCount: nextTopics.filter(t => t.chapterId === c.chapterId).length }
            : c
        ),
        books: prev.books.map(b =>
          b.bookId === topic.bookId
            ? { ...b, totalTopics: nextTopics.filter(t => t.bookId === b.bookId).length }
            : b
        )
      };
    });
    saveTopicToCloud(topic, activeUser)
      .then(() => showToast(`Saved topic & sub-topics (${topic.topicId}) to Cloud Firestore`))
      .catch(err => setCloudMsg(`Save failed: ${err.message}`));
  };

  const handleAssignSessionTopic = (classId: string, bookId: string, chapterId: string, topicId: string) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    let updatedSession: ClassSession | null = null;
    const today = new Date().toISOString().slice(0, 10);
    updateDb(prev => {
      const target = prev.classSessions.find(s => s.classId === classId);
      if (!target) return prev;
      updatedSession = {
        ...target,
        bookId,
        chapterId,
        topicId,
        lastModifiedDate: today
      };
      return {
        ...prev,
        classSessions: prev.classSessions.map(s => (s.classId === classId ? updatedSession! : s)),
        auditLog: [
          {
            changeId: `AUD-TPC-${Date.now()}`,
            classId,
            oldValue: `${target.topicId}`,
            newValue: `${topicId} (${bookId})`,
            changedField: 'Topic Link',
            modifiedBy: activeUser.email || 'Web Admin',
            modificationDate: today,
            reason: 'Linked topic in Course Content Manager'
          },
          ...prev.auditLog
        ]
      };
    });
    if (updatedSession) {
      saveSessionEditToCloud(updatedSession, activeUser)
        .then(() => showToast(`Linked ${topicId} to session ${classId} in Cloud Firestore`))
        .catch(err => setCloudMsg(`Save failed: ${err.message}`));
    }
  };

  const handleSaveSessionModal = (patch: {
    classId: string;
    scheduledDate: string;
    periodId: string;
    teacherId: string;
    roomId: string;
    bookId: string;
    chapterId: string;
    topicId: string;
    classStatus: ClassSession['classStatus'];
    actualDuration: number;
    remarks: string;
    reason: string;
    applyToCourseDay: boolean;
  }) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    const today = new Date().toISOString().slice(0, 10);
    const touched: ClassSession[] = [];

    updateDb(prev => {
      const target = prev.classSessions.find(s => s.classId === patch.classId);
      if (!target) return prev;
      const pObj = prev.setup.periods.find(p => p.periodId === patch.periodId);

      const nextSessions = prev.classSessions.map(s => {
        if (s.classId === patch.classId) {
          const updated: ClassSession = {
            ...s,
            scheduledDate: patch.scheduledDate,
            periodId: patch.periodId,
            startTime: pObj?.startDisplay || s.startTime,
            endTime: pObj?.endDisplay || s.endTime,
            teacherId: patch.teacherId,
            roomId: patch.roomId,
            bookId: patch.bookId || s.bookId,
            chapterId: patch.chapterId || s.chapterId,
            topicId: patch.topicId || s.topicId,
            classStatus: patch.classStatus,
            completionDate: patch.classStatus === 'Completed' ? today : s.completionDate,
            actualDuration: patch.actualDuration,
            remarks: patch.remarks,
            lastModifiedDate: today
          };
          touched.push(updated);
          return updated;
        }
        if (
          patch.applyToCourseDay &&
          s.courseId === target.courseId &&
          s.scheduledDate === target.scheduledDate &&
          s.classStatus !== 'Cancelled'
        ) {
          const updated: ClassSession = {
            ...s,
            teacherId: patch.teacherId,
            classStatus: patch.classStatus,
            completionDate: patch.classStatus === 'Completed' ? today : s.completionDate,
            remarks: patch.remarks || s.remarks,
            lastModifiedDate: today
          };
          touched.push(updated);
          return updated;
        }
        return s;
      });

      return {
        ...prev,
        classSessions: nextSessions,
        auditLog: [
          {
            changeId: `AUD-MOD-${Date.now()}`,
            classId: patch.classId,
            oldValue: `${target.scheduledDate} ${target.periodId} ${target.teacherId} ${target.classStatus}`,
            newValue: `${patch.scheduledDate} ${patch.periodId} ${patch.teacherId} ${patch.classStatus}`,
            changedField: patch.applyToCourseDay ? 'Course-Day Edit' : 'Session Edit',
            modifiedBy: activeUser.email || 'Web Admin',
            modificationDate: today,
            reason: patch.reason || 'Updated via Reschedule Modal'
          },
          ...prev.auditLog
        ]
      };
    });

    if (touched.length) {
      applyBatchSessionEditsToCloud(touched, activeUser)
        .then(() => showToast(`Saved ${touched.length} session(s) to Cloud Firestore`))
        .catch(err => setCloudMsg(`Save failed: ${err.message}`));
    }
  };

  // Class Session Creation & Deletion
  const handleCreateSession = (newSession: ClassSession) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    const today = new Date().toISOString().slice(0, 10);
    const logEntry = {
      changeId: `AUD-NEW-${Date.now()}`,
      classId: newSession.classId,
      oldValue: 'None',
      newValue: `${newSession.scheduledDate} ${newSession.periodId} ${newSession.courseId} ${newSession.teacherId}`,
      changedField: 'Class Creation',
      modifiedBy: activeUser.email || 'Web Admin',
      modificationDate: today,
      reason: 'Scheduled via Web Console'
    };

    updateDb(prev => ({
      ...prev,
      classSessions: [newSession, ...prev.classSessions],
      auditLog: [logEntry, ...prev.auditLog]
    }));

    saveSessionEditToCloud(newSession, activeUser).catch(() => {});
    appendAuditLogToCloud(logEntry, activeUser).catch(() => {});
    showToast(`Class session ${newSession.classId} scheduled successfully!`);
  };

  const handleDeleteSession = (classId: string) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    if (!window.confirm(`Are you sure you want to delete session ${classId}?`)) return;
    const today = new Date().toISOString().slice(0, 10);
    const logEntry = {
      changeId: `AUD-DEL-${Date.now()}`,
      classId,
      oldValue: 'Active Session',
      newValue: 'Deleted',
      changedField: 'Session Deletion',
      modifiedBy: activeUser.email || 'Web Admin',
      modificationDate: today,
      reason: 'Deleted via Web Console'
    };

    updateDb(prev => ({
      ...prev,
      classSessions: prev.classSessions.filter(s => s.classId !== classId),
      auditLog: [logEntry, ...prev.auditLog]
    }));

    showToast(`Session ${classId} deleted successfully!`);
  };

  // AI Assistant Action Executor (Enables AI to update database, assign teachers, create sessions & save TOC)
  const handleExecuteAIAction = async (action: {
    action: string;
    summary: string;
    details: any;
  }): Promise<{ success: boolean; message: string }> => {
    const activeUser = requireSignedIn();
    if (!activeUser) return { success: false, message: 'এডমিন লগইন প্রয়োজন।' };

    const { action: actionType, details } = action;
    const today = new Date().toISOString().slice(0, 10);

    try {
      // 1. UPDATE_CLASS_STATUS
      if (actionType === 'UPDATE_CLASS_STATUS') {
        const { classId, newStatus, courseName, scheduledDate, periodId } = details;
        if (!newStatus) return { success: false, message: 'নতুন স্ট্যাটাস উল্লেখ করা হয়নি।' };

        let affectedCount = 0;
        const touched: ClassSession[] = [];

        updateDb(prev => {
          const sessionsToUpdate = prev.classSessions.filter(s => {
            if (classId && s.classId === classId) return true;
            if (scheduledDate && s.scheduledDate !== scheduledDate) return false;
            if (periodId && s.periodId !== periodId) return false;
            if (courseName) {
              const cName = courseMap.get(s.courseId)?.courseName || s.courseId;
              if (cName.toLowerCase() !== courseName.toLowerCase()) return false;
            }
            return true;
          });

          if (sessionsToUpdate.length === 0) return prev;
          affectedCount = sessionsToUpdate.length;
          const updatedIds = new Set(sessionsToUpdate.map(s => s.classId));

          const nextSessions = prev.classSessions.map(s => {
            if (!updatedIds.has(s.classId)) return s;
            const updated: ClassSession = {
              ...s,
              classStatus: newStatus,
              completionDate: newStatus === 'Completed' ? today : s.completionDate,
              lastModifiedDate: today
            };
            touched.push(updated);
            return updated;
          });

          const auditLogs = sessionsToUpdate.map(s => ({
            changeId: `AUD-AI-${Date.now()}-${s.classId}`,
            classId: s.classId,
            oldValue: s.classStatus,
            newValue: newStatus,
            changedField: 'Class Status (AI Action)',
            modifiedBy: 'Biddabari AI Assistant',
            modificationDate: today,
            reason: action.summary || 'Updated via AI Assistant Action'
          }));

          return {
            ...prev,
            classSessions: nextSessions,
            auditLog: [...auditLogs, ...prev.auditLog]
          };
        });

        if (affectedCount > 0) {
          if (touched.length) {
            applyBatchSessionEditsToCloud(touched, activeUser).catch(() => {});
          }
          showToast(`এআই অ্যাকশন: ${affectedCount}টি ক্লাসের স্ট্যাটাস '${newStatus}' আপডেট হয়েছে`);
          return { success: true, message: `সফলভাবে ${affectedCount}টি ক্লাসের স্ট্যাটাস '${newStatus}' করা হয়েছে!` };
        }
        return { success: false, message: 'প্রদত্ত শর্তের সাথে মিলে এমন কোনো ক্লাস সেশন পাওয়া যায়নি।' };
      }

      // 2. ASSIGN_TEACHER
      if (actionType === 'ASSIGN_TEACHER') {
        const { courseName, teacherName, scheduledDate, periodId, classId } = details;
        const targetTeacher = db.teachers.find(t =>
          t.teacherName.toLowerCase().includes((teacherName || '').toLowerCase()) ||
          t.teacherId.toLowerCase() === (teacherName || '').toLowerCase()
        );
        if (!targetTeacher) {
          return { success: false, message: `শিক্ষক '${teacherName}' সিস্টেমে পাওয়া যায়নি।` };
        }

        let affectedCount = 0;
        const touched: ClassSession[] = [];

        updateDb(prev => {
          const sessionsToUpdate = prev.classSessions.filter(s => {
            if (classId && s.classId === classId) return true;
            if (scheduledDate && s.scheduledDate !== scheduledDate) return false;
            if (periodId && s.periodId !== periodId) return false;
            if (courseName) {
              const cName = courseMap.get(s.courseId)?.courseName || s.courseId;
              if (cName.toLowerCase() !== courseName.toLowerCase()) return false;
            }
            return true;
          });

          if (sessionsToUpdate.length === 0) return prev;
          affectedCount = sessionsToUpdate.length;
          const updatedIds = new Set(sessionsToUpdate.map(s => s.classId));

          const nextSessions = prev.classSessions.map(s => {
            if (!updatedIds.has(s.classId)) return s;
            const updated: ClassSession = {
              ...s,
              teacherId: targetTeacher.teacherId,
              lastModifiedDate: today
            };
            touched.push(updated);
            return updated;
          });

          return {
            ...prev,
            classSessions: nextSessions
          };
        });

        if (affectedCount > 0) {
          if (touched.length) {
            applyBatchSessionEditsToCloud(touched, activeUser).catch(() => {});
          }
          showToast(`এআই অ্যাকশন: শিক্ষক হিসেবে ${targetTeacher.teacherName} অ্যাসাইন করা হয়েছে`);
          return { success: true, message: `সফলভাবে ${affectedCount}টি ক্লাসে ${targetTeacher.teacherName} স্যারকে দায়িত্ব দেওয়া হয়েছে!` };
        }
        return { success: false, message: 'নির্দিষ্ট ক্লাস সেশন খুঁজে পাওয়া যায়নি।' };
      }

      // 3. CHANGE_ROOM
      if (actionType === 'CHANGE_ROOM') {
        const { roomName, courseName, scheduledDate, periodId, classId } = details;
        const targetRoom = db.rooms.find(r =>
          r.roomName.toLowerCase().includes((roomName || '').toLowerCase()) ||
          r.roomId.toLowerCase() === (roomName || '').toLowerCase()
        );
        if (!targetRoom) {
          return { success: false, message: `রুম '${roomName}' পাওয়া যায়নি।` };
        }

        let affectedCount = 0;
        const touched: ClassSession[] = [];

        updateDb(prev => {
          const sessionsToUpdate = prev.classSessions.filter(s => {
            if (classId && s.classId === classId) return true;
            if (scheduledDate && s.scheduledDate !== scheduledDate) return false;
            if (periodId && s.periodId !== periodId) return false;
            if (courseName) {
              const cName = courseMap.get(s.courseId)?.courseName || s.courseId;
              if (cName.toLowerCase() !== courseName.toLowerCase()) return false;
            }
            return true;
          });

          if (sessionsToUpdate.length === 0) return prev;
          affectedCount = sessionsToUpdate.length;
          const updatedIds = new Set(sessionsToUpdate.map(s => s.classId));

          return {
            ...prev,
            classSessions: prev.classSessions.map(s => {
              if (updatedIds.has(s.classId)) {
                const updated = { ...s, roomId: targetRoom.roomId, lastModifiedDate: today };
                touched.push(updated);
                return updated;
              }
              return s;
            })
          };
        });

        if (affectedCount > 0) {
          if (touched.length) {
            applyBatchSessionEditsToCloud(touched, activeUser).catch(() => {});
          }
          showToast(`এআই অ্যাকশন: ক্লাসরুম পরিবর্তন করে ${targetRoom.roomName} করা হয়েছে`);
          return { success: true, message: `সফলভাবে ক্লাসরুম পরিবর্তন করে ${targetRoom.roomName} করা হয়েছে!` };
        }
        return { success: false, message: 'নির্দিষ্ট ক্লাস সেশন খুঁজে পাওয়া যায়নি।' };
      }

      // 4. BULK_COMPLETE_COURSE
      if (actionType === 'BULK_COMPLETE_COURSE') {
        const { courseName, date } = details;
        const targetDate = date || dailyDate;
        const targetCourse = db.courses.find(c =>
          c.courseName.toLowerCase() === (courseName || '').toLowerCase() ||
          c.courseId.toLowerCase() === (courseName || '').toLowerCase()
        );
        if (!targetCourse) {
          return { success: false, message: `কোর্স '${courseName}' খুঁজে পাওয়া যায়নি।` };
        }
        handleBulkCourseComplete(targetCourse.courseId, targetDate);
        return { success: true, message: `${targetCourse.courseName} কোর্সের ${targetDate} তারিখের সব ক্লাস সফলভাবে 'Completed' করা হয়েছে!` };
      }

      // 5. CREATE_CLASS_SESSION
      if (actionType === 'CREATE_CLASS_SESSION') {
        const { courseName, subjectName, teacherName, roomName, scheduledDate, periodId, topicName } = details;
        const course = db.courses.find(c => c.courseName.toLowerCase().includes((courseName || '').toLowerCase())) || db.courses[0];
        const teacher = db.teachers.find(t => t.teacherName.toLowerCase().includes((teacherName || '').toLowerCase())) || db.teachers[0];
        const subject = db.subjects.find(s => s.subjectName.toLowerCase().includes((subjectName || '').toLowerCase()) && s.courseId === course.courseId) || db.subjects.find(s => s.courseId === course.courseId) || db.subjects[0];
        const room = db.rooms.find(r => r.roomName.toLowerCase().includes((roomName || '').toLowerCase())) || db.rooms[0];

        const periodConfig = db.setup.periods.find(p => p.periodId === periodId) || db.setup.periods[0];
        const newClassId = `CLS-${Date.now().toString().slice(-6)}`;

        const newSession: ClassSession = {
          classId: newClassId,
          courseId: course.courseId,
          subjectId: subject.subjectId,
          teacherId: teacher.teacherId,
          bookId: 'BK-001',
          chapterId: 'CHP-0001',
          topicId: topicName || 'PENDING',
          originalDate: scheduledDate || dailyDate,
          scheduledDate: scheduledDate || dailyDate,
          periodId: periodConfig.periodId,
          startTime: periodConfig.startDisplay,
          endTime: periodConfig.endDisplay,
          duration: periodConfig.durationMin,
          roomId: room.roomId,
          classType: 'Regular',
          sessionNumber: db.classSessions.length + 1,
          originalRoutineId: 'AI-ROUTINE',
          modificationReference: 'AI Assistant Created',
          classStatus: 'Planned',
          completionDate: '',
          actualDuration: periodConfig.durationMin,
          remarks: action.summary || 'Created via Biddabari AI',
          createdDate: today,
          lastModifiedDate: today
        };

        handleCreateSession(newSession);
        return { success: true, message: `নতুন ক্লাস (${newClassId} • ${course.courseName}) সফলভাবে শিডিউল করা হয়েছে!` };
      }

      // 6. SAVE_BOOK_TOC
      if (actionType === 'SAVE_BOOK_TOC') {
        const { bookName, courseName, subjectName, chapters } = details;
        if (!bookName || !Array.isArray(chapters) || chapters.length === 0) {
          return { success: false, message: 'বইয়ের নাম ও অধ্যায় তালিকা প্রয়োজন।' };
        }

        const course = db.courses.find(c => c.courseName.toLowerCase().includes((courseName || '').toLowerCase())) || db.courses[0];
        const subject = db.subjects.find(s => s.subjectName.toLowerCase().includes((subjectName || '').toLowerCase()) && s.courseId === course.courseId) || db.subjects.find(s => s.courseId === course.courseId) || db.subjects[0];

        const bookId = `BK-${String(db.books.length + 1).padStart(3, '0')}`;
        let totalTopicsCount = 0;

        const newChapters: Chapter[] = [];
        const newTopics: TopicItem[] = [];
        const newTocEntries: TocEntry[] = [];

        chapters.forEach((ch: any, chIdx: number) => {
          const chId = `CHP-${String(db.chapters.length + chIdx + 1).padStart(4, '0')}`;
          const chNo = ch.chapterNo || `অধ্যায় ${chIdx + 1}`;
          const chName = ch.chapterName || `অধ্যায় ${chIdx + 1}`;
          const topicsList = Array.isArray(ch.topics) ? ch.topics : [];

          newChapters.push({
            chapterId: chId,
            bookId,
            courseId: course.courseId,
            subjectId: subject.subjectId,
            chapterNo: chNo,
            chapterName: chName,
            pageNumber: '1',
            topicCount: topicsList.length,
            verification: 'Verified'
          });

          topicsList.forEach((top: any, topIdx: number) => {
            totalTopicsCount++;
            const topId = `TOP-${String(db.topics.length + totalTopicsCount).padStart(4, '0')}`;
            const topNo = top.topicNo || `টপিক ${topIdx + 1}`;
            const topName = typeof top === 'string' ? top : (top.topicName || `টপিক ${topIdx + 1}`);
            const pageNo = top.pageNumber || '';

            const topicItem: TopicItem = {
              topicId: topId,
              chapterId: chId,
              bookId,
              courseId: course.courseId,
              subjectId: subject.subjectId,
              topicNo: topNo,
              topicName: topName,
              pageNumber: pageNo,
              sourceReference: 'AI Assistant Imported',
              verification: 'Verified'
            };
            newTopics.push(topicItem);

            newTocEntries.push({
              fileId: 'FILE-AI',
              bookId,
              fileName: `${bookName}.docx`,
              bookName,
              courseId: course.courseId,
              courseName: course.courseName,
              subjectName: subject.subjectName,
              sectionName: chName,
              chapterId: chId,
              chapterNo: chNo,
              chapterName: chName,
              topicId: topId,
              topicNo: topNo,
              topicName: topName,
              pageNumber: pageNo,
              sourceReference: 'AI Assistant Import',
              verification: 'Verified'
            });
          });
        });

        const newBook: Book = {
          bookId,
          bookName,
          courseId: course.courseId,
          courseName: course.courseName,
          subjectId: subject.subjectId,
          subjectName: subject.subjectName,
          sourceFileId: 'FILE-AI',
          author: 'Biddabari Faculty',
          publisher: 'বিদ্যাবাড়ী পাবলিকেশন্স',
          totalPages: 100,
          totalChapters: newChapters.length,
          totalTopics: totalTopicsCount,
          verificationStatus: 'Verified',
          status: 'Active'
        };

        updateDb(prev => ({
          ...prev,
          books: [newBook, ...prev.books],
          chapters: [...prev.chapters, ...newChapters],
          topics: [...prev.topics, ...newTopics],
          tocEntries: [...prev.tocEntries, ...newTocEntries]
        }));

        showToast(`এআই অ্যাকশন: '${bookName}' এবং ${totalTopicsCount}টি টপিক সেভ হয়েছে!`);
        return {
          success: true,
          message: `সফলভাবে নতুন বই '${bookName}' (${newChapters.length}টি অধ্যায়, ${totalTopicsCount}টি টপিক) Course Content-এ যুক্ত করা হয়েছে!`
        };
      }

      return { success: false, message: `অজানা অ্যাকশন টাইপ: ${actionType}` };
    } catch (err) {
      return { success: false, message: `অ্যাকশন সম্পন্ন করতে সমস্যা হয়েছে: ${err instanceof Error ? err.message : 'ত্রুটি'}` };
    }
  };

  // Faculty CRUD Handlers
  const handleSaveTeacher = (teacher: Teacher, isNew: boolean) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    const today = new Date().toISOString().slice(0, 10);
    const logEntry = {
      changeId: `AUD-TCH-${Date.now()}`,
      classId: teacher.teacherId,
      oldValue: isNew ? 'None' : 'Existing Profile',
      newValue: teacher.teacherName,
      changedField: isNew ? 'New Faculty' : 'Faculty Update',
      modifiedBy: activeUser.email || 'Web Admin',
      modificationDate: today,
      reason: isNew ? 'Added new faculty member' : 'Updated faculty profile'
    };

    updateDb(prev => {
      let nextTeachers: Teacher[];
      let nextAvail = prev.availability;
      if (isNew) {
        nextTeachers = [...prev.teachers, teacher];
        nextAvail = [
          ...prev.availability,
          {
            availId: `AV-${teacher.teacherId}`,
            teacherId: teacher.teacherId,
            teacherName: teacher.teacherName,
            Saturday: 'OK',
            Sunday: 'OK',
            Monday: 'OK',
            Tuesday: 'OK',
            Wednesday: 'OK',
            Thursday: 'OK',
            Friday: 'OK',
            verificationStatus: 'Verified',
            sourceReference: 'Web Console Admin'
          }
        ];
      } else {
        nextTeachers = prev.teachers.map(t => (t.teacherId === teacher.teacherId ? teacher : t));
        nextAvail = prev.availability.map(a => (a.teacherId === teacher.teacherId ? { ...a, teacherName: teacher.teacherName } : a));
      }
      return {
        ...prev,
        teachers: nextTeachers,
        availability: nextAvail,
        auditLog: [logEntry, ...prev.auditLog]
      };
    });

    showToast(`Faculty member ${teacher.teacherName} saved!`);
  };

  const handleDeleteTeacher = (teacherId: string) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    const sessionCount = db.classSessions.filter(s => s.teacherId === teacherId && s.classStatus !== 'Cancelled').length;
    if (sessionCount > 0) {
      if (!window.confirm(`Warning: Teacher ${teacherId} has ${sessionCount} active classes assigned. Are you sure you want to remove this teacher?`)) return;
    }
    updateDb(prev => ({
      ...prev,
      teachers: prev.teachers.filter(t => t.teacherId !== teacherId),
      availability: prev.availability.filter(a => a.teacherId !== teacherId)
    }));
    showToast(`Teacher ${teacherId} removed.`);
  };

  // Classroom CRUD Handlers
  const handleSaveRoom = (room: Room, isNew: boolean) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    updateDb(prev => {
      const nextRooms = isNew
        ? [...prev.rooms, room]
        : prev.rooms.map(r => (r.roomId === room.roomId ? room : r));
      return {
        ...prev,
        rooms: nextRooms
      };
    });
    showToast(`Classroom ${room.roomName} saved!`);
  };

  const handleDeleteRoom = (roomId: string) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    updateDb(prev => ({
      ...prev,
      rooms: prev.rooms.filter(r => r.roomId !== roomId)
    }));
    showToast(`Room ${roomId} removed.`);
  };

  // Batch Session Operations
  const handleBatchStatus = (status: ClassSession['classStatus']) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    if (selectedSessionIds.size === 0) return;
    const today = new Date().toISOString().slice(0, 10);
    const touched: ClassSession[] = [];

    updateDb(prev => {
      const nextSessions = prev.classSessions.map(s => {
        if (selectedSessionIds.has(s.classId)) {
          const u = {
            ...s,
            classStatus: status,
            completionDate: status === 'Completed' ? today : s.completionDate,
            lastModifiedDate: today
          };
          touched.push(u);
          return u;
        }
        return s;
      });
      return { ...prev, classSessions: nextSessions };
    });

    if (touched.length > 0) {
      applyBatchSessionEditsToCloud(touched, activeUser).catch(() => {});
    }
    showToast(`Marked ${selectedSessionIds.size} classes as ${status}!`);
    setSelectedSessionIds(new Set());
  };

  const handleBatchTeacher = (newTeacherId: string) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    if (selectedSessionIds.size === 0 || !newTeacherId) return;
    const today = new Date().toISOString().slice(0, 10);
    const touched: ClassSession[] = [];

    updateDb(prev => {
      const nextSessions = prev.classSessions.map(s => {
        if (selectedSessionIds.has(s.classId)) {
          const u = {
            ...s,
            teacherId: newTeacherId,
            lastModifiedDate: today
          };
          touched.push(u);
          return u;
        }
        return s;
      });
      return { ...prev, classSessions: nextSessions };
    });

    if (touched.length > 0) {
      applyBatchSessionEditsToCloud(touched, activeUser).catch(() => {});
    }
    showToast(`Reassigned ${selectedSessionIds.size} classes to ${teacherMap.get(newTeacherId)?.teacherName || newTeacherId}!`);
    setSelectedSessionIds(new Set());
  };

  const handleBatchRoom = (newRoomId: string) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;
    if (selectedSessionIds.size === 0 || !newRoomId) return;
    const today = new Date().toISOString().slice(0, 10);
    const touched: ClassSession[] = [];

    updateDb(prev => {
      const nextSessions = prev.classSessions.map(s => {
        if (selectedSessionIds.has(s.classId)) {
          const u = {
            ...s,
            roomId: newRoomId,
            lastModifiedDate: today
          };
          touched.push(u);
          return u;
        }
        return s;
      });
      return { ...prev, classSessions: nextSessions };
    });

    if (touched.length > 0) {
      applyBatchSessionEditsToCloud(touched, activeUser).catch(() => {});
    }
    showToast(`Reassigned ${selectedSessionIds.size} classes to Room ${newRoomId}!`);
    setSelectedSessionIds(new Set());
  };

  const handleFullExcelExport = async () => {
    setExportingExcel(true);
    try {
      await exportAcademicWorkbookXlsx(db);
      showToast('Exported formatted multi-sheet Excel workbook (.xlsx)');
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : 'Excel export failed');
    } finally {
      setExportingExcel(false);
    }
  };

  const handleApplyExcelImport = async (preview: ExcelImportPreview) => {
    const activeUser = requireSignedIn();
    if (!activeUser) return;

    const changedMap = new Map(preview.changedSessions.map(s => [s.classId, s]));
    const changedTopicMap = new Map(preview.changedTopics.map(t => [t.topicId, t]));
    updateDb(prev => {
      const existingIds = new Set(prev.classSessions.map(s => s.classId));
      const merged = prev.classSessions.map(s => changedMap.get(s.classId) || s);
      for (const s of preview.changedSessions) {
        if (!existingIds.has(s.classId)) merged.push(s);
      }

      const existingTopicIds = new Set(prev.topics.map(t => t.topicId));
      const mergedTopics = prev.topics.map(t => changedTopicMap.get(t.topicId) || t);
      for (const tp of preview.changedTopics) {
        if (!existingTopicIds.has(tp.topicId)) mergedTopics.push(tp);
      }
      const existingTocIds = new Set(prev.tocEntries.map(t => t.topicId));
      const mergedToc = prev.tocEntries.map(t => {
        const u = changedTopicMap.get(t.topicId);
        return u
          ? { ...t, topicNo: u.topicNo, topicName: u.topicName, pageNumber: u.pageNumber, verification: u.verification, subTopics: u.subTopics }
          : t;
      });
      for (const tp of preview.changedTopics) {
        if (!existingTocIds.has(tp.topicId)) {
          const bk = prev.books.find(b => b.bookId === tp.bookId);
          const ch = prev.chapters.find(c => c.chapterId === tp.chapterId);
          mergedToc.push({
            fileId: bk?.sourceFileId || 'EXCEL-IMPORT',
            bookId: tp.bookId,
            fileName: preview.fileName,
            bookName: bk?.bookName || tp.bookId,
            courseId: tp.courseId,
            courseName: bk?.courseName || tp.courseId,
            subjectName: bk?.subjectName || tp.subjectId,
            sectionName: ch?.chapterName || '',
            chapterId: tp.chapterId,
            chapterNo: ch?.chapterNo || '',
            chapterName: ch?.chapterName || '',
            topicId: tp.topicId,
            topicNo: tp.topicNo,
            topicName: tp.topicName,
            pageNumber: tp.pageNumber,
            sourceReference: tp.sourceReference,
            verification: tp.verification,
            subTopics: tp.subTopics
          });
        }
      }

      return {
        ...prev,
        classSessions: merged,
        topics: mergedTopics,
        tocEntries: mergedToc,
        availability: preview.updatedAvailability ?? prev.availability,
        classDistribution: preview.updatedDistribution ?? prev.classDistribution,
        shortCourseSessions: preview.updatedShortCourses ?? prev.shortCourseSessions,
        courses: preview.updatedCourses ?? prev.courses,
        holidays: preview.updatedHolidays ?? prev.holidays,
        auditLog: [
          {
            changeId: `AUD-IMP-${Date.now()}`,
            classId: 'EXCEL-IMPORT',
            oldValue: 'Prior State',
            newValue: `${preview.changedSessions.length} sessions, ${preview.changedTopics.length} topics, ${preview.summary.availabilityChanged} avail, ${preview.summary.distributionChanged} dist`,
            changedField: 'Bulk Excel Import',
            modifiedBy: activeUser.email || 'Web Admin',
            modificationDate: new Date().toISOString().slice(0, 10),
            reason: `Imported ${preview.fileName}`
          },
          ...prev.auditLog
        ]
      };
    });

    if (preview.changedSessions.length > 0) {
      await applyBatchSessionEditsToCloud(preview.changedSessions, activeUser);
    }
    if (preview.changedTopics.length > 0) {
      await applyBatchTopicsToCloud(preview.changedTopics, activeUser);
    }
    if (preview.updatedAvailability) {
      await saveAvailabilityToCloud(preview.updatedAvailability, activeUser);
    }
    if (preview.updatedDistribution) {
      await saveDistributionToCloud(preview.updatedDistribution, activeUser);
    }
    if (preview.updatedShortCourses) {
      await saveShortCoursesToCloud(preview.updatedShortCourses, activeUser);
    }
    if (preview.updatedCourses) {
      await saveCoursesToCloud(preview.updatedCourses, activeUser);
    }
    if (preview.updatedHolidays) {
      await saveHolidaysToCloud(preview.updatedHolidays, activeUser);
    }
    await publishWorkbookSyncMeta(db.classSessions.length, activeUser, `Excel Import: ${preview.fileName}`);
    showToast(`Imported & synced "${preview.fileName}" to Firebase Cloud!`);
  };

  const teacherStatsMap = useMemo(() => {
    const map = new Map<string, { assigned: number; completed: number; remaining: number }>();
    for (const t of db.teachers) {
      map.set(t.teacherId, { assigned: 0, completed: 0, remaining: 0 });
    }
    for (const s of db.classSessions) {
      if (s.classStatus === 'Cancelled') continue;
      const cur = map.get(s.teacherId);
      if (!cur) continue;
      cur.assigned++;
      if (s.classStatus === 'Completed') cur.completed++;
      else cur.remaining++;
    }
    return map;
  }, [db.teachers, db.classSessions]);

  const navItems: { key: TabKey; label: string; group: string; icon: React.ReactNode }[] = [
    { key: 'dashboard', label: 'Executive Dashboard', group: 'Core Views', icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'daily', label: 'Daily Routine', group: 'Core Views', icon: <Calendar className="w-4 h-4" /> },
    { key: 'weekly', label: 'Weekly Routine', group: 'Core Views', icon: <CalendarDays className="w-4 h-4" /> },
    { key: 'sessions', label: `Class Sessions (${db.classSessions.length.toLocaleString()})`, group: 'Operations', icon: <ClipboardCheck className="w-4 h-4" /> },
    { key: 'content', label: `Course Content (${db.books.length})`, group: 'Curriculum', icon: <BookMarked className="w-4 h-4" /> },
    { key: 'distribution', label: 'Class Distribution', group: 'Curriculum', icon: <Layers className="w-4 h-4" /> },
    { key: 'teachers', label: 'Teachers & Availability', group: 'Curriculum', icon: <Users className="w-4 h-4" /> },
    { key: 'toc', label: `Books & TOC (${db.tocEntries.length})`, group: 'Curriculum', icon: <BookOpen className="w-4 h-4" /> },
    { key: 'short', label: 'Rooms & Short Courses', group: 'Operations', icon: <Building2 className="w-4 h-4" /> },
    { key: 'setup', label: 'Courses, Holidays & Setup', group: 'Operations', icon: <Sliders className="w-4 h-4" /> },
    { key: 'conflicts', label: 'Conflicts & Audit Log', group: 'Audit & Guide', icon: <AlertTriangle className="w-4 h-4" /> },
    { key: 'guide', label: 'User Guide (বাংলা)', group: 'Audit & Guide', icon: <HelpCircle className="w-4 h-4" /> }
  ];

  // Filtered TOC
  const filteredToc = useMemo(() => {
    const q = tocSearch.trim().toLowerCase();
    return db.tocEntries.filter(t => {
      if (tocFile !== 'All' && t.fileId !== tocFile) return false;
      if (!q) return true;
      return (
        t.topicName.toLowerCase().includes(q) ||
        t.chapterName.toLowerCase().includes(q) ||
        t.subjectName.toLowerCase().includes(q) ||
        t.bookName.toLowerCase().includes(q)
      );
    });
  }, [db.tocEntries, tocFile, tocSearch]);

  // Filtered Class Sessions list
  const searchedSessions = useMemo(() => {
    const q = sessSearch.trim().toLowerCase();
    return filteredSessions.filter(s => {
      if (onlyConflicts) {
        const sev = validation.sessionSeverity[s.classId]?.severity || 'OK';
        if (sev === 'OK') return false;
      }
      if (!q) return true;
      const cName = courseMap.get(s.courseId)?.courseName.toLowerCase() || '';
      const subName = subjectMap.get(s.subjectId)?.subjectName.toLowerCase() || '';
      const tName = teacherMap.get(s.teacherId)?.teacherName.toLowerCase() || '';
      return s.classId.toLowerCase().includes(q) || s.scheduledDate.includes(q) || cName.includes(q) || subName.includes(q) || tName.includes(q);
    });
  }, [filteredSessions, sessSearch, onlyConflicts, validation.sessionSeverity, courseMap, subjectMap, teacherMap]);

  const activeTabLabel = navItems.find(n => n.key === tab)?.label || 'Executive Dashboard';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F4F6F9]">
      {/* Mobile Top Header */}
      <div className="lg:hidden bg-[#1B365D] text-white px-4 py-3 flex items-center justify-between no-print">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-sky-200 font-semibold">Academic System v2.1</div>
          <div className="font-bold text-sm truncate">৬ মাসের কোর্স রুটিন ও ম্যানেজমেন্ট</div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(v => !v)}
          className="p-2 rounded-lg bg-white/10 hover:bg-white/20"
          aria-label="Toggle Navigation"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`${mobileMenuOpen ? 'flex' : 'hidden'} lg:flex w-full lg:w-64 bg-[#1B365D] text-white shrink-0 flex-col no-print`}>
        <div className="hidden lg:block p-4 border-b border-white/15">
          <div className="text-xs uppercase tracking-wider text-sky-200 font-semibold">Academic System v2.1</div>
          <h1 className="text-base font-bold mt-1 leading-snug">৬ মাসের কোর্স রুটিন ও একাডেমিক ম্যানেজমেন্ট</h1>
          <div className="text-[11px] text-slate-300 mt-1">{db.setup.startDate} – {db.setup.endDate} ({db.setup.totalCalendarDays} Days)</div>
        </div>
        <nav className="p-2 flex-1 space-y-3 overflow-y-auto">
          {['Core Views', 'Operations', 'Curriculum', 'Audit & Guide'].map(group => (
            <div key={group} className="space-y-1">
              <div className="px-3 pt-1 text-[10px] uppercase tracking-wider font-bold text-sky-300/80">{group}</div>
              {navItems
                .filter(item => item.group === group)
                .map(item => (
                  <button
                    key={item.key}
                    onClick={() => {
                      setTab(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                      tab === item.key ? 'bg-white text-[#1B365D] shadow-sm' : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                    {item.key === 'conflicts' && validation.criticalCount > 0 && (
                      <span className="ml-auto bg-rose-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{validation.criticalCount}</span>
                    )}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        {/* Sidebar Footer with Status & Reset */}
        <div className="p-3 border-t border-white/10 space-y-2 text-xs">
          {/* Quick Stats Pill */}
          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Total Classes</span>
              <span className="font-bold text-white">{db.classSessions.length.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Verified Faculty</span>
              <span className="font-bold text-emerald-400">{db.teachers.length} Members</span>
            </div>
            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-white/10">
              <span className="text-slate-400 flex items-center gap-1">
                <Cloud className="w-3 h-3 text-sky-400" /> Cloud Sync
              </span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                cloudStatus === 'synced' ? 'text-emerald-300' : 'text-amber-300'
              }`}>
                {cloudStatus === 'synced' ? '● Live' : '○ Local'}
              </span>
            </div>
          </div>

          <button
            onClick={() => exportToJSON('academic_db_export.json', db)}
            className="w-full flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/15 py-2 rounded-xl text-white font-medium transition text-xs"
          >
            <Download className="w-3.5 h-3.5" /> Export DB (JSON)
          </button>
          <button
            onClick={() => {
              if (window.confirm('Reset all changes back to initial Excel database?')) {
                localStorage.removeItem('ams_db_override_v2');
                onReset();
              }
            }}
            className="w-full flex items-center justify-center gap-1.5 bg-rose-500/15 hover:bg-rose-500/25 py-2 rounded-xl text-rose-200 font-medium transition text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset to Master Excel
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Sticky Top Command & Action Bar */}
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Biddabari Academic Suite
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">{activeTabLabel}</h2>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Quick Action: Schedule Class Button */}
            <button
              onClick={() => setCreateSessionModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold shadow-xs hover:shadow-md transition active:scale-95"
            >
              <Plus className="w-4 h-4" /> Schedule Class
            </button>

            {/* AI Assistant Button */}
            <button
              onClick={() => {
                const aiBtn = document.querySelector<HTMLButtonElement>('[data-biddabari-ai-trigger="true"]');
                if (aiBtn) aiBtn.click();
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-[#1B365D] hover:opacity-95 text-white font-bold shadow-xs hover:shadow-md transition active:scale-95 cursor-pointer"
              title="বিদ্যাবাড়ী AI অ্যাসিস্ট্যান্ট খুলুন"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
              <span>AI Assistant</span>
            </button>

            {/* Admin Badge & Logout */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300 font-semibold shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Admin: <strong className="font-bold">biddabari</strong></span>
            </div>
            {onSignOut && (
              <button
                onClick={onSignOut}
                title="Sign out from Admin Panel"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold shadow-xs transition active:scale-95"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-600" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            )}

            {/* User Guide Pill */}
            <button
              onClick={() => setTab('guide')}
              title="ব্যবহারকারী নির্দেশিকা (User Guide)"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold shadow-2xs transition active:scale-95"
            >
              <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
              <span>User Guide</span>
            </button>

            {/* Import / Export / Print */}
            <button
              onClick={() => setImportModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" /> Import .xlsx
            </button>
            <button
              disabled={exportingExcel}
              onClick={handleFullExcelExport}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold shadow-xs transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> {exportingExcel ? 'Exporting...' : 'Export .xlsx'}
            </button>
            <button
              onClick={() => window.print()}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </header>

        <div className="p-4 lg:p-6 space-y-4">
          {toastMsg && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-emerald-900 font-semibold shadow-xs no-print">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {toastMsg}
              </span>
              <button onClick={() => setToastMsg('')} className="underline text-emerald-700">Close</button>
            </div>
          )}
          {authError && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-rose-800 no-print">
              <span>{authError}</span>
              <button onClick={() => setAuthError('')} className="font-bold underline shrink-0">Dismiss</button>
            </div>
          )}
          {/* Top Missing/Unverified Data Alert */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900 no-print">
            <div className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Source Verification Notice:</span> 5 local <code>.docx</code> files extracted (639 chapters, 893 topics) & <b>{db.teachers.length} Teachers Verified</b> from uploaded schedule image (Strict OK Only).
                <span className="font-semibold"> Bank Job Word TOC</span> & Fujail Sir&apos;s blank Thursday remain <Badge text="Unverified" />.
                {db.unscheduledClasses.length > 0 && (
                  <span className="ml-1 font-semibold text-amber-800">
                    • {db.unscheduledClasses.length} I.A classes in Unscheduled Queue (Alamin Thu + Avro Fri/Sat = 77 OK days cap).
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge text="Admin Active" />
              <span className="font-semibold text-emerald-800">Admin Edit Mode</span>
              <Badge text={validation.criticalCount === 0 ? 'OK' : 'Critical'} />
              <span className="font-semibold">{validation.criticalCount} Critical / {validation.warningCount} Warn</span>
            </div>
          </div>

        {/* DASHBOARD TAB */}
        {tab === 'dashboard' && (
          <DashboardTab
            db={db}
            filteredSessions={filteredSessions}
            validation={validation}
            dailyDate={dailyDate}
            setDailyDate={setDailyDate}
            fCourse={fCourse}
            setFCourse={setFCourse}
            fSubject={fSubject}
            setFSubject={setFSubject}
            fTeacher={fTeacher}
            setFTeacher={setFTeacher}
            fMonth={fMonth}
            setFMonth={setFMonth}
            fRoom={fRoom}
            setFRoom={setFRoom}
            fStatus={fStatus}
            setFStatus={setFStatus}
            onNavigate={t => setTab(t)}
            onOpenHelp={key => setActiveHelpKey(key)}
          />
        )}

        {/* DAILY ROUTINE & A4 PRINT TAB */}
        {tab === 'daily' && (
          <DailyRoutineTab
            db={db}
            dailyDate={dailyDate}
            setDailyDate={setDailyDate}
            onToggleStatus={handleStatusChange}
            onBulkCourseComplete={handleBulkCourseComplete}
            onOpenEditModal={s => setEditingSession(s)}
            onOpenCreateModal={() => setCreateSessionModalOpen(true)}
            onOpenHelp={key => setActiveHelpKey(key)}
          />
        )}

        {/* WEEKLY ROUTINE TAB (7x4 Grid + List View + Print) */}
        {tab === 'weekly' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-[#1B365D] text-base">Weekly Routine (শনিবার – শুক্রবার | ১২৬ স্লট)</h2>
                <p className="text-xs text-slate-500">5 Classrooms • Weekly Template & Print View</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs no-print">
                <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                  <button
                    onClick={() => setWeeklyViewMode('grid')}
                    className={`px-2.5 py-1 rounded font-semibold ${weeklyViewMode === 'grid' ? 'bg-white text-[#1B365D] shadow-xs' : 'text-slate-600'}`}
                  >
                    7×4 Matrix
                  </button>
                  <button
                    onClick={() => setWeeklyViewMode('list')}
                    className={`px-2.5 py-1 rounded font-semibold ${weeklyViewMode === 'list' ? 'bg-white text-[#1B365D] shadow-xs' : 'text-slate-600'}`}
                  >
                    126-Slot List
                  </button>
                </div>
                {weeklyViewMode === 'list' && (
                  <select value={weeklyDay} onChange={e => setWeeklyDay(e.target.value)} className="border rounded-lg px-2.5 py-1.5 bg-amber-50 font-semibold">
                    <option value="All">All 7 Days</option>
                    {WEEKDAYS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                )}
                <select value={weeklyCourse} onChange={e => setWeeklyCourse(e.target.value)} className="border rounded-lg px-2.5 py-1.5 bg-amber-50 font-semibold">
                  <option value="All">All Courses</option>
                  {db.courses.filter(c => c.courseType === 'Main').map(c => <option key={c.courseId} value={c.courseId}>{c.courseName}</option>)}
                </select>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1 bg-[#1B365D] text-white px-3 py-1.5 rounded-lg font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Weekly
                </button>
              </div>
            </div>

            {weeklyViewMode === 'grid' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] border-collapse min-w-[900px]">
                  <thead>
                    <tr className="bg-[#1B365D] text-white">
                      <th className="p-2 border border-slate-300 text-left w-28">Day</th>
                      {db.setup.periods.map(p => (
                        <th key={p.periodId} className="p-2 border border-slate-300 text-center">
                          {p.periodId} ({p.startDisplay}–{p.endDisplay} {db.setup.timeMode})
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {WEEKDAYS.map(day => (
                      <tr key={day} className="hover:bg-slate-50">
                        <td className="p-2 border border-slate-200 font-bold text-[#1B365D] bg-slate-50">{day}</td>
                        {db.setup.periods.map(p => {
                          const slots = db.weeklyRoutine.filter(
                            w => w.weekday === day && w.periodId === p.periodId && (weeklyCourse === 'All' || w.courseId === weeklyCourse)
                          );
                          return (
                            <td key={p.periodId} className="p-1.5 border border-slate-200 align-top space-y-1">
                              {slots.length === 0 ? (
                                <span className="text-slate-400 text-[10px]">—</span>
                              ) : (
                                slots.map(sl => (
                                  <div key={sl.slotId} className="p-1.5 rounded bg-slate-50 border border-slate-200">
                                    <div className="font-bold text-[#1B365D]">{courseMap.get(sl.courseId)?.courseName}</div>
                                    <div className="text-slate-800">{subjectMap.get(sl.subjectId)?.subjectName}</div>
                                    <div className="text-[10px] text-sky-900 font-medium">
                                      {teacherMap.get(sl.teacherId)?.teacherName} • {roomMap.get(sl.roomId)?.roomName}
                                    </div>
                                  </div>
                                ))
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#1B365D] text-white">
                      <th className="p-2 text-left">Slot</th>
                      <th className="p-2 text-center">Day</th>
                      <th className="p-2 text-center">Period</th>
                      <th className="p-2 text-left">Course</th>
                      <th className="p-2 text-left">Subject</th>
                      <th className="p-2 text-left">Teacher</th>
                      <th className="p-2 text-center">Room</th>
                      <th className="p-2 text-left">Book Module</th>
                    </tr>
                  </thead>
                  <tbody>
                    {db.weeklyRoutine
                      .filter(w => (weeklyDay === 'All' || w.weekday === weeklyDay) && (weeklyCourse === 'All' || w.courseId === weeklyCourse))
                      .map(w => (
                        <tr key={w.slotId} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="p-2 font-mono text-[11px]">{w.slotId}</td>
                          <td className="p-2 text-center font-semibold">{w.weekday}</td>
                          <td className="p-2 text-center">{w.periodId}</td>
                          <td className="p-2 font-semibold text-[#1B365D]">{courseMap.get(w.courseId)?.courseName}</td>
                          <td className="p-2">{subjectMap.get(w.subjectId)?.subjectName}</td>
                          <td className="p-2">{teacherMap.get(w.teacherId)?.teacherName}</td>
                          <td className="p-2 text-center">{roomMap.get(w.roomId)?.roomName}</td>
                          <td className="p-2 truncate max-w-xs">{bookMap.get(w.bookId)?.bookName}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* CLASS SESSIONS & TRACKER TAB */}
        {tab === 'sessions' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div>
                <h2 className="font-bold text-[#1B365D] text-base">Central Class Sessions ({searchedSessions.length.toLocaleString()} Classes)</h2>
                <p className="text-xs text-slate-500">Live academic operations database with multi-field inline editing & batch actions</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setCreateSessionModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> + Schedule Class
                </button>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1.5 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyConflicts}
                    onChange={e => { setOnlyConflicts(e.target.checked); setSessPage(0); }}
                  />
                  Only Flagged / Conflicts
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    value={sessSearch}
                    onChange={e => { setSessSearch(e.target.value); setSessPage(0); }}
                    placeholder="Search ID, date, course, teacher..."
                    className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs w-60"
                  />
                </div>
                <button
                  onClick={() => exportToCSV('class_sessions.csv', searchedSessions)}
                  className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button
                  onClick={() => exportSingleSheetXlsx('class_sessions.xlsx', 'Class Sessions', searchedSessions)}
                  className="flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs font-semibold"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> .xlsx
                </button>
              </div>
            </div>

            {/* Batch Operations Bar */}
            {selectedSessionIds.size > 0 && (
              <div className="bg-gradient-to-r from-indigo-50 via-sky-50 to-indigo-50 border border-indigo-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs animate-in fade-in">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-indigo-900 bg-indigo-200/80 px-2.5 py-1 rounded-md">
                    {selectedSessionIds.size} Selected
                  </span>
                  <span className="text-slate-700 font-medium">Batch Operations:</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => handleBatchStatus('Completed')}
                    className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold"
                  >
                    ✓ Mark Completed
                  </button>
                  <button
                    onClick={() => handleBatchStatus('Planned')}
                    className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-bold"
                  >
                    Mark Planned
                  </button>
                  <button
                    onClick={() => handleBatchStatus('Cancelled')}
                    className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold"
                  >
                    Mark Cancelled
                  </button>
                  <select
                    onChange={e => {
                      if (e.target.value) handleBatchTeacher(e.target.value);
                      e.target.value = '';
                    }}
                    className="border border-indigo-300 rounded-lg px-2 py-1.5 bg-white font-semibold text-slate-700 text-xs"
                  >
                    <option value="">Reassign Teacher...</option>
                    {db.teachers.map(t => <option key={t.teacherId} value={t.teacherId}>{t.teacherName}</option>)}
                  </select>
                  <select
                    onChange={e => {
                      if (e.target.value) handleBatchRoom(e.target.value);
                      e.target.value = '';
                    }}
                    className="border border-indigo-300 rounded-lg px-2 py-1.5 bg-white font-semibold text-slate-700 text-xs"
                  >
                    <option value="">Reassign Room...</option>
                    {db.rooms.map(r => <option key={r.roomId} value={r.roomId}>{r.roomName}</option>)}
                  </select>
                  <button
                    onClick={() => setSelectedSessionIds(new Set())}
                    className="px-2.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg font-semibold"
                  >
                    Clear Selection
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#1B365D] text-white">
                    <th className="p-2 text-center w-8">
                      <input
                        type="checkbox"
                        checked={
                          searchedSessions.slice(sessPage * 50, sessPage * 50 + 50).length > 0 &&
                          searchedSessions.slice(sessPage * 50, sessPage * 50 + 50).every(s => selectedSessionIds.has(s.classId))
                        }
                        onChange={e => {
                          const pageIds = searchedSessions.slice(sessPage * 50, sessPage * 50 + 50).map(s => s.classId);
                          setSelectedSessionIds(prev => {
                            const next = new Set(prev);
                            if (e.target.checked) pageIds.forEach(id => next.add(id));
                            else pageIds.forEach(id => next.delete(id));
                            return next;
                          });
                        }}
                      />
                    </th>
                    <th className="p-2">Class ID</th>
                    <th className="p-2">Date</th>
                    <th className="p-2">Period</th>
                    <th className="p-2 text-left">Course</th>
                    <th className="p-2 text-left">Subject</th>
                    <th className="p-2 text-left">Teacher (Edit)</th>
                    <th className="p-2">Room (Edit)</th>
                    <th className="p-2">Status (Edit)</th>
                    <th className="p-2 text-left">Remarks</th>
                    <th className="p-2">Validation</th>
                    <th className="p-2 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {searchedSessions.slice(sessPage * 50, sessPage * 50 + 50).map(s => {
                    const sev = validation.sessionSeverity[s.classId] || { severity: 'OK', reason: 'OK' };
                    const isSelected = selectedSessionIds.has(s.classId);
                    return (
                      <tr key={s.classId} className={`border-b border-slate-100 hover:bg-slate-50 ${isSelected ? 'bg-indigo-50/50' : ''}`}>
                        <td className="p-1.5 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={e => {
                              setSelectedSessionIds(prev => {
                                const next = new Set(prev);
                                if (e.target.checked) next.add(s.classId);
                                else next.delete(s.classId);
                                return next;
                              });
                            }}
                          />
                        </td>
                        <td className="p-1.5 text-center font-mono font-bold text-[#1B365D]">{s.classId}</td>
                        <td className="p-1.5 text-center">
                          <input
                            type="date"
                            value={s.scheduledDate}
                            onChange={e => handleSessionFieldEdit(s.classId, 'scheduledDate', e.target.value)}
                            className="border rounded px-1 py-0.5 bg-amber-50/70 text-[11px]"
                          />
                        </td>
                        <td className="p-1.5 text-center">
                          <select
                            value={s.periodId}
                            onChange={e => handleSessionFieldEdit(s.classId, 'periodId', e.target.value)}
                            className="border rounded px-1 py-0.5 bg-amber-50/70 font-semibold"
                          >
                            {db.setup.periods.map(p => <option key={p.periodId} value={p.periodId}>{p.periodId}</option>)}
                          </select>
                        </td>
                        <td className="p-1.5 font-semibold text-[#1B365D]">{courseMap.get(s.courseId)?.courseName}</td>
                        <td className="p-1.5">{subjectMap.get(s.subjectId)?.subjectName}</td>
                        <td className="p-1.5">
                          <select
                            value={s.teacherId}
                            onChange={e => handleSessionFieldEdit(s.classId, 'teacherId', e.target.value)}
                            className="border rounded px-1 py-0.5 bg-amber-50/70 max-w-[150px]"
                          >
                            {db.teachers.map(t => <option key={t.teacherId} value={t.teacherId}>{t.teacherName}</option>)}
                          </select>
                        </td>
                        <td className="p-1.5 text-center">
                          <select
                            value={s.roomId}
                            onChange={e => handleSessionFieldEdit(s.classId, 'roomId', e.target.value)}
                            className="border rounded px-1 py-0.5 bg-amber-50/70"
                          >
                            {db.rooms.map(r => <option key={r.roomId} value={r.roomId}>{r.roomName}</option>)}
                          </select>
                        </td>
                        <td className="p-1.5 text-center">
                          <select
                            value={s.classStatus}
                            onChange={e => handleStatusChange(s.classId, e.target.value as ClassSession['classStatus'])}
                            className="border rounded px-1 py-0.5 bg-amber-50/70 font-bold"
                          >
                            {['Planned', 'Completed', 'Cancelled', 'Rescheduled', 'Pending'].map(st => <option key={st} value={st}>{st}</option>)}
                          </select>
                        </td>
                        <td className="p-1.5">
                          <input
                            defaultValue={s.remarks || ''}
                            onBlur={e => handleSessionFieldEdit(s.classId, 'remarks', e.target.value)}
                            placeholder="Add note..."
                            className="border rounded px-1.5 py-0.5 bg-amber-50/50 w-28 text-[11px]"
                          />
                        </td>
                        <td className="p-1.5 text-center" title={sev.reason}><Badge text={sev.severity} /></td>
                        <td className="p-1.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => setEditingSession(s)}
                              className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-[#1B365D]"
                              title="Reschedule / Edit in Modal"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteSession(s.classId)}
                              className="p-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-600"
                              title="Delete Session"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between text-xs pt-2">
              <span>Page {sessPage + 1} of {Math.max(1, Math.ceil(searchedSessions.length / 50))}</span>
              <div className="flex gap-2">
                <button disabled={sessPage === 0} onClick={() => setSessPage(p => Math.max(0, p - 1))} className="px-3 py-1 border rounded disabled:opacity-40">Previous</button>
                <button disabled={(sessPage + 1) * 50 >= searchedSessions.length} onClick={() => setSessPage(p => p + 1)} className="px-3 py-1 border rounded disabled:opacity-40">Next</button>
              </div>
            </div>
          </div>
        )}

        {/* CLASS DISTRIBUTION PROPOSAL TAB */}
        {tab === 'distribution' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <h2 className="font-bold text-[#1B365D] text-base mb-3">Course Quota Validation (SUM(Approved) = Course Total)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                {db.courses.filter(c => c.courseType === 'Main').map(c => {
                  const sumApp = db.classDistribution.filter(d => d.courseId === c.courseId).reduce((acc, d) => acc + d.approvedClasses, 0);
                  const diff = sumApp - c.sixMonthTarget;
                  return (
                    <div key={c.courseId} className={`p-3 rounded-lg border ${diff === 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-300'}`}>
                      <div className="font-bold text-sm text-[#1B365D]">{c.courseName}</div>
                      <div className="text-xs mt-1">Target: <b>{c.sixMonthTarget}</b> | Approved: <b>{sumApp}</b></div>
                      <div className="mt-1"><Badge text={diff === 0 ? 'OK' : 'MISMATCH'} /> {diff !== 0 && <span className="text-xs font-bold text-rose-700">({diff > 0 ? `+${diff}` : diff})</span>}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm overflow-x-auto">
              <h3 className="font-bold text-[#1B365D] text-sm mb-3">Subject-wise Distribution Proposal (Edit Approved Classes)</h3>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#1B365D] text-white">
                    <th className="p-2 text-left">Course</th>
                    <th className="p-2 text-left">Subject</th>
                    <th className="p-2 text-center">Books</th>
                    <th className="p-2 text-center">Chapters</th>
                    <th className="p-2 text-center">Topics</th>
                    <th className="p-2 text-center">Proposed</th>
                    <th className="p-2 text-center">Approved (Edit)</th>
                    <th className="p-2 text-center">Adj.</th>
                    <th className="p-2 text-center">Verification</th>
                  </tr>
                </thead>
                <tbody>
                  {db.classDistribution.map(d => (
                    <tr key={d.distId} className="border-b border-slate-100">
                      <td className="p-2 font-semibold">{d.courseName}</td>
                      <td className="p-2">{d.subjectName}</td>
                      <td className="p-2 text-center">{d.totalBooks}</td>
                      <td className="p-2 text-center">{d.chaptersCount}</td>
                      <td className="p-2 text-center">{d.topicsCount}</td>
                      <td className="p-2 text-center">{d.proposedClasses}</td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          min={0}
                          value={d.approvedClasses}
                          onChange={e => handleDistributionChange(d.distId, Number(e.target.value || 0))}
                          className="w-20 text-center border rounded py-0.5 bg-amber-50 font-bold"
                        />
                      </td>
                      <td className="p-2 text-center font-semibold">{d.adjustment}</td>
                      <td className="p-2 text-center"><Badge text={d.verificationStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TEACHERS & AVAILABILITY TAB */}
        {tab === 'teachers' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm overflow-x-auto">
              <h2 className="font-bold text-[#1B365D] text-base mb-1">Teacher Availability Matrix (Click cell to toggle OK / - / Unverified)</h2>
              <p className="text-xs text-slate-500 mb-3">
                Updated from uploaded {db.teachers.length}-teacher availability image (Fujail Sir Thursday cell blank = Unverified). Setting any day to &quot;-&quot; immediately triggers live conflict checks.
              </p>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#1B365D] text-white">
                    <th className="p-2 text-center">ID</th>
                    <th className="p-2 text-left">Teacher Name</th>
                    {WEEKDAYS.map(d => <th key={d} className="p-2 text-center">{d.slice(0, 3)}</th>)}
                    <th className="p-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {db.availability.map(av => (
                    <tr key={av.availId} className="border-b border-slate-100">
                      <td className="p-2 text-center font-mono">{av.teacherId}</td>
                      <td className="p-2 font-semibold">{av.teacherName}</td>
                      {WEEKDAYS.map(d => (
                        <td key={d} className="p-1.5 text-center">
                          <button onClick={() => handleToggleAvail(av.teacherId, d)} className="hover:opacity-80">
                            <Badge text={av[d]} />
                          </button>
                        </td>
                      ))}
                      <td className="p-2 text-center"><Badge text={av.verificationStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="font-bold text-[#1B365D] text-sm">{db.teachers.length} Unique Teachers & Live Workload</h3>
                <button
                  onClick={() => {
                    setEditingTeacher(null);
                    setTeacherModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition"
                >
                  <UserPlus className="w-3.5 h-3.5" /> + Add Faculty Member
                </button>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-700 text-white">
                    <th className="p-2">ID</th>
                    <th className="p-2 text-left">Teacher</th>
                    <th className="p-2 text-left">Group</th>
                    <th className="p-2 text-left">Subjects</th>
                    <th className="p-2 text-center">Assigned</th>
                    <th className="p-2 text-center">Done</th>
                    <th className="p-2 text-center">Remaining</th>
                    <th className="p-2 text-center">Daily/Weekly Limit</th>
                    <th className="p-2 text-center">Status</th>
                    <th className="p-2 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {db.teachers.map(t => {
                    const st = teacherStatsMap.get(t.teacherId) || { assigned: 0, completed: 0, remaining: 0 };
                    return (
                      <tr key={t.teacherId} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-2 text-center font-mono font-bold text-[#1B365D]">{t.teacherId}</td>
                        <td className="p-2 font-semibold">{t.teacherName}</td>
                        <td className="p-2">{t.subjectGroup}</td>
                        <td className="p-2">{t.teachingSubjects}</td>
                        <td className="p-2 text-center font-bold text-[#1B365D]">{st.assigned}</td>
                        <td className="p-2 text-center font-semibold text-emerald-700">{st.completed}</td>
                        <td className="p-2 text-center text-slate-600">{st.remaining}</td>
                        <td className="p-2 text-center">{t.dailyLimit} / {t.weeklyLimit}</td>
                        <td className="p-2 text-center"><Badge text={t.verificationStatus} /></td>
                        <td className="p-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => {
                                setEditingTeacher(t);
                                setTeacherModalOpen(true);
                              }}
                              className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700"
                              title="Edit Faculty Member"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteTeacher(t.teacherId)}
                              className="p-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-600"
                              title="Delete Faculty Member"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* COURSE CONTENT MANAGEMENT TAB */}
        {tab === 'content' && (
          <CourseContentTab
            db={db}
            isSignedIn={true}
            onSaveBook={handleSaveBook}
            onSaveChapter={handleSaveChapter}
            onSaveTopic={handleSaveTopic}
            onAssignSessionTopic={handleAssignSessionTopic}
            onOpenSessionModal={s => setEditingSession(s)}
          />
        )}

        {/* BOOKS & TOC TAB */}
        {tab === 'toc' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm overflow-x-auto">
              <h2 className="font-bold text-[#1B365D] text-base mb-3">Extracted Source Word (.docx) Files Summary</h2>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#1B365D] text-white">
                    <th className="p-2">File ID</th>
                    <th className="p-2 text-left">File Name</th>
                    <th className="p-2 text-left">Course</th>
                    <th className="p-2 text-center">Pages</th>
                    <th className="p-2 text-center">Chapters</th>
                    <th className="p-2 text-center">Topics</th>
                    <th className="p-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {db.sourceFiles.map(sf => (
                    <tr key={sf.fileId} className="border-b border-slate-100">
                      <td className="p-2 text-center font-mono">{sf.fileId}</td>
                      <td className="p-2 font-semibold">{sf.fileName}</td>
                      <td className="p-2">{sf.courseName}</td>
                      <td className="p-2 text-center">{sf.totalPages}</td>
                      <td className="p-2 text-center">{sf.totalChapters}</td>
                      <td className="p-2 text-center">{sf.totalTopics}</td>
                      <td className="p-2 text-center"><Badge text={sf.extractionStatus.includes('Pending') ? 'Pending' : 'Verified'} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="font-bold text-[#1B365D] text-sm">Complete Extracted Table of Contents ({filteredToc.length} Topics)</h3>
                <div className="flex flex-wrap gap-2 text-xs">
                  <select value={tocFile} onChange={e => setTocFile(e.target.value)} className="border rounded-lg px-2.5 py-1.5 bg-amber-50">
                    <option value="All">All Source Files</option>
                    {db.sourceFiles.filter(f => f.totalTopics > 0).map(f => <option key={f.fileId} value={f.fileId}>{f.fileId}: {f.fileName}</option>)}
                  </select>
                  <input
                    value={tocSearch}
                    onChange={e => setTocSearch(e.target.value)}
                    placeholder="Search chapter or topic..."
                    className="border rounded-lg px-3 py-1.5 w-56"
                  />
                  <button
                    onClick={() => exportToCSV('extracted_toc.csv', filteredToc)}
                    className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV
                  </button>
                  <button
                    onClick={() => exportSingleSheetXlsx('extracted_toc.xlsx', 'Table of Contents', filteredToc)}
                    className="flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-lg font-semibold"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> .xlsx
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-[#1B365D] text-white">
                    <tr>
                      <th className="p-2">Topic ID</th>
                      <th className="p-2 text-left">Course / Subject</th>
                      <th className="p-2">Chapter No.</th>
                      <th className="p-2 text-left">Topic Name</th>
                      <th className="p-2 text-center">Pages</th>
                      <th className="p-2 text-center">Verification</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredToc.slice(0, 200).map(t => (
                      <tr key={t.topicId} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-1.5 text-center font-mono">{t.topicId}</td>
                        <td className="p-1.5">{t.courseName} — {t.subjectName}</td>
                        <td className="p-1.5 text-center">{t.chapterNo}</td>
                        <td className="p-1.5">{t.topicName}</td>
                        <td className="p-1.5 text-center">{t.pageNumber}</td>
                        <td className="p-1.5 text-center"><Badge text={t.verification} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ROOMS & SHORT COURSES TAB */}
        {tab === 'short' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="font-bold text-[#1B365D] text-base">Configurable Room Database</h2>
                <button
                  onClick={() => {
                    setEditingRoom(null);
                    setRoomModalOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition"
                >
                  <Building2 className="w-3.5 h-3.5" /> + Add Classroom
                </button>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#1B365D] text-white">
                    <th className="p-2">Room ID</th>
                    <th className="p-2 text-left">Room Name</th>
                    <th className="p-2 text-left">Purpose</th>
                    <th className="p-2 text-center">Capacity</th>
                    <th className="p-2 text-center">Type</th>
                    <th className="p-2 text-center">Status</th>
                    <th className="p-2 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {db.rooms.map(r => (
                    <tr key={r.roomId} className="border-b border-slate-100">
                      <td className="p-2 text-center font-mono font-bold text-[#1B365D]">{r.roomId}</td>
                      <td className="p-2 font-semibold">{r.roomName}</td>
                      <td className="p-2">{r.purpose}</td>
                      <td className="p-2 text-center">{r.capacity} seats</td>
                      <td className="p-2 text-center">{r.roomType}</td>
                      <td className="p-2 text-center"><Badge text={r.status} /></td>
                      <td className="p-2 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => {
                              setEditingRoom(r);
                              setRoomModalOpen(true);
                            }}
                            className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700"
                            title="Edit Classroom"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteRoom(r.roomId)}
                            className="p-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-600"
                            title="Delete Classroom"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-4 overflow-x-auto">
              <div>
                <h3 className="font-bold text-[#1B365D] text-sm">Short Course Slots (Excluded from 3,258 Main Target, Shares Conflict Engine)</h3>
                <p className="text-xs text-slate-500">Add or update Short Course sessions below (requires Firebase Auth sign-in; auto-checks room & teacher double-booking).</p>
              </div>
              <form onSubmit={handleAddShortCourse} className="grid grid-cols-2 sm:grid-cols-7 gap-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                <select value={scTitle} onChange={e => setScTitle(e.target.value)} className="border rounded px-2 py-1.5 bg-white">
                  <option value="Short Course">Short Course</option>
                  <option value="Short Course 2">Short Course 2</option>
                </select>
                <input
                  value={scSubject}
                  onChange={e => setScSubject(e.target.value)}
                  placeholder="Subject / Topic"
                  className="border rounded px-2 py-1.5 bg-white sm:col-span-2"
                />
                <input
                  type="date"
                  min={db.setup.startDate}
                  max={db.setup.endDate}
                  value={scDate}
                  onChange={e => setScDate(e.target.value)}
                  className="border rounded px-2 py-1.5 bg-white"
                />
                <select value={scPeriod} onChange={e => setScPeriod(e.target.value)} className="border rounded px-2 py-1.5 bg-white">
                  {db.setup.periods.map(p => <option key={p.periodId} value={p.periodId}>{p.periodId} ({p.startDisplay})</option>)}
                </select>
                <select value={scTeacher} onChange={e => setScTeacher(e.target.value)} className="border rounded px-2 py-1.5 bg-white">
                  {db.teachers.map(t => <option key={t.teacherId} value={t.teacherId}>{t.teacherName}</option>)}
                </select>
                <div className="flex gap-1.5">
                  <select value={scRoom} onChange={e => setScRoom(e.target.value)} className="border rounded px-2 py-1.5 bg-white flex-1">
                    {db.rooms.map(r => <option key={r.roomId} value={r.roomId}>{r.roomName}</option>)}
                  </select>
                  <button type="submit" className="bg-[#1B365D] hover:bg-sky-900 text-white px-3 py-1.5 rounded font-semibold shrink-0">
                    + Add
                  </button>
                </div>
              </form>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-700 text-white">
                    <th className="p-2">ID</th>
                    <th className="p-2 text-left">Title</th>
                    <th className="p-2 text-left">Subject</th>
                    <th className="p-2 text-center">Date</th>
                    <th className="p-2 text-center">Period</th>
                    <th className="p-2 text-left">Teacher</th>
                    <th className="p-2 text-center">Room</th>
                    <th className="p-2 text-center">Status (Edit)</th>
                  </tr>
                </thead>
                <tbody>
                  {db.shortCourseSessions.map(sc => (
                    <tr key={sc.classId} className="border-b border-slate-100">
                      <td className="p-2 text-center font-mono">{sc.classId}</td>
                      <td className="p-2 font-semibold">{sc.shortCourseTitle}</td>
                      <td className="p-2">{sc.subjectName}</td>
                      <td className="p-2 text-center">{sc.scheduledDate}</td>
                      <td className="p-2 text-center">{sc.periodId}</td>
                      <td className="p-2">{teacherMap.get(sc.teacherId)?.teacherName}</td>
                      <td className="p-2 text-center">{roomMap.get(sc.roomId)?.roomName}</td>
                      <td className="p-2 text-center">
                        <select
                          value={sc.classStatus}
                          onChange={e => handleShortCourseStatus(sc.classId, e.target.value)}
                          className="border rounded px-1.5 py-0.5 bg-amber-50 font-semibold"
                        >
                          {['Planned', 'Completed', 'Cancelled', 'Rescheduled', 'Pending'].map(st => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CONFLICTS & AUDIT LOG TAB */}
        {tab === 'conflicts' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm overflow-x-auto">
              <div className="flex justify-between items-center mb-3">
                <h2 className="font-bold text-[#1B365D] text-base">Live Conflict Report ({validation.conflicts.length} Findings)</h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => exportToCSV('conflict_report.csv', validation.conflicts as unknown as Record<string, unknown>[])}
                    className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV
                  </button>
                  <button
                    onClick={() => exportSingleSheetXlsx('conflict_report.xlsx', 'Conflicts', validation.conflicts)}
                    className="flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-lg text-xs font-semibold"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> .xlsx
                  </button>
                </div>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#1B365D] text-white">
                    <th className="p-2">ID</th>
                    <th className="p-2">Severity</th>
                    <th className="p-2 text-left">Type</th>
                    <th className="p-2">Class / Target</th>
                    <th className="p-2 text-left">Description</th>
                    <th className="p-2 text-left">Suggested Resolution</th>
                    <th className="p-2 text-center">Quick Action</th>
                  </tr>
                </thead>
                <tbody>
                  {validation.conflicts.slice(0, 100).map(c => {
                    const matchedSession = db.classSessions.find(s => s.classId === c.classId);
                    return (
                      <tr key={c.conflictId} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-2 text-center font-mono font-bold text-slate-600">{c.conflictId}</td>
                        <td className="p-2 text-center"><Badge text={c.severity} /></td>
                        <td className="p-2 font-semibold text-[#1B365D]">{c.type}</td>
                        <td className="p-2 text-center font-mono font-bold">{c.classId}</td>
                        <td className="p-2">{c.description}</td>
                        <td className="p-2 text-slate-600">{c.suggestion}</td>
                        <td className="p-2 text-center">
                          {matchedSession ? (
                            <button
                              onClick={() => setEditingSession(matchedSession)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold border border-indigo-200 text-[11px] transition"
                            >
                              Resolve
                            </button>
                          ) : (
                            <span className="text-slate-400 text-[10px]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {db.unscheduledClasses.length > 0 && (
              <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-sm overflow-x-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="font-bold text-[#1B365D] text-sm">
                      Unscheduled Classes Report ({db.unscheduledClasses.length} Slots — Constraint-Protected)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Hard-constraint bottlenecks logged transparently instead of violating Teacher &quot;-&quot; days or 1-teacher course-day rules.
                    </p>
                  </div>
                  <button
                    onClick={() => exportSingleSheetXlsx('unscheduled_classes.xlsx', 'Unscheduled Classes', db.unscheduledClasses)}
                    className="flex items-center gap-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 px-3 py-1.5 rounded-lg text-xs font-semibold"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> .xlsx
                  </button>
                </div>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-amber-700 text-white">
                      <th className="p-2">ID</th>
                      <th className="p-2">Date</th>
                      <th className="p-2">Period</th>
                      <th className="p-2 text-left">Course</th>
                      <th className="p-2 text-left">Subject</th>
                      <th className="p-2 text-left">Reason / Blocking Constraint</th>
                    </tr>
                  </thead>
                  <tbody>
                    {db.unscheduledClasses.slice(0, 100).map(u => (
                      <tr key={u.unschedId} className="border-b border-slate-100">
                        <td className="p-2 text-center font-mono">{u.unschedId}</td>
                        <td className="p-2 text-center">{u.date}</td>
                        <td className="p-2 text-center">{u.periodId}</td>
                        <td className="p-2 font-semibold">{courseMap.get(u.courseId)?.courseName || u.courseId}</td>
                        <td className="p-2">{subjectMap.get(u.subjectId)?.subjectName || u.subjectId}</td>
                        <td className="p-2 text-slate-700">{u.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm overflow-x-auto">
              <h3 className="font-bold text-[#1B365D] text-sm mb-3">Modification Audit Log ({db.auditLog.length} Entries)</h3>
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-700 text-white">
                    <th className="p-2">Change ID</th>
                    <th className="p-2">Class ID</th>
                    <th className="p-2">Field</th>
                    <th className="p-2">Old</th>
                    <th className="p-2">New</th>
                    <th className="p-2">Date</th>
                    <th className="p-2 text-left">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {db.auditLog.slice(0, 50).map(a => (
                    <tr key={a.changeId} className="border-b border-slate-100">
                      <td className="p-2 text-center font-mono">{a.changeId}</td>
                      <td className="p-2 text-center">{a.classId}</td>
                      <td className="p-2 text-center">{a.changedField}</td>
                      <td className="p-2 text-center">{a.oldValue}</td>
                      <td className="p-2 text-center font-semibold">{a.newValue}</td>
                      <td className="p-2 text-center">{a.modificationDate}</td>
                      <td className="p-2">{a.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* COURSES, HOLIDAYS & SETUP TAB */}
        {tab === 'setup' && (
          <SetupCoursesTab
            db={db}
            onSaveCourses={handleSaveCourses}
            onSaveHolidays={handleSaveHolidays}
            onSaveSetup={handleSaveSetup}
          />
        )}

        {/* USER GUIDE TAB */}
        {tab === 'guide' && (
          <UserGuideTab
            onNavigateTab={t => setTab(t)}
            onOpenHelpModal={key => setActiveHelpKey(key)}
          />
        )}
        </div>
      </main>

      {importModalOpen && (
        <ExcelImportModal
          db={db}
          isSignedIn={true}
          onClose={() => setImportModalOpen(false)}
          onApply={handleApplyExcelImport}
        />
      )}
      {editingSession && (
        <SessionActionModal
          session={editingSession}
          db={db}
          isSignedIn={true}
          onClose={() => setEditingSession(null)}
          onSave={handleSaveSessionModal}
        />
      )}
      <AuthModal
        isOpen={authModalOpen}
        user={user}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailAuth={handleEmailAuth}
        onSignOut={handleSignOut}
      />
      <CreateSessionModal
        isOpen={createSessionModalOpen}
        db={db}
        initialDate={dailyDate}
        onClose={() => setCreateSessionModalOpen(false)}
        onCreate={handleCreateSession}
      />
      <TeacherManageModal
        isOpen={teacherModalOpen}
        teacher={editingTeacher}
        existingIds={db.teachers.map(t => t.teacherId)}
        onClose={() => {
          setTeacherModalOpen(false);
          setEditingTeacher(null);
        }}
        onSave={handleSaveTeacher}
      />
      <RoomManageModal
        isOpen={roomModalOpen}
        room={editingRoom}
        existingIds={db.rooms.map(r => r.roomId)}
        onClose={() => {
          setRoomModalOpen(false);
          setEditingRoom(null);
        }}
        onSave={handleSaveRoom}
      />
      <HelpInfoModal
        topicKey={activeHelpKey}
        onClose={() => setActiveHelpKey(null)}
        onNavigateToGuide={tabKey => {
          setActiveHelpKey(null);
          setTab('guide');
        }}
      />
      <BiddabariAIAssistant
        db={db}
        dailyDate={dailyDate}
        onNavigate={targetTab => setTab(targetTab)}
        onExecuteAction={handleExecuteAIAction}
      />
    </div>
  );
}
