'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen, Calendar, Check, CheckCircle2, ChevronDown, ChevronRight,
  Clock, Edit3, FileSpreadsheet, FolderPlus, Layers, Link2, Lock,
  Plus, Printer, Search, Trash2, UserCheck, Users, X
} from 'lucide-react';
import {
  AcademicDB,
  Book,
  Chapter,
  ClassSession,
  SubTopic,
  TopicItem
} from '@/lib/types';
import { exportSingleSheetXlsx } from '@/lib/excelSync';

const WEEKDAY_BN_SHORT: Record<number, string> = {
  0: 'Sun (রবি)',
  1: 'Mon (সোম)',
  2: 'Tue (মঙ্গল)',
  3: 'Wed (বুধ)',
  4: 'Thu (বৃহঃ)',
  5: 'Fri (শুক্র)',
  6: 'Sat (শনি)'
};

function formatDateWithDay(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime())) return dateStr;
  return `${dateStr} • ${WEEKDAY_BN_SHORT[dt.getUTCDay()] || ''}`;
}

function nextId(prefix: string, existingIds: string[], pad = 4): string {
  let max = 0;
  for (const id of existingIds) {
    const m = id.match(/\d+$/);
    if (m) {
      const n = Number(m[0]);
      if (n > max) max = n;
    }
  }
  return `${prefix}${String(max + 1).padStart(pad, '0')}`;
}

function statusBadgeCls(status: string): string {
  if (status === 'Completed' || status === 'Verified' || status === 'Active') {
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  }
  if (status === 'Cancelled') {
    return 'bg-rose-100 text-rose-800 border-rose-200';
  }
  if (status === 'Unverified' || status === 'Pending' || status === 'Rescheduled') {
    return 'bg-amber-100 text-amber-800 border-amber-200';
  }
  return 'bg-sky-100 text-sky-800 border-sky-200';
}

export default function CourseContentTab({
  db,
  isSignedIn,
  onSaveBook,
  onSaveChapter,
  onSaveTopic,
  onAssignSessionTopic,
  onOpenSessionModal
}: {
  db: AcademicDB;
  isSignedIn: boolean;
  onSaveBook: (book: Book, isNew: boolean) => void;
  onSaveChapter: (chapter: Chapter, isNew: boolean) => void;
  onSaveTopic: (topic: TopicItem, isNew: boolean) => void;
  onAssignSessionTopic: (classId: string, bookId: string, chapterId: string, topicId: string) => void;
  onOpenSessionModal: (session: ClassSession) => void;
}) {
  const [selectedCourseId, setSelectedCourseId] = useState<string>(db.courses[0]?.courseId || 'C01');
  const [selectedBookId, setSelectedBookId] = useState<string>(
    db.books.find(b => b.courseId === (db.courses[0]?.courseId || 'C01'))?.bookId || db.books[0]?.bookId || ''
  );
  const [bookViewMode, setBookViewMode] = useState<'syllabus' | 'schedule'>('syllabus');

  // Search & filters inside selected book
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState<'all' | 'scheduled' | 'unassigned' | 'subtopics' | 'completed'>('all');
  const [teacherFilter, setTeacherFilter] = useState<string>('All');
  const [collapsedChapters, setCollapsedChapters] = useState<Record<string, boolean>>({});

  // Forms / inline editing state
  const [showAddBook, setShowAddBook] = useState(false);
  const [newBookName, setNewBookName] = useState('');
  const [newBookSubjectId, setNewBookSubjectId] = useState('');
  const [newBookPages, setNewBookPages] = useState(100);
  const [newBookAuthor, setNewBookAuthor] = useState('Biddabari Academic Team');

  const [editingBookHeader, setEditingBookHeader] = useState(false);
  const [editBookName, setEditBookName] = useState('');
  const [editBookSubjectId, setEditBookSubjectId] = useState('');
  const [editBookPages, setEditBookPages] = useState(0);

  const [showAddChapter, setShowAddChapter] = useState(false);
  const [newChapterNo, setNewChapterNo] = useState('');
  const [newChapterName, setNewChapterName] = useState('');
  const [newChapterPage, setNewChapterPage] = useState('');

  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [editChapterNo, setEditChapterNo] = useState('');
  const [editChapterName, setEditChapterName] = useState('');
  const [editChapterPage, setEditChapterPage] = useState('');

  const [addingTopicChapterId, setAddingTopicChapterId] = useState<string | null>(null);
  const [newTopicNo, setNewTopicNo] = useState('');
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicPage, setNewTopicPage] = useState('');

  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editTopicNo, setEditTopicNo] = useState('');
  const [editTopicName, setEditTopicName] = useState('');
  const [editTopicPage, setEditTopicPage] = useState('');
  const [editTopicVerification, setEditTopicVerification] = useState<'Verified' | 'Unverified'>('Verified');

  // Inline sub-topic draft input per topicId
  const [subTopicDrafts, setSubTopicDrafts] = useState<Record<string, { title: string; page: string; notes: string }>>({});
  const [editingSubKey, setEditingSubKey] = useState<string | null>(null); // `${topicId}|${subTopicId}`
  const [editSubTitle, setEditSubTitle] = useState('');
  const [editSubPage, setEditSubPage] = useState('');
  const [editSubNotes, setEditSubNotes] = useState('');

  // Link/Assign scheduled day popover per topicId
  const [linkingTopicId, setLinkingTopicId] = useState<string | null>(null);
  const [linkSessionSearch, setLinkSessionSearch] = useState('');

  // Fast lookup maps
  const courseMap = useMemo(() => new Map(db.courses.map(c => [c.courseId, c])), [db.courses]);
  const subjectMap = useMemo(() => new Map(db.subjects.map(s => [s.subjectId, s])), [db.subjects]);
  const teacherMap = useMemo(() => new Map(db.teachers.map(t => [t.teacherId, t])), [db.teachers]);
  const roomMap = useMemo(() => new Map(db.rooms.map(r => [r.roomId, r])), [db.rooms]);

  // Sessions indexed by topicId, chapterId, and bookId
  const sessionsByTopicId = useMemo(() => {
    const map = new Map<string, ClassSession[]>();
    for (const s of db.classSessions) {
      if (!s.topicId || s.topicId === 'PENDING') continue;
      if (!map.has(s.topicId)) map.set(s.topicId, []);
      map.get(s.topicId)!.push(s);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.periodId.localeCompare(b.periodId));
    }
    return map;
  }, [db.classSessions]);

  const sessionsByChapterId = useMemo(() => {
    const map = new Map<string, ClassSession[]>();
    for (const s of db.classSessions) {
      if (!s.chapterId || s.chapterId === 'PENDING') continue;
      if (!map.has(s.chapterId)) map.set(s.chapterId, []);
      map.get(s.chapterId)!.push(s);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.periodId.localeCompare(b.periodId));
    }
    return map;
  }, [db.classSessions]);

  // Course books
  const courseBooks = useMemo(
    () => db.books.filter(b => b.courseId === selectedCourseId),
    [db.books, selectedCourseId]
  );

  // Ensure active book stays within selected course
  const activeBook = useMemo(() => {
    const exact = courseBooks.find(b => b.bookId === selectedBookId);
    return exact || courseBooks[0] || null;
  }, [courseBooks, selectedBookId]);

  const courseSubjects = useMemo(
    () => db.subjects.filter(s => s.courseId === selectedCourseId),
    [db.subjects, selectedCourseId]
  );

  // Chapters & Topics for active book
  const bookChapters = useMemo(() => {
    if (!activeBook) return [];
    return db.chapters.filter(ch => ch.bookId === activeBook.bookId);
  }, [db.chapters, activeBook]);

  const bookTopics = useMemo(() => {
    if (!activeBook) return [];
    return db.topics.filter(tp => tp.bookId === activeBook.bookId);
  }, [db.topics, activeBook]);

  const topicsByChapterId = useMemo(() => {
    const map = new Map<string, TopicItem[]>();
    for (const tp of bookTopics) {
      if (!map.has(tp.chapterId)) map.set(tp.chapterId, []);
      map.get(tp.chapterId)!.push(tp);
    }
    return map;
  }, [bookTopics]);

  // All scheduled sessions belonging to this book (direct bookId match OR same subjectId fallback view)
  const bookDirectSessions = useMemo(() => {
    if (!activeBook) return [];
    return db.classSessions
      .filter(s => s.bookId === activeBook.bookId)
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.periodId.localeCompare(b.periodId));
  }, [db.classSessions, activeBook]);

  // Faculty teaching this book/subject (both from teacherAllocations and scheduled sessions)
  const bookFaculty = useMemo(() => {
    if (!activeBook) return { primary: [] as string[], backup: [] as string[], scheduledTeachers: [] as { teacherId: string; name: string; count: number }[] };
    const allocs = db.teacherAllocations.filter(a => a.subjectId === activeBook.subjectId && a.status === 'Active');
    const primary = allocs.filter(a => a.role === 'Primary').map(a => a.teacherName);
    const backup = allocs.filter(a => a.role === 'Backup').map(a => a.teacherName);

    const tCounts = new Map<string, number>();
    const subjectSess = db.classSessions.filter(
      s => s.classStatus !== 'Cancelled' && (s.bookId === activeBook.bookId || (activeBook.subjectId !== 'PENDING' && s.subjectId === activeBook.subjectId))
    );
    for (const s of subjectSess) {
      tCounts.set(s.teacherId, (tCounts.get(s.teacherId) || 0) + 1);
    }
    const scheduledTeachers = Array.from(tCounts.entries())
      .map(([teacherId, count]) => ({
        teacherId,
        name: teacherMap.get(teacherId)?.teacherName || teacherId,
        count
      }))
      .sort((a, b) => b.count - a.count);

    return { primary, backup, scheduledTeachers };
  }, [activeBook, db.teacherAllocations, db.classSessions, teacherMap]);

  // Course stats strip
  const courseStatsMap = useMemo(() => {
    const map = new Map<string, { books: number; topics: number; subTopics: number }>();
    for (const c of db.courses) {
      map.set(c.courseId, { books: 0, topics: 0, subTopics: 0 });
    }
    for (const b of db.books) {
      const cur = map.get(b.courseId);
      if (cur) cur.books++;
    }
    for (const t of db.topics) {
      const cur = map.get(t.courseId);
      if (cur) {
        cur.topics++;
        cur.subTopics += t.subTopics?.length || 0;
      }
    }
    return map;
  }, [db.courses, db.books, db.topics]);

  // Selected book KPI summary
  const activeBookStats = useMemo(() => {
    if (!activeBook) {
      return { chapters: 0, topics: 0, subTopics: 0, doneSubTopics: 0, linkedSessions: 0, completedSessions: 0 };
    }
    let subTopics = 0;
    let doneSubTopics = 0;
    for (const t of bookTopics) {
      subTopics += t.subTopics?.length || 0;
      doneSubTopics += t.subTopics?.filter(st => st.completed).length || 0;
    }
    const activeSess = bookDirectSessions.filter(s => s.classStatus !== 'Cancelled');
    const completedSessions = activeSess.filter(s => s.classStatus === 'Completed').length;
    return {
      chapters: bookChapters.length,
      topics: bookTopics.length,
      subTopics,
      doneSubTopics,
      linkedSessions: activeSess.length,
      completedSessions
    };
  }, [activeBook, bookChapters, bookTopics, bookDirectSessions]);

  // Filtered Chapters & Topics inside active book
  const filteredChaptersWithTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookChapters
      .map(ch => {
        const chTopics = topicsByChapterId.get(ch.chapterId) || [];
        const chMatch =
          !q ||
          ch.chapterName.toLowerCase().includes(q) ||
          ch.chapterNo.toLowerCase().includes(q);

        const matchingTopics = chTopics.filter(tp => {
          const directSess = sessionsByTopicId.get(tp.topicId) || [];
          const chSess = directSess.length > 0 ? directSess : sessionsByChapterId.get(tp.chapterId) || [];

          if (topicFilter === 'scheduled' && directSess.length === 0) return false;
          if (topicFilter === 'unassigned' && directSess.length > 0) return false;
          if (topicFilter === 'subtopics' && !(tp.subTopics && tp.subTopics.length > 0)) return false;
          if (topicFilter === 'completed' && !directSess.some(s => s.classStatus === 'Completed')) return false;

          if (teacherFilter !== 'All') {
            const hasTeacher = chSess.some(s => s.teacherId === teacherFilter);
            if (!hasTeacher) return false;
          }

          if (!q || chMatch) {
            if (!q) return true;
            if (topicFilter === 'all' && teacherFilter === 'All') return true;
          }

          const subMatch = (tp.subTopics || []).some(
            st => st.title.toLowerCase().includes(q) || (st.notes || '').toLowerCase().includes(q)
          );
          const sessMatch = chSess.some(s => {
            const tName = teacherMap.get(s.teacherId)?.teacherName.toLowerCase() || '';
            return s.scheduledDate.includes(q) || s.classId.toLowerCase().includes(q) || tName.includes(q);
          });
          return (
            chMatch ||
            tp.topicName.toLowerCase().includes(q) ||
            tp.topicNo.toLowerCase().includes(q) ||
            tp.topicId.toLowerCase().includes(q) ||
            subMatch ||
            sessMatch
          );
        });

        // Show empty chapters too when no search/filter active so user can add topics inside new/empty chapters
        const includeEmptyChapter = !q && topicFilter === 'all' && teacherFilter === 'All' && chTopics.length === 0;
        if (matchingTopics.length === 0 && !includeEmptyChapter) return null;
        return { chapter: ch, topics: matchingTopics };
      })
      .filter((x): x is { chapter: Chapter; topics: TopicItem[] } => x !== null);
  }, [bookChapters, topicsByChapterId, sessionsByTopicId, sessionsByChapterId, searchQuery, topicFilter, teacherFilter, teacherMap]);

  // Candidate sessions to link to a topic (prioritize active book's course + subject first)
  const linkableSessions = useMemo(() => {
    if (!linkingTopicId || !activeBook) return [];
    const q = linkSessionSearch.trim().toLowerCase();
    return db.classSessions
      .filter(s => s.courseId === activeBook.courseId && s.classStatus !== 'Cancelled')
      .sort((a, b) => {
        const aSameSub = a.subjectId === activeBook.subjectId ? 0 : 1;
        const bSameSub = b.subjectId === activeBook.subjectId ? 0 : 1;
        if (aSameSub !== bSameSub) return aSameSub - bSameSub;
        return a.scheduledDate.localeCompare(b.scheduledDate) || a.periodId.localeCompare(b.periodId);
      })
      .filter(s => {
        if (!q) return true;
        const tName = teacherMap.get(s.teacherId)?.teacherName.toLowerCase() || '';
        const sName = subjectMap.get(s.subjectId)?.subjectName.toLowerCase() || '';
        return (
          s.scheduledDate.includes(q) ||
          s.classId.toLowerCase().includes(q) ||
          tName.includes(q) ||
          sName.includes(q) ||
          s.periodId.toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [linkingTopicId, activeBook, db.classSessions, linkSessionSearch, teacherMap, subjectMap]);

  const handleSelectCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    const firstBk = db.books.find(b => b.courseId === courseId);
    setSelectedBookId(firstBk?.bookId || '');
    setSearchQuery('');
    setTeacherFilter('All');
    setEditingBookHeader(false);
    setShowAddChapter(false);
    setLinkingTopicId(null);
  };

  // Create new Book
  const handleCreateBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBookName.trim()) return;
    const course = courseMap.get(selectedCourseId);
    const subjId = newBookSubjectId || courseSubjects[0]?.subjectId || 'PENDING';
    const subj = subjectMap.get(subjId);
    const bookId = nextId('BK-', db.books.map(b => b.bookId), 3);
    const created: Book = {
      bookId,
      bookName: newBookName.trim(),
      courseId: selectedCourseId,
      courseName: course?.courseName || selectedCourseId,
      subjectId: subjId,
      subjectName: subj?.subjectName || 'Custom Subject',
      sourceFileId: 'WEB-ADDED',
      author: newBookAuthor.trim() || 'Biddabari Academic Team',
      publisher: 'Biddabari',
      totalPages: Number(newBookPages) || 0,
      totalChapters: 0,
      totalTopics: 0,
      verificationStatus: subjId === 'PENDING' ? 'Unverified' : 'Verified',
      status: 'Active'
    };
    onSaveBook(created, true);
    setSelectedBookId(bookId);
    setNewBookName('');
    setShowAddBook(false);
  };

  // Save edited Book header
  const handleSaveBookHeader = () => {
    if (!activeBook || !editBookName.trim()) return;
    const subj = subjectMap.get(editBookSubjectId);
    onSaveBook(
      {
        ...activeBook,
        bookName: editBookName.trim(),
        subjectId: editBookSubjectId || activeBook.subjectId,
        subjectName: subj?.subjectName || activeBook.subjectName,
        totalPages: Number(editBookPages) || 0,
        verificationStatus: editBookSubjectId && editBookSubjectId !== 'PENDING' ? 'Verified' : activeBook.verificationStatus,
        status: 'Active'
      },
      false
    );
    setEditingBookHeader(false);
  };

  // Create new Chapter
  const handleCreateChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBook || !newChapterName.trim()) return;
    const chapterId = nextId('CHP-', db.chapters.map(c => c.chapterId), 4);
    const created: Chapter = {
      chapterId,
      bookId: activeBook.bookId,
      courseId: activeBook.courseId,
      subjectId: activeBook.subjectId,
      chapterNo: newChapterNo.trim() || `Lecture-${bookChapters.length + 1}`,
      chapterName: newChapterName.trim(),
      pageNumber: newChapterPage.trim() || '-',
      topicCount: 0,
      verification: 'Verified'
    };
    onSaveChapter(created, true);
    setNewChapterNo('');
    setNewChapterName('');
    setNewChapterPage('');
    setShowAddChapter(false);
  };

  // Save edited Chapter
  const handleSaveChapterEdit = (ch: Chapter) => {
    if (!editChapterName.trim()) return;
    onSaveChapter(
      {
        ...ch,
        chapterNo: editChapterNo.trim() || ch.chapterNo,
        chapterName: editChapterName.trim(),
        pageNumber: editChapterPage.trim() || ch.pageNumber
      },
      false
    );
    setEditingChapterId(null);
  };

  // Add new Topic to Chapter
  const handleCreateTopic = (e: React.FormEvent, ch: Chapter) => {
    e.preventDefault();
    if (!newTopicName.trim() || !activeBook) return;
    const topicId = nextId('TOP-', db.topics.map(t => t.topicId), 4);
    const chTopicCount = (topicsByChapterId.get(ch.chapterId) || []).length;
    const created: TopicItem = {
      topicId,
      chapterId: ch.chapterId,
      bookId: activeBook.bookId,
      courseId: activeBook.courseId,
      subjectId: activeBook.subjectId,
      topicNo: newTopicNo.trim() || `${ch.chapterNo}.${chTopicCount + 1}`,
      topicName: newTopicName.trim(),
      pageNumber: newTopicPage.trim() || ch.pageNumber || '-',
      sourceReference: 'Course Content Manager (Web)',
      verification: 'Verified',
      subTopics: []
    };
    onSaveTopic(created, true);
    setNewTopicNo('');
    setNewTopicName('');
    setNewTopicPage('');
    setAddingTopicChapterId(null);
  };

  // Save edited Topic
  const handleSaveTopicEdit = (tp: TopicItem) => {
    if (!editTopicName.trim()) return;
    onSaveTopic(
      {
        ...tp,
        topicNo: editTopicNo.trim() || tp.topicNo,
        topicName: editTopicName.trim(),
        pageNumber: editTopicPage.trim() || tp.pageNumber,
        verification: editTopicVerification
      },
      false
    );
    setEditingTopicId(null);
  };

  // Add Sub-Topic inside Topic
  const handleAddSubTopic = (tp: TopicItem) => {
    const draft = subTopicDrafts[tp.topicId];
    const title = draft?.title?.trim();
    if (!title) return;
    const existingSubs = tp.subTopics || [];
    const newSub: SubTopic = {
      subTopicId: `ST-${Date.now()}-${existingSubs.length + 1}`,
      title,
      pageNumber: draft?.page?.trim() || undefined,
      notes: draft?.notes?.trim() || undefined,
      completed: false
    };
    onSaveTopic({ ...tp, subTopics: [...existingSubs, newSub] }, false);
    setSubTopicDrafts(prev => ({ ...prev, [tp.topicId]: { title: '', page: '', notes: '' } }));
  };

  const handleToggleSubTopicDone = (tp: TopicItem, subTopicId: string) => {
    const nextSubs = (tp.subTopics || []).map(st =>
      st.subTopicId === subTopicId ? { ...st, completed: !st.completed } : st
    );
    onSaveTopic({ ...tp, subTopics: nextSubs }, false);
  };

  const handleSaveSubTopicEdit = (tp: TopicItem, subTopicId: string) => {
    if (!editSubTitle.trim()) return;
    const nextSubs = (tp.subTopics || []).map(st =>
      st.subTopicId === subTopicId
        ? {
            ...st,
            title: editSubTitle.trim(),
            pageNumber: editSubPage.trim() || undefined,
            notes: editSubNotes.trim() || undefined
          }
        : st
    );
    onSaveTopic({ ...tp, subTopics: nextSubs }, false);
    setEditingSubKey(null);
  };

  const handleDeleteSubTopic = (tp: TopicItem, subTopicId: string) => {
    const nextSubs = (tp.subTopics || []).filter(st => st.subTopicId !== subTopicId);
    onSaveTopic({ ...tp, subTopics: nextSubs }, false);
  };

  const handleAssignSubTopicSession = (tp: TopicItem, subTopicId: string, sessionId: string) => {
    const nextSubs = (tp.subTopics || []).map(st =>
      st.subTopicId === subTopicId
        ? { ...st, assignedSessionId: sessionId || undefined }
        : st
    );
    onSaveTopic({ ...tp, subTopics: nextSubs }, false);
  };

  const handleExportBookXlsx = async () => {
    if (!activeBook) return;
    const chapLookup = new Map(bookChapters.map(c => [c.chapterId, c]));
    const rows = bookTopics.map(tp => {
      const ch = chapLookup.get(tp.chapterId);
      const sess = sessionsByTopicId.get(tp.topicId) || [];
      const fallbackSess = sess.length > 0 ? sess : sessionsByChapterId.get(tp.chapterId) || [];
      return {
        'Book ID': activeBook.bookId,
        'Book Name': activeBook.bookName,
        'Course': activeBook.courseName,
        'Subject': subjectMap.get(activeBook.subjectId)?.subjectName || activeBook.subjectName,
        'Chapter ID': tp.chapterId,
        'Chapter No': ch?.chapterNo || '',
        'Chapter Name': ch?.chapterName || '',
        'Topic ID': tp.topicId,
        'Topic No': tp.topicNo,
        'Topic Name': tp.topicName,
        'Pages': tp.pageNumber,
        'Sub-Topics': (tp.subTopics || []).map((st, idx) => `${idx + 1}. ${st.title}${st.completed ? ' [Done]' : ''}`).join(' | ') || '—',
        'Scheduled Sessions': sess.length,
        'Scheduled Date(s) & Period': fallbackSess.map(s => `${s.scheduledDate} (${s.periodId})`).join(', ') || 'Not Assigned',
        'Assigned Teacher(s)': Array.from(new Set(fallbackSess.map(s => teacherMap.get(s.teacherId)?.teacherName || s.teacherId))).join(', ') || bookFaculty.primary.join(', ') || '—',
        'Link Type': sess.length > 0 ? 'Direct Topic Match' : fallbackSess.length > 0 ? 'Chapter Level Match' : 'Unassigned',
        'Verification': tp.verification
      };
    });
    await exportSingleSheetXlsx(`${activeBook.bookId}_content_schedule.xlsx`, 'Course Content', rows);
  };

  const toggleAllChapters = (collapse: boolean) => {
    const next: Record<string, boolean> = {};
    if (collapse) {
      for (const ch of bookChapters) next[ch.chapterId] = true;
    }
    setCollapsedChapters(next);
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#1B365D] via-[#173258] to-[#0F2342] text-white rounded-2xl p-5 shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-bold text-sky-200 bg-white/10 px-2.5 py-1 rounded-full">
              <Layers className="w-3.5 h-3.5" /> Course Content & Syllabus Manager
            </div>
            <h2 className="text-lg sm:text-xl font-bold mt-2">
              কোর্স → বই → অধ্যায়, টপিক, সাব-টপিক ও নির্ধারিত ক্লাস রুটিন ম্যানেজমেন্ট
            </h2>
            <p className="text-xs text-sky-100/85 mt-1">
              যেকোনো কোর্স ও বই সিলেক্ট করে সব টপিক দেখুন, এডিট করুন, নতুন সাব-টপিক যোগ করুন এবং কোন দিন কোন শিক্ষক ক্লাস নিবেন তা দেখুন ও পরিবর্তন করুন।
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            {!isSignedIn ? (
              <span className="inline-flex items-center gap-1.5 bg-amber-500/20 border border-amber-300/40 text-amber-100 px-3 py-1.5 rounded-lg font-semibold">
                <Lock className="w-3.5 h-3.5" /> Read-Only (Sign in to save edits to Cloud)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 bg-emerald-500/25 border border-emerald-300/40 text-emerald-100 px-3 py-1.5 rounded-lg font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Admin Cloud Sync Active
              </span>
            )}
          </div>
        </div>

        {/* Step 1: Course Selector Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 mt-4">
          {db.courses.map(c => {
            const st = courseStatsMap.get(c.courseId) || { books: 0, topics: 0, subTopics: 0 };
            const active = selectedCourseId === c.courseId;
            return (
              <button
                key={c.courseId}
                onClick={() => handleSelectCourse(c.courseId)}
                className={`text-left rounded-xl p-2.5 border transition ${
                  active
                    ? 'bg-white text-[#1B365D] border-white shadow-md'
                    : 'bg-[#0F2342]/60 text-white border-white/25 hover:bg-white/15'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[10px] font-mono font-bold ${active ? 'text-[#1B365D]' : 'text-sky-200'}`}>
                    {c.courseId}
                  </span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                    active ? 'bg-[#1B365D] text-white' : 'bg-white/20 text-white'
                  }`}>
                    {st.books} Books
                  </span>
                </div>
                <div className="font-bold text-xs mt-1 truncate">{c.courseName}</div>
                <div className={`text-[11px] mt-0.5 font-medium ${active ? 'text-slate-600' : 'text-sky-100'}`}>
                  {st.topics} Topics{st.subTopics > 0 ? ` • ${st.subTopics} Sub` : ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Workspace: Left Book Selector + Right Topic/Sub-Topic Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Sidebar: Books in Selected Course */}
        <div className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-3 no-print">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-[#1B365D] text-sm">
                {courseMap.get(selectedCourseId)?.courseName} Books ({courseBooks.length})
              </h3>
              <p className="text-[11px] text-slate-500">Select a book/sheet to manage content</p>
            </div>
            <button
              onClick={() => {
                setNewBookSubjectId(courseSubjects[0]?.subjectId || 'PENDING');
                setShowAddBook(v => !v);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1B365D] hover:bg-sky-900 text-white text-[11px] font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add Book
            </button>
          </div>

          {showAddBook && (
            <form onSubmit={handleCreateBook} className="bg-sky-50 border border-sky-200 rounded-xl p-3 space-y-2 text-xs">
              <div className="font-bold text-[#1B365D]">Add New Book / Lecture Sheet</div>
              <input
                required
                value={newBookName}
                onChange={e => setNewBookName(e.target.value)}
                placeholder="Book or Lecture Sheet Title..."
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
              />
              <select
                value={newBookSubjectId}
                onChange={e => setNewBookSubjectId(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
              >
                <option value="PENDING">Pending / General Subject</option>
                {courseSubjects.map(s => (
                  <option key={s.subjectId} value={s.subjectId}>
                    {s.subjectId}: {s.subjectName}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={newBookPages}
                  onChange={e => setNewBookPages(Number(e.target.value || 0))}
                  placeholder="Pages"
                  className="border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                />
                <input
                  value={newBookAuthor}
                  onChange={e => setNewBookAuthor(e.target.value)}
                  placeholder="Author / Source"
                  className="border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                />
              </div>
              <div className="flex justify-end gap-1.5">
                <button type="button" onClick={() => setShowAddBook(false)} className="px-2.5 py-1 rounded border bg-white text-slate-600">
                  Cancel
                </button>
                <button type="submit" className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
                  Create Book
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
            {courseBooks.length === 0 ? (
              <div className="text-xs text-slate-500 bg-slate-50 rounded-xl p-4 text-center border border-dashed border-slate-300">
                No books found for this course yet. Click <b>+ Add Book</b> above to create one.
              </div>
            ) : (
              courseBooks.map(bk => {
                const isSelected = activeBook?.bookId === bk.bookId;
                const chCount = db.chapters.filter(c => c.bookId === bk.bookId).length;
                const bkTopics = db.topics.filter(t => t.bookId === bk.bookId);
                const tpCount = bkTopics.length;
                const subCount = bkTopics.reduce((acc, t) => acc + (t.subTopics?.length || 0), 0);
                const bkSessions = db.classSessions.filter(s => s.bookId === bk.bookId && s.classStatus !== 'Cancelled');
                const bkDone = bkSessions.filter(s => s.classStatus === 'Completed').length;
                const pct = bkSessions.length ? Math.round((bkDone / bkSessions.length) * 100) : 0;
                const subjName = subjectMap.get(bk.subjectId)?.subjectName || bk.subjectName;
                const primaryFac = db.teacherAllocations
                  .filter(a => a.subjectId === bk.subjectId && a.role === 'Primary')
                  .map(a => a.teacherName);

                return (
                  <button
                    key={bk.bookId}
                    onClick={() => {
                      setSelectedBookId(bk.bookId);
                      setEditingBookHeader(false);
                      setLinkingTopicId(null);
                    }}
                    className={`w-full text-left rounded-xl p-3 border transition ${
                      isSelected
                        ? 'bg-sky-50/90 border-[#1B365D] ring-1 ring-[#1B365D] shadow-xs'
                        : 'bg-white border-slate-200 hover:border-sky-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-[#1B365D]">
                        {bk.bookId}
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold ${statusBadgeCls(bk.verificationStatus)}`}>
                        {bk.verificationStatus}
                      </span>
                    </div>
                    <div className="font-bold text-xs text-slate-900 mt-1.5 leading-snug line-clamp-2">
                      {bk.bookName}
                    </div>
                    <div className="text-[11px] text-sky-900 font-medium mt-1 truncate">
                      Subject: {subjName}
                      {primaryFac.length > 0 ? ` • ${primaryFac[0]}` : ''}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-500 mt-1.5">
                      <span>{chCount} Ch</span>
                      <span>•</span>
                      <span>{tpCount} Topics</span>
                      {subCount > 0 && (
                        <>
                          <span>•</span>
                          <span className="text-indigo-700 font-semibold">{subCount} Sub-Topics</span>
                        </>
                      )}
                      <span>•</span>
                      <span className="font-semibold text-slate-700">{bkDone}/{bkSessions.length} Classes</span>
                    </div>
                    {bkSessions.length > 0 && (
                      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-2">
                        <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Workspace: Chapters, Topics, Sub-Topics & Scheduled Teachers/Days */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          {!activeBook ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              Select a course and book on the left to inspect and edit its curriculum and teaching schedule.
            </div>
          ) : (
            <>
              {/* Active Book Header & Faculty Spotlight */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-[260px]">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-mono font-bold px-2 py-0.5 rounded bg-[#1B365D] text-white">
                        {activeBook.bookId}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-sky-100 text-[#1B365D] font-bold">
                        {activeBook.courseName}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {subjectMap.get(activeBook.subjectId)?.subjectName || activeBook.subjectName}
                      </span>
                      <span className={`px-2 py-0.5 rounded border font-semibold ${statusBadgeCls(activeBook.verificationStatus)}`}>
                        {activeBook.verificationStatus}
                      </span>
                    </div>

                    {editingBookHeader ? (
                      <div className="pt-2 space-y-2 max-w-2xl text-xs">
                        <input
                          value={editBookName}
                          onChange={e => setEditBookName(e.target.value)}
                          className="w-full border border-slate-300 rounded-lg px-3 py-1.5 font-bold text-[#1B365D]"
                        />
                        <div className="flex flex-wrap gap-2">
                          <select
                            value={editBookSubjectId}
                            onChange={e => setEditBookSubjectId(e.target.value)}
                            className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                          >
                            <option value="PENDING">PENDING Subject</option>
                            {courseSubjects.map(s => (
                              <option key={s.subjectId} value={s.subjectId}>{s.subjectId}: {s.subjectName}</option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={0}
                            value={editBookPages}
                            onChange={e => setEditBookPages(Number(e.target.value || 0))}
                            className="w-28 border border-slate-300 rounded-lg px-2.5 py-1.5"
                            placeholder="Pages"
                          />
                          <button
                            onClick={handleSaveBookHeader}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                          >
                            Save Book Info
                          </button>
                          <button
                            onClick={() => setEditingBookHeader(false)}
                            className="px-3 py-1.5 rounded-lg border text-slate-600"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2 pt-1">
                        <h3 className="text-base sm:text-lg font-bold text-[#1B365D] leading-snug">
                          {activeBook.bookName}
                        </h3>
                        <button
                          onClick={() => {
                            setEditBookName(activeBook.bookName);
                            setEditBookSubjectId(activeBook.subjectId);
                            setEditBookPages(activeBook.totalPages);
                            setEditingBookHeader(true);
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-[#1B365D] hover:bg-slate-100 shrink-0 no-print"
                          title="Edit Book Title / Subject Mapping"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    <div className="text-[11px] text-slate-500">
                      Pages: <b>{activeBook.totalPages}</b> • Source: {activeBook.sourceFileId} • Author: {activeBook.author}
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap items-center gap-2 text-xs no-print">
                    <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                      <button
                        onClick={() => setBookViewMode('syllabus')}
                        className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
                          bookViewMode === 'syllabus' ? 'bg-white text-[#1B365D] shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Topics & Sub-Topics
                      </button>
                      <button
                        onClick={() => setBookViewMode('schedule')}
                        className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
                          bookViewMode === 'schedule' ? 'bg-white text-[#1B365D] shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" /> Day & Teacher Plan ({bookDirectSessions.length})
                      </button>
                    </div>
                    <button
                      onClick={handleExportBookXlsx}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" /> Export .xlsx
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                    >
                      <Printer className="w-3.5 h-3.5" /> Print
                    </button>
                  </div>
                </div>

                {/* KPI Strip & Faculty Assignment Box */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <div className="text-[11px] text-slate-500">Chapters / Lectures</div>
                    <div className="text-lg font-bold text-[#1B365D]">{activeBookStats.chapters}</div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <div className="text-[11px] text-slate-500">Topics</div>
                    <div className="text-lg font-bold text-[#1B365D]">{activeBookStats.topics}</div>
                  </div>
                  <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-2.5">
                    <div className="text-[11px] text-indigo-700">Sub-Topics Added</div>
                    <div className="text-lg font-bold text-indigo-900">
                      {activeBookStats.subTopics}
                      {activeBookStats.subTopics > 0 && (
                        <span className="text-[11px] font-semibold text-emerald-700 ml-1">
                          ({activeBookStats.doneSubTopics} done)
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-2.5">
                    <div className="text-[11px] text-sky-800">Scheduled Classes</div>
                    <div className="text-lg font-bold text-[#1B365D]">
                      {activeBookStats.completedSessions} / {activeBookStats.linkedSessions}
                    </div>
                  </div>
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-2.5 col-span-2 sm:col-span-1">
                    <div className="text-[11px] text-emerald-800">Assigned Teachers</div>
                    <div className="text-xs font-bold text-emerald-900 mt-0.5 leading-snug">
                      {bookFaculty.scheduledTeachers.length > 0
                        ? bookFaculty.scheduledTeachers.map(t => `${t.name} (${t.count})`).join(', ')
                        : bookFaculty.primary.join(', ') || 'Pending Allocation'}
                    </div>
                  </div>
                </div>

                {/* Primary & Backup Teacher Summary */}
                {(bookFaculty.primary.length > 0 || bookFaculty.backup.length > 0) && (
                  <div className="flex flex-wrap items-center gap-2 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                    <span className="inline-flex items-center gap-1 font-bold text-[#1B365D]">
                      <Users className="w-3.5 h-3.5" /> এই বিষয়ের শিক্ষক:
                    </span>
                    {bookFaculty.primary.map(name => (
                      <span key={name} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1B365D] text-white font-semibold text-[11px]">
                        <UserCheck className="w-3 h-3" /> {name} (Primary)
                      </span>
                    ))}
                    {bookFaculty.backup.map(name => (
                      <span key={name} className="px-2 py-0.5 rounded-full bg-white border border-slate-300 text-slate-700 font-medium text-[11px]">
                        {name} (Backup)
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {bookViewMode === 'syllabus' ? (
                <>
                  {/* Search, Filter & + Add Chapter Bar */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-3 no-print">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="relative flex-1 min-w-[220px]">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                        <input
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                          placeholder="টপিক, সাব-টপিক, অধ্যায়, শিক্ষকের নাম বা তারিখ খুঁজুন..."
                          className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-xl"
                        />
                      </div>

                      <select
                        value={teacherFilter}
                        onChange={e => setTeacherFilter(e.target.value)}
                        className="border border-slate-300 rounded-xl px-2.5 py-1.5 bg-amber-50/70 font-semibold text-slate-800"
                      >
                        <option value="All">All Teachers (সব শিক্ষক)</option>
                        {bookFaculty.scheduledTeachers.map(t => (
                          <option key={t.teacherId} value={t.teacherId}>
                            {t.name} ({t.count} classes)
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => toggleAllChapters(false)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700"
                        >
                          Expand All
                        </button>
                        <button
                          onClick={() => toggleAllChapters(true)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700"
                        >
                          Collapse All
                        </button>
                        <button
                          onClick={() => setShowAddChapter(v => !v)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1B365D] hover:bg-sky-900 text-white font-semibold"
                        >
                          <FolderPlus className="w-3.5 h-3.5" /> + Add Chapter
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {(
                        [
                          ['all', `All Topics (${bookTopics.length})`],
                          ['scheduled', 'Has Scheduled Class'],
                          ['unassigned', 'Needs Day/Class Link'],
                          ['subtopics', 'Has Sub-Topics'],
                          ['completed', 'Completed Classes']
                        ] as const
                      ).map(([k, lbl]) => (
                        <button
                          key={k}
                          onClick={() => setTopicFilter(k)}
                          className={`px-2.5 py-1 rounded-full border font-semibold transition ${
                            topicFilter === k
                              ? 'bg-[#1B365D] text-white border-[#1B365D]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>

                    {showAddChapter && (
                      <form onSubmit={handleCreateChapter} className="bg-sky-50 border border-sky-200 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                        <input
                          value={newChapterNo}
                          onChange={e => setNewChapterNo(e.target.value)}
                          placeholder={`Lecture-${bookChapters.length + 1}`}
                          className="sm:col-span-3 border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                        />
                        <input
                          required
                          value={newChapterName}
                          onChange={e => setNewChapterName(e.target.value)}
                          placeholder="নতুন অধ্যায় বা লেকচারের নাম লিখুন..."
                          className="sm:col-span-5 border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                        />
                        <input
                          value={newChapterPage}
                          onChange={e => setNewChapterPage(e.target.value)}
                          placeholder="Page (e.g. 1-15)"
                          className="sm:col-span-2 border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                        />
                        <button type="submit" className="sm:col-span-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold py-1.5">
                          Save Chapter
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Chapter Accordion List */}
                  {filteredChaptersWithTopics.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-dashed border-slate-300 px-6 py-10 text-center space-y-4">
                      <div className="text-sm font-bold text-[#1B365D]">
                        {bookChapters.length === 0
                          ? `এই বইটিতে ("${activeBook.bookName}") এখনো কোনো অধ্যায় বা টপিক যোগ করা হয়নি।`
                          : 'আপনার ফিল্টারের সাথে মিল থাকা কোনো টপিক পাওয়া যায়নি।'}
                      </div>
                      <p className="text-xs text-slate-500 max-w-lg mx-auto">
                        {bookChapters.length === 0
                          ? 'ব্যাংক জব বা নতুন বইয়ের জন্য উপরের "+ Add Chapter" বাটনে ক্লিক করে অধ্যায় ও টপিক যোগ করুন, তারপর প্রতিটি টপিকে কোন দিন কে ক্লাস নিবেন তা সিলেক্ট করুন।'
                          : 'ফিল্টার রিসেট করুন অথবা অন্য শিক্ষক/সার্চ কীওয়ার্ড চেষ্টা করুন।'}
                      </p>
                      {bookChapters.length === 0 && (
                        <div className="pt-1">
                          <button
                            onClick={() => setShowAddChapter(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1B365D] hover:bg-[#0F2342] text-white text-xs font-bold shadow-sm transition"
                          >
                            <FolderPlus className="w-4 h-4" /> + Add First Chapter / Lecture
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredChaptersWithTopics.map(({ chapter, topics }) => {
                        const isCollapsed = Boolean(collapsedChapters[chapter.chapterId]);
                        const chapterSess = sessionsByChapterId.get(chapter.chapterId) || [];
                        const chapterTeachers = Array.from(
                          new Set(chapterSess.map(s => teacherMap.get(s.teacherId)?.teacherName || s.teacherId))
                        );

                        return (
                          <div key={chapter.chapterId} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                            {/* Chapter Header */}
                            <div className="bg-slate-50/90 border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-start gap-2.5 flex-1 min-w-[240px]">
                                <button
                                  onClick={() =>
                                    setCollapsedChapters(prev => ({ ...prev, [chapter.chapterId]: !prev[chapter.chapterId] }))
                                  }
                                  className="p-1 rounded-lg hover:bg-slate-200/70 text-[#1B365D] mt-0.5 no-print"
                                >
                                  {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </button>

                                {editingChapterId === chapter.chapterId ? (
                                  <div className="flex flex-wrap items-center gap-2 flex-1 text-xs">
                                    <input
                                      value={editChapterNo}
                                      onChange={e => setEditChapterNo(e.target.value)}
                                      className="w-28 border rounded-lg px-2 py-1 bg-white font-semibold"
                                    />
                                    <input
                                      value={editChapterName}
                                      onChange={e => setEditChapterName(e.target.value)}
                                      className="flex-1 min-w-[200px] border rounded-lg px-2.5 py-1 bg-white font-bold"
                                    />
                                    <input
                                      value={editChapterPage}
                                      onChange={e => setEditChapterPage(e.target.value)}
                                      placeholder="Pages"
                                      className="w-20 border rounded-lg px-2 py-1 bg-white"
                                    />
                                    <button
                                      onClick={() => handleSaveChapterEdit(chapter)}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                                    >
                                      Save
                                    </button>
                                    <button
                                      onClick={() => setEditingChapterId(null)}
                                      className="px-2.5 py-1 rounded-lg border bg-white text-slate-600"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#1B365D]/10 text-[#1B365D]">
                                        {chapter.chapterId}
                                      </span>
                                      <span className="text-xs font-bold text-sky-800">{chapter.chapterNo}</span>
                                      <span className="text-xs sm:text-sm font-bold text-slate-900">
                                        — {chapter.chapterName}
                                      </span>
                                      {chapter.pageNumber && (
                                        <span className="text-[11px] bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-600">
                                          p. {chapter.pageNumber}
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-1">
                                      <span>{topics.length} Topic(s) shown</span>
                                      {chapterSess.length > 0 && (
                                        <span className="text-emerald-800 font-semibold">
                                          {chapterSess.length} Class Session(s) • Faculty: {chapterTeachers.join(', ')}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 text-xs no-print">
                                <button
                                  onClick={() => {
                                    setEditingChapterId(chapter.chapterId);
                                    setEditChapterNo(chapter.chapterNo);
                                    setEditChapterName(chapter.chapterName);
                                    setEditChapterPage(chapter.pageNumber);
                                  }}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3 h-3" /> Edit Ch
                                </button>
                                <button
                                  onClick={() => {
                                    setAddingTopicChapterId(prev => (prev === chapter.chapterId ? null : chapter.chapterId));
                                    setCollapsedChapters(prev => ({ ...prev, [chapter.chapterId]: false }));
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-sky-100 hover:bg-sky-200 text-[#1B365D] font-semibold inline-flex items-center gap-1"
                                >
                                  <Plus className="w-3 h-3" /> Add Topic
                                </button>
                              </div>
                            </div>

                            {!isCollapsed && (
                              <div className="p-3.5 space-y-3">
                                {addingTopicChapterId === chapter.chapterId && (
                                  <form
                                    onSubmit={e => handleCreateTopic(e, chapter)}
                                    className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs"
                                  >
                                    <input
                                      value={newTopicNo}
                                      onChange={e => setNewTopicNo(e.target.value)}
                                      placeholder={`${chapter.chapterNo}.${topics.length + 1}`}
                                      className="sm:col-span-2 border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                                    />
                                    <input
                                      required
                                      value={newTopicName}
                                      onChange={e => setNewTopicName(e.target.value)}
                                      placeholder="নতুন টপিকের নাম লিখুন..."
                                      className="sm:col-span-6 border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                                    />
                                    <input
                                      value={newTopicPage}
                                      onChange={e => setNewTopicPage(e.target.value)}
                                      placeholder="Page (e.g. 22-30)"
                                      className="sm:col-span-2 border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                                    />
                                    <button type="submit" className="sm:col-span-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold py-1.5">
                                      Add Topic
                                    </button>
                                  </form>
                                )}

                                {topics.length === 0 ? (
                                  <div className="text-xs text-slate-500 py-3 text-center">
                                    এই অধ্যায়ে এখনো কোনো টপিক নেই। উপরের <b>+ Add Topic</b> বাটনে ক্লিক করে যোগ করুন।
                                  </div>
                                ) : (
                                  topics.map(tp => {
                                    const directSess = sessionsByTopicId.get(tp.topicId) || [];
                                    const inheritedSess = directSess.length === 0 ? chapterSess : [];
                                    const subTopics = tp.subTopics || [];
                                    const draft = subTopicDrafts[tp.topicId] || { title: '', page: '', notes: '' };
                                    const isEditingThisTopic = editingTopicId === tp.topicId;

                                    return (
                                      <div
                                        key={tp.topicId}
                                        className="rounded-xl border border-slate-200 p-3.5 bg-white hover:border-sky-200 transition space-y-3"
                                      >
                                        {/* Topic Top Row: Metadata + Schedule Badges */}
                                        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3">
                                          <div className="space-y-1.5 flex-1">
                                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                              <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-[#1B365D]">
                                                {tp.topicId}
                                              </span>
                                              <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-900 font-semibold">
                                                {tp.topicNo}
                                              </span>
                                              {tp.pageNumber && (
                                                <span className="px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600">
                                                  পৃষ্ঠা: {tp.pageNumber}
                                                </span>
                                              )}
                                              <span className={`px-2 py-0.5 rounded border font-semibold ${statusBadgeCls(tp.verification)}`}>
                                                {tp.verification}
                                              </span>
                                            </div>

                                            {isEditingThisTopic ? (
                                              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-2.5 space-y-2 text-xs">
                                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                                                  <input
                                                    value={editTopicNo}
                                                    onChange={e => setEditTopicNo(e.target.value)}
                                                    placeholder="Topic No."
                                                    className="sm:col-span-3 border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                                                  />
                                                  <input
                                                    value={editTopicName}
                                                    onChange={e => setEditTopicName(e.target.value)}
                                                    placeholder="Topic Title"
                                                    className="sm:col-span-6 border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold"
                                                  />
                                                  <input
                                                    value={editTopicPage}
                                                    onChange={e => setEditTopicPage(e.target.value)}
                                                    placeholder="Page"
                                                    className="sm:col-span-3 border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                                                  />
                                                </div>
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                  <select
                                                    value={editTopicVerification}
                                                    onChange={e => setEditTopicVerification(e.target.value as 'Verified' | 'Unverified')}
                                                    className="border border-slate-300 rounded-lg px-2.5 py-1 bg-white"
                                                  >
                                                    <option value="Verified">Verified</option>
                                                    <option value="Unverified">Unverified</option>
                                                  </select>
                                                  <div className="flex gap-1.5">
                                                    <button
                                                      onClick={() => setEditingTopicId(null)}
                                                      className="px-3 py-1 rounded-lg border bg-white text-slate-600"
                                                    >
                                                      Cancel
                                                    </button>
                                                    <button
                                                      onClick={() => handleSaveTopicEdit(tp)}
                                                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1"
                                                    >
                                                      <Check className="w-3.5 h-3.5" /> Save Topic
                                                    </button>
                                                  </div>
                                                </div>
                                              </div>
                                            ) : (
                                              <div className="flex items-start gap-2">
                                                <div className="text-sm font-bold text-slate-900 leading-snug">
                                                  {tp.topicName}
                                                </div>
                                                <button
                                                  onClick={() => {
                                                    setEditingTopicId(tp.topicId);
                                                    setEditTopicNo(tp.topicNo);
                                                    setEditTopicName(tp.topicName);
                                                    setEditTopicPage(tp.pageNumber);
                                                    setEditTopicVerification(tp.verification === 'Unverified' ? 'Unverified' : 'Verified');
                                                  }}
                                                  className="p-1 rounded-lg text-slate-400 hover:text-[#1B365D] hover:bg-slate-100 shrink-0 no-print"
                                                  title="Edit Topic"
                                                >
                                                  <Edit3 className="w-3.5 h-3.5" />
                                                </button>
                                              </div>
                                            )}
                                          </div>

                                          {/* Right Panel: Scheduled Date & Assigned Teacher ("কোন দিন কে ক্লাস নিবেন") */}
                                          <div className="xl:w-[440px] shrink-0 bg-slate-50/90 border border-slate-200 rounded-xl p-2.5 space-y-2 text-xs">
                                            <div className="flex items-center justify-between gap-2">
                                              <span className="font-bold text-[#1B365D] flex items-center gap-1 text-[11px]">
                                                <Calendar className="w-3.5 h-3.5 text-sky-700" /> কোন দিন ও কোন শিক্ষক ক্লাস নিবেন:
                                              </span>
                                              <button
                                                onClick={() => {
                                                  setLinkingTopicId(prev => (prev === tp.topicId ? null : tp.topicId));
                                                  setLinkSessionSearch('');
                                                }}
                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-slate-300 hover:border-[#1B365D] text-[#1B365D] text-[10px] font-bold no-print"
                                              >
                                                <Link2 className="w-3 h-3" /> {directSess.length > 0 ? '+ Link Another Day' : '+ Assign Day & Teacher'}
                                              </button>
                                            </div>

                                            {directSess.length > 0 ? (
                                              <div className="space-y-1.5">
                                                {directSess.map(s => {
                                                  const tName = teacherMap.get(s.teacherId)?.teacherName || s.teacherId;
                                                  const rName = roomMap.get(s.roomId)?.roomName || s.roomId;
                                                  return (
                                                    <button
                                                      key={s.classId}
                                                      onClick={() => onOpenSessionModal(s)}
                                                      className="w-full text-left flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-sky-400 hover:bg-sky-50/50 transition"
                                                      title="Click to edit teacher, date, period, room or status"
                                                    >
                                                      <div className="space-y-0.5">
                                                        <div className="font-bold text-slate-900">
                                                          {formatDateWithDay(s.scheduledDate)} • <span className="text-[#1B365D]">{s.periodId}</span> ({s.startTime}–{s.endTime})
                                                        </div>
                                                        <div className="text-[11px] text-sky-900 font-semibold flex items-center gap-2">
                                                          <span>👨‍🏫 {tName}</span>
                                                          <span className="text-slate-400">•</span>
                                                          <span className="text-slate-600">{rName} ({s.classId})</span>
                                                        </div>
                                                      </div>
                                                      <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${statusBadgeCls(s.classStatus)}`}>
                                                        {s.classStatus}
                                                      </span>
                                                    </button>
                                                  );
                                                })}
                                              </div>
                                            ) : inheritedSess.length > 0 ? (
                                              <div className="space-y-1 text-[11px] text-slate-700">
                                                <div className="text-amber-800 font-semibold">
                                                  অধ্যায়ভিত্তিক নির্ধারিত ক্লাস ({inheritedSess.length}টি — সরাসরি টপিকে লিংক করতে &quot;Assign Day&quot; চাপুন):
                                                </div>
                                                {inheritedSess.slice(0, 3).map(s => (
                                                  <button
                                                    key={s.classId}
                                                    onClick={() => onOpenSessionModal(s)}
                                                    className="w-full text-left px-2 py-1 rounded bg-white border border-amber-200 hover:border-amber-400 flex items-center justify-between gap-2"
                                                  >
                                                    <span>
                                                      {formatDateWithDay(s.scheduledDate)} ({s.periodId}) — <b>{teacherMap.get(s.teacherId)?.teacherName}</b>
                                                    </span>
                                                    <span className="text-[10px] font-mono text-slate-500">{s.classId}</span>
                                                  </button>
                                                ))}
                                              </div>
                                            ) : (
                                              <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                                                এই টপিকে এখনো নির্দিষ্ট ক্লাস সেশন লিংক করা হয়নি।
                                                {bookFaculty.primary.length > 0 && (
                                                  <div className="mt-0.5 text-slate-700">
                                                    সম্ভাব্য শিক্ষক: <b>{bookFaculty.primary.join(', ')}</b>
                                                  </div>
                                                )}
                                              </div>
                                            )}

                                            {/* Quick Session Assignment Picker */}
                                            {linkingTopicId === tp.topicId && (
                                              <div className="bg-white border border-[#1B365D]/30 rounded-xl p-2.5 space-y-2 shadow-sm no-print">
                                                <div className="flex items-center justify-between gap-2">
                                                  <span className="font-bold text-[#1B365D] text-[11px]">
                                                    ক্লাস সেশনের সাথে এই টপিক লিংক করুন ({activeBook.courseName})
                                                  </span>
                                                  <button onClick={() => setLinkingTopicId(null)} className="text-slate-400 hover:text-slate-700">
                                                    <X className="w-3.5 h-3.5" />
                                                  </button>
                                                </div>
                                                <input
                                                  value={linkSessionSearch}
                                                  onChange={e => setLinkSessionSearch(e.target.value)}
                                                  placeholder="তারিখ (2026-11-15), শিক্ষক বা বিষয় লিখুন..."
                                                  className="w-full border border-slate-300 rounded-lg px-2 py-1 text-[11px]"
                                                />
                                                <div className="max-h-40 overflow-y-auto space-y-1">
                                                  {linkableSessions.map(ls => (
                                                    <button
                                                      key={ls.classId}
                                                      onClick={() => {
                                                        onAssignSessionTopic(ls.classId, activeBook.bookId, tp.chapterId, tp.topicId);
                                                        setLinkingTopicId(null);
                                                      }}
                                                      className="w-full text-left px-2 py-1.5 rounded-lg border border-slate-200 hover:bg-sky-50 hover:border-sky-300 flex items-center justify-between gap-2 text-[11px]"
                                                    >
                                                      <div>
                                                        <span className="font-bold text-[#1B365D]">{ls.scheduledDate} ({ls.periodId})</span>
                                                        <span className="text-slate-600 ml-1.5">• {teacherMap.get(ls.teacherId)?.teacherName}</span>
                                                        <div className="text-[10px] text-slate-500">
                                                          {subjectMap.get(ls.subjectId)?.subjectName} ({ls.classId})
                                                        </div>
                                                      </div>
                                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold shrink-0">
                                                        Assign
                                                      </span>
                                                    </button>
                                                  ))}
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        </div>

                                        {/* Sub-Topics Area ("সাব-টপিক সমূহ") */}
                                        <div className="border-t border-slate-100 pt-2.5 space-y-2">
                                          <div className="flex items-center justify-between text-[11px]">
                                            <span className="font-bold text-slate-700">
                                              সাব-টপিক তালিকা (Sub-Topics — {subTopics.length})
                                            </span>
                                            {subTopics.length > 0 && (
                                              <span className="text-emerald-700 font-semibold">
                                                {subTopics.filter(s => s.completed).length}/{subTopics.length} Covered
                                              </span>
                                            )}
                                          </div>

                                          {subTopics.length > 0 && (
                                            <div className="space-y-1.5 pl-1">
                                              {subTopics.map((st, sIdx) => {
                                                const subKey = `${tp.topicId}|${st.subTopicId}`;
                                                const assignedSess = st.assignedSessionId
                                                  ? db.classSessions.find(s => s.classId === st.assignedSessionId)
                                                  : null;

                                                return (
                                                  <div
                                                    key={st.subTopicId}
                                                    className={`rounded-lg border px-2.5 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                                                      st.completed ? 'bg-emerald-50/60 border-emerald-200' : 'bg-slate-50/70 border-slate-200'
                                                    }`}
                                                  >
                                                    {editingSubKey === subKey ? (
                                                      <div className="flex flex-wrap items-center gap-1.5 flex-1">
                                                        <input
                                                          value={editSubTitle}
                                                          onChange={e => setEditSubTitle(e.target.value)}
                                                          className="flex-1 min-w-[180px] border rounded px-2 py-1 bg-white"
                                                        />
                                                        <input
                                                          value={editSubPage}
                                                          onChange={e => setEditSubPage(e.target.value)}
                                                          placeholder="Page"
                                                          className="w-20 border rounded px-2 py-1 bg-white"
                                                        />
                                                        <input
                                                          value={editSubNotes}
                                                          onChange={e => setEditSubNotes(e.target.value)}
                                                          placeholder="Note"
                                                          className="w-32 border rounded px-2 py-1 bg-white"
                                                        />
                                                        <button
                                                          onClick={() => handleSaveSubTopicEdit(tp, st.subTopicId)}
                                                          className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                                                        >
                                                          Save
                                                        </button>
                                                        <button
                                                          onClick={() => setEditingSubKey(null)}
                                                          className="px-2 py-1 rounded border bg-white text-slate-600"
                                                        >
                                                          Cancel
                                                        </button>
                                                      </div>
                                                    ) : (
                                                      <>
                                                        <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-[200px]">
                                                          <input
                                                            type="checkbox"
                                                            checked={Boolean(st.completed)}
                                                            onChange={() => handleToggleSubTopicDone(tp, st.subTopicId)}
                                                            className="rounded border-slate-300"
                                                          />
                                                          <span className="font-mono text-[10px] text-slate-400">#{sIdx + 1}</span>
                                                          <span className={`font-medium ${st.completed ? 'line-through text-slate-500' : 'text-slate-800'}`}>
                                                            {st.title}
                                                          </span>
                                                          {st.pageNumber && (
                                                            <span className="text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-500">
                                                              p. {st.pageNumber}
                                                            </span>
                                                          )}
                                                          {st.notes && (
                                                            <span className="text-[10px] text-slate-500 italic">({st.notes})</span>
                                                          )}
                                                        </label>

                                                        <div className="flex items-center gap-1.5 no-print">
                                                          {directSess.length > 0 && (
                                                            <select
                                                              value={st.assignedSessionId || ''}
                                                              onChange={e => handleAssignSubTopicSession(tp, st.subTopicId, e.target.value)}
                                                              className="text-[10px] border border-slate-200 rounded px-1.5 py-0.5 bg-white text-slate-700"
                                                              title="Assign this sub-topic to a specific period/session of this topic"
                                                            >
                                                              <option value="">Same as Topic Schedule</option>
                                                              {directSess.map(ds => (
                                                                <option key={ds.classId} value={ds.classId}>
                                                                  {ds.scheduledDate} {ds.periodId} ({teacherMap.get(ds.teacherId)?.teacherName})
                                                                </option>
                                                              ))}
                                                            </select>
                                                          )}
                                                          {assignedSess && (
                                                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-100 text-[#1B365D] font-semibold">
                                                              {assignedSess.scheduledDate} • {assignedSess.periodId}
                                                            </span>
                                                          )}
                                                          <button
                                                            onClick={() => {
                                                              setEditingSubKey(subKey);
                                                              setEditSubTitle(st.title);
                                                              setEditSubPage(st.pageNumber || '');
                                                              setEditSubNotes(st.notes || '');
                                                            }}
                                                            className="p-1 rounded text-slate-400 hover:text-[#1B365D] hover:bg-white"
                                                            title="Edit Sub-Topic"
                                                          >
                                                            <Edit3 className="w-3 h-3" />
                                                          </button>
                                                          <button
                                                            onClick={() => handleDeleteSubTopic(tp, st.subTopicId)}
                                                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-white"
                                                            title="Remove Sub-Topic"
                                                          >
                                                            <Trash2 className="w-3 h-3" />
                                                          </button>
                                                        </div>
                                                      </>
                                                    )}
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          )}

                                          {/* Inline + Add Sub-Topic Bar */}
                                          <form
                                            onSubmit={e => {
                                              e.preventDefault();
                                              handleAddSubTopic(tp);
                                            }}
                                            className="flex flex-wrap items-center gap-1.5 text-xs no-print"
                                          >
                                            <input
                                              value={draft.title}
                                              onChange={e =>
                                                setSubTopicDrafts(prev => ({
                                                  ...prev,
                                                  [tp.topicId]: { ...draft, title: e.target.value }
                                                }))
                                              }
                                              placeholder="+ নতুন সাব-টপিক লিখুন (যেমন: উদাহরণ, অনুশীলনী বা MCQ আলোচনা)..."
                                              className="flex-1 min-w-[200px] border border-slate-200 focus:border-[#1B365D] rounded-lg px-2.5 py-1.5 bg-slate-50/60 focus:bg-white outline-none"
                                            />
                                            <input
                                              value={draft.page}
                                              onChange={e =>
                                                setSubTopicDrafts(prev => ({
                                                  ...prev,
                                                  [tp.topicId]: { ...draft, page: e.target.value }
                                                }))
                                              }
                                              placeholder="Page"
                                              className="w-20 border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50/60 focus:bg-white outline-none"
                                            />
                                            <input
                                              value={draft.notes}
                                              onChange={e =>
                                                setSubTopicDrafts(prev => ({
                                                  ...prev,
                                                  [tp.topicId]: { ...draft, notes: e.target.value }
                                                }))
                                              }
                                              placeholder="Note (optional)"
                                              className="w-32 border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50/60 focus:bg-white outline-none"
                                            />
                                            <button
                                              type="submit"
                                              disabled={!draft.title.trim()}
                                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B365D] hover:bg-sky-900 disabled:opacity-40 text-white font-semibold"
                                            >
                                              <Plus className="w-3.5 h-3.5" /> Add Sub-Topic
                                            </button>
                                          </form>
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                /* Chronological Day-by-Day Teaching Schedule View for Selected Book */
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3 overflow-x-auto">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-[#1B365D] text-sm">
                        Day-by-Day Class Schedule for {activeBook.bookName} ({bookDirectSessions.length} Classes)
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        তারিখ অনুযায়ী কোন দিন কোন শিক্ষক ও কোন টপিক পড়াবেন — এখান থেকেই টপিক বা শিক্ষক পরিবর্তন করতে পারবেন।
                      </p>
                    </div>
                  </div>
                  {bookDirectSessions.length === 0 ? (
                    <div className="text-xs text-slate-500 p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
                      এই বইয়ের সাথে এখনো কোনো নির্ধারিত ক্লাস সেশন লিংক করা হয়নি। <b>Topics & Sub-Topics</b> ভিউ থেকে বা Class Distribution থেকে সেশন লিংক করুন।
                    </div>
                  ) : (
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-[#1B365D] text-white">
                          <th className="p-2 text-left">Class ID</th>
                          <th className="p-2 text-left">Date & Day</th>
                          <th className="p-2 text-center">Period</th>
                          <th className="p-2 text-left">Teacher</th>
                          <th className="p-2 text-center">Room</th>
                          <th className="p-2 text-left">Assigned Topic (Change)</th>
                          <th className="p-2 text-center">Status</th>
                          <th className="p-2 text-center no-print">Edit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookDirectSessions.map(s => {
                          const tName = teacherMap.get(s.teacherId)?.teacherName || s.teacherId;
                          const rName = roomMap.get(s.roomId)?.roomName || s.roomId;
                          const matchedTopic = bookTopics.find(t => t.topicId === s.topicId);
                          return (
                            <tr key={s.classId} className="border-b border-slate-100 hover:bg-slate-50">
                              <td className="p-2 font-mono text-[11px]">{s.classId}</td>
                              <td className="p-2 font-semibold whitespace-nowrap">{formatDateWithDay(s.scheduledDate)}</td>
                              <td className="p-2 text-center">
                                <span className="font-bold text-[#1B365D]">{s.periodId}</span>
                                <div className="text-[10px] text-slate-400 flex items-center justify-center gap-0.5">
                                  <Clock className="w-2.5 h-2.5" /> {s.startTime}
                                </div>
                              </td>
                              <td className="p-2 font-semibold text-sky-900">{tName}</td>
                              <td className="p-2 text-center">{rName}</td>
                              <td className="p-2">
                                <select
                                  value={s.topicId}
                                  onChange={e => {
                                    const tp = bookTopics.find(x => x.topicId === e.target.value);
                                    if (tp) onAssignSessionTopic(s.classId, tp.bookId, tp.chapterId, tp.topicId);
                                  }}
                                  className="border border-slate-200 rounded-lg px-2 py-1 bg-amber-50/60 max-w-[260px] text-[11px]"
                                >
                                  {!matchedTopic && (
                                    <option value={s.topicId}>{s.topicId} (Current)</option>
                                  )}
                                  {bookTopics.map(tp => (
                                    <option key={tp.topicId} value={tp.topicId}>
                                      {tp.topicNo}: {tp.topicName.slice(0, 60)}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-2 text-center">
                                <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${statusBadgeCls(s.classStatus)}`}>
                                  {s.classStatus}
                                </span>
                              </td>
                              <td className="p-2 text-center no-print">
                                <button
                                  onClick={() => onOpenSessionModal(s)}
                                  className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-[#1B365D]"
                                  title="Edit Date, Teacher, Period or Status"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
