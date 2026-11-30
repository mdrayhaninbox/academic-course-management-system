import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  writeBatch
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { firestoreDb } from './firebase';
import {
  AcademicDB,
  AuditEntry,
  Book,
  Chapter,
  ClassDistribution,
  ClassSession,
  Course,
  Holiday,
  SetupConfig,
  ShortCourseSession,
  SubTopic,
  TeacherAvailability,
  TopicItem
} from './types';

export interface SessionEditPayload {
  classId: string;
  classStatus: ClassSession['classStatus'];
  teacherId: string;
  roomId: string;
  periodId: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  bookId?: string;
  chapterId?: string;
  topicId?: string;
  completionDate: string;
  actualDuration: number;
  remarks: string;
  lastModifiedDate: string;
  updatedByUid: string;
  updatedByEmail: string;
  updatedAt: string;
}

export interface CurriculumEditDoc {
  itemId: string;
  entityType: 'book' | 'chapter' | 'topic';
  data: Book | Chapter | TopicItem;
  updatedByUid: string;
  updatedByEmail: string;
  updatedAt: string;
}

export interface CloudSyncMeta {
  version: string;
  lastSyncedAt: string;
  lastSyncedByUid: string;
  lastSyncedByEmail: string;
  totalSessions: number;
  note: string;
}

export interface CloudSnapshotState {
  sessionEdits: Record<string, SessionEditPayload>;
  curriculumBooks: Record<string, Book>;
  curriculumChapters: Record<string, Chapter>;
  curriculumTopics: Record<string, TopicItem>;
  availabilityByTeacherId: Record<string, TeacherAvailability>;
  distributionById: Record<string, Pick<ClassDistribution, 'approvedClasses' | 'approvalStatus'>>;
  shortCourseSessions: ShortCourseSession[] | null;
  courses: Course[] | null;
  holidays: Holiday[] | null;
  setup: SetupConfig | null;
  auditLogs: AuditEntry[];
  syncMeta: CloudSyncMeta | null;
}

export function applyCloudStateToDb(baseDb: AcademicDB, cloud: CloudSnapshotState): AcademicDB {
  const existingIds = new Set(baseDb.classSessions.map(s => s.classId));
  const mergedSessions = baseDb.classSessions.map(s => {
    const edit = cloud.sessionEdits[s.classId];
    if (!edit) return s;
    return {
      ...s,
      classStatus: edit.classStatus,
      teacherId: edit.teacherId,
      roomId: edit.roomId,
      periodId: edit.periodId,
      scheduledDate: edit.scheduledDate,
      startTime: edit.startTime,
      endTime: edit.endTime,
      bookId: edit.bookId || s.bookId,
      chapterId: edit.chapterId || s.chapterId,
      topicId: edit.topicId || s.topicId,
      completionDate: edit.completionDate,
      actualDuration: edit.actualDuration,
      remarks: edit.remarks,
      lastModifiedDate: edit.lastModifiedDate
    };
  });

  // Also include newly imported/added sessions from Firestore if not in baseline
  for (const [id, ed] of Object.entries(cloud.sessionEdits)) {
    if (!existingIds.has(id)) {
      mergedSessions.push({
        classId: ed.classId,
        courseId: 'C01',
        subjectId: 'SUB-01',
        teacherId: ed.teacherId,
        bookId: ed.bookId || 'BK-009',
        chapterId: ed.chapterId || 'CHP-0076',
        topicId: ed.topicId || 'TOP-0105',
        originalDate: ed.scheduledDate,
        scheduledDate: ed.scheduledDate,
        periodId: ed.periodId,
        startTime: ed.startTime,
        endTime: ed.endTime,
        duration: baseDb.setup.classDurationMinutes || 120,
        roomId: ed.roomId,
        classType: 'Make-up',
        sessionNumber: mergedSessions.length + 1,
        originalRoutineId: '',
        modificationReference: 'Cloud Added',
        classStatus: ed.classStatus,
        completionDate: ed.completionDate,
        actualDuration: ed.actualDuration,
        remarks: ed.remarks,
        createdDate: ed.lastModifiedDate,
        lastModifiedDate: ed.lastModifiedDate
      });
    }
  }

  // Merge curriculum overrides & additions (books -> chapters -> topics/subTopics -> tocEntries)
  const bookMap = new Map(baseDb.books.map(b => [b.bookId, b]));
  for (const bk of Object.values(cloud.curriculumBooks)) {
    bookMap.set(bk.bookId, { ...bookMap.get(bk.bookId), ...bk });
  }
  const mergedBooks = Array.from(bookMap.values());

  const chapMap = new Map(baseDb.chapters.map(c => [c.chapterId, c]));
  for (const ch of Object.values(cloud.curriculumChapters)) {
    chapMap.set(ch.chapterId, { ...chapMap.get(ch.chapterId), ...ch });
  }
  const mergedChapters = Array.from(chapMap.values());

  const topicMap = new Map(baseDb.topics.map(t => [t.topicId, t]));
  for (const tp of Object.values(cloud.curriculumTopics)) {
    topicMap.set(tp.topicId, { ...topicMap.get(tp.topicId), ...tp });
  }
  const mergedTopics = Array.from(topicMap.values());

  // Recompute counts cleanly & mirror changes into tocEntries
  const finalChapMap = new Map(mergedChapters.map(c => [c.chapterId, c]));
  const finalBookMap = new Map(mergedBooks.map(b => [b.bookId, b]));
  const seenTocIds = new Set<string>();
  const mergedToc = baseDb.tocEntries.map(entry => {
    seenTocIds.add(entry.topicId);
    const liveTp = topicMap.get(entry.topicId);
    const liveCh = finalChapMap.get(entry.chapterId);
    const liveBk = finalBookMap.get(entry.bookId);
    if (!liveTp && !liveCh && !liveBk) return entry;
    return {
      ...entry,
      bookName: liveBk?.bookName || entry.bookName,
      subjectName: liveBk?.subjectName || entry.subjectName,
      chapterNo: liveCh?.chapterNo || entry.chapterNo,
      chapterName: liveCh?.chapterName || entry.chapterName,
      topicNo: liveTp?.topicNo || entry.topicNo,
      topicName: liveTp?.topicName || entry.topicName,
      pageNumber: liveTp?.pageNumber || entry.pageNumber,
      verification: liveTp?.verification || entry.verification,
      subTopics: liveTp?.subTopics || entry.subTopics
    };
  });
  for (const tp of mergedTopics) {
    if (!seenTocIds.has(tp.topicId)) {
      const ch = finalChapMap.get(tp.chapterId);
      const bk = finalBookMap.get(tp.bookId);
      mergedToc.push({
        fileId: bk?.sourceFileId || 'WEB-ADDED',
        bookId: tp.bookId,
        fileName: 'Course Content Manager',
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
        sourceReference: tp.sourceReference || 'Course Content Manager',
        verification: tp.verification,
        subTopics: tp.subTopics
      });
    }
  }

  const availability = baseDb.availability.map(av => {
    const ov = cloud.availabilityByTeacherId[av.teacherId];
    return ov ? { ...av, ...ov } : av;
  });

  const classDistribution = baseDb.classDistribution.map(d => {
    const ov = cloud.distributionById[d.distId];
    if (!ov) return d;
    return {
      ...d,
      approvedClasses: ov.approvedClasses,
      adjustment: ov.approvedClasses - d.proposedClasses,
      approvalStatus: ov.approvalStatus
    };
  });

  const mergedAuditMap = new Map<string, AuditEntry>();
  for (const log of cloud.auditLogs) {
    mergedAuditMap.set(log.changeId, log);
  }
  for (const log of baseDb.auditLog) {
    if (!mergedAuditMap.has(log.changeId)) mergedAuditMap.set(log.changeId, log);
  }
  const auditLog = Array.from(mergedAuditMap.values()).sort(
    (a, b) => b.modificationDate.localeCompare(a.modificationDate) || b.changeId.localeCompare(a.changeId)
  );

  return {
    ...baseDb,
    setup: cloud.setup ?? baseDb.setup,
    courses: cloud.courses ?? baseDb.courses,
    holidays: cloud.holidays ?? baseDb.holidays,
    books: mergedBooks,
    chapters: mergedChapters,
    topics: mergedTopics,
    tocEntries: mergedToc,
    classSessions: mergedSessions,
    availability,
    classDistribution,
    shortCourseSessions: cloud.shortCourseSessions ?? baseDb.shortCourseSessions,
    auditLog
  };
}

export function subscribeToCloudAcademicState(
  onUpdate: (state: CloudSnapshotState) => void,
  onError: (message: string) => void
): () => void {
  const current: CloudSnapshotState = {
    sessionEdits: {},
    curriculumBooks: {},
    curriculumChapters: {},
    curriculumTopics: {},
    availabilityByTeacherId: {},
    distributionById: {},
    shortCourseSessions: null,
    courses: null,
    holidays: null,
    setup: null,
    auditLogs: [],
    syncMeta: null
  };

  const emit = () => onUpdate({ ...current });

  const unsubSessions = onSnapshot(
    collection(firestoreDb, 'session_edits'),
    snap => {
      const next: Record<string, SessionEditPayload> = {};
      snap.forEach(d => {
        next[d.id] = d.data() as SessionEditPayload;
      });
      current.sessionEdits = next;
      emit();
    },
    err => onError(err.message)
  );

  const unsubCurriculum = onSnapshot(
    collection(firestoreDb, 'curriculum_edits'),
    snap => {
      const books: Record<string, Book> = {};
      const chapters: Record<string, Chapter> = {};
      const topics: Record<string, TopicItem> = {};
      snap.forEach(d => {
        const docData = d.data() as CurriculumEditDoc;
        if (docData.entityType === 'book' && docData.data) {
          const b = docData.data as Book;
          books[b.bookId || d.id] = b;
        } else if (docData.entityType === 'chapter' && docData.data) {
          const c = docData.data as Chapter;
          chapters[c.chapterId || d.id] = c;
        } else if (docData.entityType === 'topic' && docData.data) {
          const t = docData.data as TopicItem;
          topics[t.topicId || d.id] = t;
        }
      });
      current.curriculumBooks = books;
      current.curriculumChapters = chapters;
      current.curriculumTopics = topics;
      emit();
    },
    err => onError(err.message)
  );

  const unsubOverrides = onSnapshot(
    collection(firestoreDb, 'academic_overrides'),
    snap => {
      snap.forEach(d => {
        const data = d.data();
        if (d.id === 'availability' && data.byTeacherId) {
          current.availabilityByTeacherId = data.byTeacherId;
        } else if (d.id === 'distribution' && data.byDistId) {
          current.distributionById = data.byDistId;
        } else if (d.id === 'short_courses' && Array.isArray(data.sessions)) {
          current.shortCourseSessions = data.sessions;
        } else if (d.id === 'courses' && Array.isArray(data.courses)) {
          current.courses = data.courses;
        } else if (d.id === 'holidays' && Array.isArray(data.holidays)) {
          current.holidays = data.holidays;
        } else if (d.id === 'setup' && data.setup) {
          current.setup = data.setup as SetupConfig;
        }
      });
      emit();
    },
    err => onError(err.message)
  );

  const unsubAudit = onSnapshot(
    collection(firestoreDb, 'audit_logs'),
    snap => {
      const logs: AuditEntry[] = [];
      snap.forEach(d => {
        const x = d.data();
        logs.push({
          changeId: String(x.changeId || d.id),
          classId: String(x.classId || ''),
          oldValue: String(x.oldValue || ''),
          newValue: String(x.newValue || ''),
          changedField: String(x.changedField || ''),
          modifiedBy: String(x.modifiedBy || ''),
          modificationDate: String(x.modificationDate || ''),
          reason: String(x.reason || '')
        });
      });
      current.auditLogs = logs;
      emit();
    },
    err => onError(err.message)
  );

  const unsubMeta = onSnapshot(
    doc(firestoreDb, 'sync_meta', 'workbook_sync'),
    snap => {
      if (snap.exists()) {
        current.syncMeta = snap.data() as CloudSyncMeta;
        emit();
      }
    },
    err => onError(err.message)
  );

  return () => {
    unsubSessions();
    unsubCurriculum();
    unsubOverrides();
    unsubAudit();
    unsubMeta();
  };
}

function buildSessionPayload(session: ClassSession, user: User): SessionEditPayload {
  return {
    classId: session.classId,
    classStatus: session.classStatus,
    teacherId: session.teacherId,
    roomId: session.roomId,
    periodId: session.periodId,
    scheduledDate: session.scheduledDate,
    startTime: session.startTime,
    endTime: session.endTime,
    bookId: session.bookId || '',
    chapterId: session.chapterId || '',
    topicId: session.topicId || '',
    completionDate: session.completionDate || '',
    actualDuration: Number(session.actualDuration || 0),
    remarks: session.remarks || '',
    lastModifiedDate: session.lastModifiedDate || new Date().toISOString().slice(0, 10),
    updatedByUid: user.uid,
    updatedByEmail: user.email || '',
    updatedAt: new Date().toISOString()
  };
}

function sanitizeSubTopic(st: SubTopic): SubTopic {
  const clean: SubTopic = {
    subTopicId: String(st.subTopicId),
    title: String(st.title || ''),
    completed: Boolean(st.completed)
  };
  if (st.pageNumber) clean.pageNumber = String(st.pageNumber);
  if (st.notes) clean.notes = String(st.notes);
  if (st.assignedSessionId) clean.assignedSessionId = String(st.assignedSessionId);
  return clean;
}

export async function saveBookToCloud(book: Book, user: User) {
  const payload: Book = {
    bookId: String(book.bookId),
    bookName: String(book.bookName || ''),
    courseId: String(book.courseId || ''),
    courseName: String(book.courseName || ''),
    subjectId: String(book.subjectId || ''),
    subjectName: String(book.subjectName || ''),
    sourceFileId: String(book.sourceFileId || 'WEB-ADDED'),
    author: String(book.author || ''),
    publisher: String(book.publisher || ''),
    totalPages: Number(book.totalPages || 0),
    totalChapters: Number(book.totalChapters || 0),
    totalTopics: Number(book.totalTopics || 0),
    verificationStatus: String(book.verificationStatus || 'Verified'),
    status: String(book.status || 'Active')
  };
  await setDoc(doc(firestoreDb, 'curriculum_edits', payload.bookId), {
    itemId: payload.bookId,
    entityType: 'book',
    data: payload,
    updatedByUid: user.uid,
    updatedByEmail: user.email || '',
    updatedAt: new Date().toISOString()
  });
}

export async function saveChapterToCloud(chapter: Chapter, user: User) {
  const payload: Chapter = {
    chapterId: String(chapter.chapterId),
    bookId: String(chapter.bookId || ''),
    courseId: String(chapter.courseId || ''),
    subjectId: String(chapter.subjectId || ''),
    chapterNo: String(chapter.chapterNo || ''),
    chapterName: String(chapter.chapterName || ''),
    pageNumber: String(chapter.pageNumber || ''),
    topicCount: Number(chapter.topicCount || 0),
    verification: String(chapter.verification || 'Verified')
  };
  await setDoc(doc(firestoreDb, 'curriculum_edits', payload.chapterId), {
    itemId: payload.chapterId,
    entityType: 'chapter',
    data: payload,
    updatedByUid: user.uid,
    updatedByEmail: user.email || '',
    updatedAt: new Date().toISOString()
  });
}

function buildTopicDoc(topic: TopicItem, user: User): CurriculumEditDoc {
  const payload: TopicItem = {
    topicId: String(topic.topicId),
    chapterId: String(topic.chapterId || ''),
    bookId: String(topic.bookId || ''),
    courseId: String(topic.courseId || ''),
    subjectId: String(topic.subjectId || ''),
    topicNo: String(topic.topicNo || ''),
    topicName: String(topic.topicName || ''),
    pageNumber: String(topic.pageNumber || ''),
    sourceReference: String(topic.sourceReference || 'Course Content Manager'),
    verification: String(topic.verification || 'Verified'),
    subTopics: (topic.subTopics || []).map(sanitizeSubTopic)
  };
  return {
    itemId: payload.topicId,
    entityType: 'topic',
    data: payload,
    updatedByUid: user.uid,
    updatedByEmail: user.email || '',
    updatedAt: new Date().toISOString()
  };
}

export async function saveTopicToCloud(topic: TopicItem, user: User) {
  await setDoc(doc(firestoreDb, 'curriculum_edits', topic.topicId), buildTopicDoc(topic, user));
}

export async function applyBatchTopicsToCloud(topics: TopicItem[], user: User) {
  const CHUNK = 400;
  for (let i = 0; i < topics.length; i += CHUNK) {
    const batch = writeBatch(firestoreDb);
    for (const tp of topics.slice(i, i + CHUNK)) {
      batch.set(doc(firestoreDb, 'curriculum_edits', tp.topicId), buildTopicDoc(tp, user));
    }
    await batch.commit();
  }
}

export async function saveSessionEditToCloud(session: ClassSession, user: User) {
  await setDoc(doc(firestoreDb, 'session_edits', session.classId), buildSessionPayload(session, user));
}

export async function applyBatchSessionEditsToCloud(sessions: ClassSession[], user: User) {
  const CHUNK = 400;
  for (let i = 0; i < sessions.length; i += CHUNK) {
    const batch = writeBatch(firestoreDb);
    for (const s of sessions.slice(i, i + CHUNK)) {
      batch.set(doc(firestoreDb, 'session_edits', s.classId), buildSessionPayload(s, user));
    }
    await batch.commit();
  }
}

export async function saveAvailabilityToCloud(availability: TeacherAvailability[], user: User) {
  const byTeacherId: Record<string, TeacherAvailability> = {};
  for (const a of availability) byTeacherId[a.teacherId] = a;
  await setDoc(doc(firestoreDb, 'academic_overrides', 'availability'), {
    byTeacherId,
    updatedByUid: user.uid,
    updatedByEmail: user.email || '',
    updatedAt: new Date().toISOString()
  });
}

export async function saveDistributionToCloud(distList: ClassDistribution[], user: User) {
  const byDistId: Record<string, { approvedClasses: number; approvalStatus: string }> = {};
  for (const d of distList) {
    byDistId[d.distId] = {
      approvedClasses: Number(d.approvedClasses),
      approvalStatus: String(d.approvalStatus || '')
    };
  }
  await setDoc(doc(firestoreDb, 'academic_overrides', 'distribution'), {
    byDistId,
    updatedByUid: user.uid,
    updatedByEmail: user.email || '',
    updatedAt: new Date().toISOString()
  });
}

export async function saveShortCoursesToCloud(sessions: ShortCourseSession[], user: User) {
  await setDoc(doc(firestoreDb, 'academic_overrides', 'short_courses'), {
    sessions,
    updatedByUid: user.uid,
    updatedByEmail: user.email || '',
    updatedAt: new Date().toISOString()
  });
}

export async function saveCoursesToCloud(courses: Course[], user: User) {
  await setDoc(doc(firestoreDb, 'academic_overrides', 'courses'), {
    courses,
    updatedByUid: user.uid,
    updatedByEmail: user.email || '',
    updatedAt: new Date().toISOString()
  });
}

export async function saveHolidaysToCloud(holidays: Holiday[], user: User) {
  await setDoc(doc(firestoreDb, 'academic_overrides', 'holidays'), {
    holidays,
    updatedByUid: user.uid,
    updatedByEmail: user.email || '',
    updatedAt: new Date().toISOString()
  });
}

export async function saveSetupToCloud(setup: SetupConfig, user: User) {
  await setDoc(doc(firestoreDb, 'academic_overrides', 'setup'), {
    setup,
    updatedByUid: user.uid,
    updatedByEmail: user.email || '',
    updatedAt: new Date().toISOString()
  });
}

export async function appendAuditLogToCloud(entry: AuditEntry, user: User) {
  await setDoc(doc(firestoreDb, 'audit_logs', entry.changeId), {
    changeId: entry.changeId,
    classId: entry.classId,
    oldValue: entry.oldValue,
    newValue: entry.newValue,
    changedField: entry.changedField,
    modifiedBy: entry.modifiedBy,
    modifiedByUid: user.uid,
    modificationDate: entry.modificationDate,
    reason: entry.reason,
    createdAt: new Date().toISOString()
  });
}

export async function publishWorkbookSyncMeta(totalSessions: number, user: User, note = 'Synced via Web Console') {
  await setDoc(doc(firestoreDb, 'sync_meta', 'workbook_sync'), {
    version: '2.1.0',
    lastSyncedAt: new Date().toISOString(),
    lastSyncedByUid: user.uid,
    lastSyncedByEmail: user.email || '',
    totalSessions,
    note
  });
}
