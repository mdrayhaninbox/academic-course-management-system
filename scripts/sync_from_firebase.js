const fs = require('fs');
const path = require('path');

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'academic-course-mgmt-2026';
const BASE_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
const DATA_DB = path.join(__dirname, '..', 'data', 'academic_db.json');
const PUBLIC_DB = path.join(__dirname, '..', 'public', 'academic_db.json');

function decodeFirestoreValue(val) {
  if (!val || typeof val !== 'object') return null;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(decodeFirestoreValue);
  if ('mapValue' in val) {
    const out = {};
    const fields = val.mapValue.fields || {};
    for (const [k, v] of Object.entries(fields)) out[k] = decodeFirestoreValue(v);
    return out;
  }
  return null;
}

async function fetchCollection(col) {
  const docs = [];
  let pageToken = '';
  do {
    const url = `${BASE_URL}/${col}?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetch(url);
    if (!res.ok) {
      if (res.status === 404) return docs;
      throw new Error(`Firestore GET ${col} failed (${res.status}): ${await res.text()}`);
    }
    const json = await res.json();
    for (const d of json.documents || []) {
      const id = d.name.split('/').pop();
      docs.push({ id, data: decodeFirestoreValue({ mapValue: { fields: d.fields || {} } }) });
    }
    pageToken = json.nextPageToken || '';
  } while (pageToken);
  return docs;
}

async function main() {
  if (!fs.existsSync(DATA_DB)) {
    throw new Error('data/academic_db.json not found. Run npm run sync:data first.');
  }
  const db = JSON.parse(fs.readFileSync(DATA_DB, 'utf8'));

  const [sessionDocs, curriculumDocs, overrideDocs, auditDocs] = await Promise.all([
    fetchCollection('session_edits'),
    fetchCollection('curriculum_edits'),
    fetchCollection('academic_overrides'),
    fetchCollection('audit_logs')
  ]);

  const sessionMap = new Map(sessionDocs.map(d => [d.id, d.data]));
  let updatedSessions = 0;
  db.classSessions = db.classSessions.map(s => {
    const ed = sessionMap.get(s.classId);
    if (!ed) return s;
    updatedSessions++;
    return {
      ...s,
      classStatus: ed.classStatus ?? s.classStatus,
      teacherId: ed.teacherId ?? s.teacherId,
      roomId: ed.roomId ?? s.roomId,
      periodId: ed.periodId ?? s.periodId,
      scheduledDate: ed.scheduledDate ?? s.scheduledDate,
      startTime: ed.startTime ?? s.startTime,
      endTime: ed.endTime ?? s.endTime,
      bookId: ed.bookId || s.bookId,
      chapterId: ed.chapterId || s.chapterId,
      topicId: ed.topicId || s.topicId,
      completionDate: ed.completionDate ?? s.completionDate,
      actualDuration: ed.actualDuration ?? s.actualDuration,
      remarks: ed.remarks ?? s.remarks,
      lastModifiedDate: ed.lastModifiedDate ?? s.lastModifiedDate
    };
  });

  // Merge curriculum edits (books, chapters, topics + subTopics)
  const bookMap = new Map((db.books || []).map(b => [b.bookId, b]));
  const chapMap = new Map((db.chapters || []).map(c => [c.chapterId, c]));
  const topicMap = new Map((db.topics || []).map(t => [t.topicId, t]));
  for (const doc of curriculumDocs) {
    const { entityType, data } = doc.data || {};
    if (!data) continue;
    if (entityType === 'book' && data.bookId) bookMap.set(data.bookId, { ...bookMap.get(data.bookId), ...data });
    if (entityType === 'chapter' && data.chapterId) chapMap.set(data.chapterId, { ...chapMap.get(data.chapterId), ...data });
    if (entityType === 'topic' && data.topicId) topicMap.set(data.topicId, { ...topicMap.get(data.topicId), ...data });
  }
  db.books = Array.from(bookMap.values());
  db.chapters = Array.from(chapMap.values());
  db.topics = Array.from(topicMap.values());
  const seenTocIds = new Set();
  db.tocEntries = (db.tocEntries || []).map(entry => {
    seenTocIds.add(entry.topicId);
    const liveTp = topicMap.get(entry.topicId);
    const liveCh = chapMap.get(entry.chapterId);
    const liveBk = bookMap.get(entry.bookId);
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
  for (const tp of db.topics) {
    if (!seenTocIds.has(tp.topicId)) {
      const ch = chapMap.get(tp.chapterId);
      const bk = bookMap.get(tp.bookId);
      db.tocEntries.push({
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

  for (const ov of overrideDocs) {
    if (ov.id === 'availability' && ov.data.byTeacherId) {
      db.availability = db.availability.map(a =>
        ov.data.byTeacherId[a.teacherId] ? { ...a, ...ov.data.byTeacherId[a.teacherId] } : a
      );
    } else if (ov.id === 'distribution' && ov.data.byDistId) {
      db.classDistribution = db.classDistribution.map(d => {
        const patch = ov.data.byDistId[d.distId];
        if (!patch) return d;
        return {
          ...d,
          approvedClasses: patch.approvedClasses,
          adjustment: patch.approvedClasses - d.proposedClasses,
          approvalStatus: patch.approvalStatus
        };
      });
    } else if (ov.id === 'short_courses' && Array.isArray(ov.data.sessions)) {
      db.shortCourseSessions = ov.data.sessions;
    } else if (ov.id === 'courses' && Array.isArray(ov.data.courses)) {
      db.courses = ov.data.courses;
    } else if (ov.id === 'holidays' && Array.isArray(ov.data.holidays)) {
      db.holidays = ov.data.holidays;
    } else if (ov.id === 'setup' && ov.data.setup) {
      db.setup = ov.data.setup;
    }
  }

  const auditMap = new Map(db.auditLog.map(l => [l.changeId, l]));
  for (const l of auditDocs) {
    auditMap.set(l.id, {
      changeId: l.data.changeId || l.id,
      classId: l.data.classId || '',
      oldValue: l.data.oldValue || '',
      newValue: l.data.newValue || '',
      changedField: l.data.changedField || '',
      modifiedBy: l.data.modifiedBy || '',
      modificationDate: l.data.modificationDate || '',
      reason: l.data.reason || ''
    });
  }
  db.auditLog = Array.from(auditMap.values());

  fs.writeFileSync(DATA_DB, JSON.stringify(db, null, 2));
  fs.writeFileSync(PUBLIC_DB, JSON.stringify(db, null, 2));
  console.log(`Synced from Firestore (${PROJECT_ID}): ${updatedSessions} session edits, ${curriculumDocs.length} curriculum edits, ${overrideDocs.length} override docs, ${auditDocs.length} cloud audit logs.`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
