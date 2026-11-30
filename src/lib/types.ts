export interface PeriodConfig {
  periodId: string;
  labelBn: string;
  start24: string;
  end24: string;
  startDisplay: string;
  endDisplay: string;
  durationMin: number;
}

export interface SetupConfig {
  startDate: string;
  endDate: string;
  totalCalendarDays: number;
  weeklyClassDays: number;
  classDurationMinutes: number;
  timeMode: 'AM' | 'PM';
  unverifiedAvailabilityMode: string;
  periods: PeriodConfig[];
}

export interface SourceFile {
  fileId: string;
  fileName: string;
  bookName: string;
  courseName: string;
  subjectName: string;
  author: string;
  publisher: string;
  totalPages: number;
  totalChapters: number;
  totalTopics: number;
  sourceReference: string;
  extractionStatus: string;
  verificationStatus: string;
}

export interface Course {
  courseId: string;
  courseName: string;
  courseType: 'Main' | 'Short';
  startDate: string;
  endDate: string;
  durationDays: number;
  allowedPeriods: string[];
  dailyTarget: number;
  weeklyTarget: number;
  sixMonthTarget: number;
  defaultRoomId: string;
  status: string;
  remarks: string;
}

export interface Subject {
  subjectId: string;
  courseId: string;
  courseName: string;
  slotNo: number;
  subjectName: string;
  subjectGroup: string;
  proposedClasses: number;
  verificationStatus: 'Verified' | 'Unverified';
  status: string;
  remarks: string;
}

export interface Teacher {
  teacherId: string;
  teacherName: string;
  subjectGroup: string;
  teachingSubjects: string;
  assignedCourses: string;
  dailyLimit: number;
  weeklyLimit: number;
  status: string;
  verificationStatus: string;
  remarks: string;
}

export interface TeacherAllocation {
  allocId: string;
  teacherId: string;
  teacherName: string;
  courseId: string;
  courseName: string;
  subjectId: string;
  subjectName: string;
  subjectGroup: string;
  role: string;
  eligiblePeriods: string;
  backupTeachers: string;
  status: string;
}

export type Weekday = 'Saturday' | 'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
export type AvailCode = 'OK' | '-' | 'Unverified';

export interface TeacherAvailability {
  availId: string;
  teacherId: string;
  teacherName: string;
  Saturday: AvailCode;
  Sunday: AvailCode;
  Monday: AvailCode;
  Tuesday: AvailCode;
  Wednesday: AvailCode;
  Thursday: AvailCode;
  Friday: AvailCode;
  verificationStatus: string;
  sourceReference: string;
}

export interface Book {
  bookId: string;
  bookName: string;
  courseId: string;
  courseName: string;
  subjectId: string;
  subjectName: string;
  sourceFileId: string;
  author: string;
  publisher: string;
  totalPages: number;
  totalChapters: number;
  totalTopics: number;
  verificationStatus: string;
  status: string;
}

export interface SubTopic {
  subTopicId: string;
  title: string;
  pageNumber?: string;
  notes?: string;
  completed?: boolean;
  assignedSessionId?: string;
}

export interface TopicItem {
  topicId: string;
  chapterId: string;
  bookId: string;
  courseId: string;
  subjectId: string;
  topicNo: string;
  topicName: string;
  pageNumber: string;
  sourceReference: string;
  verification: string;
  subTopics?: SubTopic[];
}

export interface Chapter {
  chapterId: string;
  bookId: string;
  courseId: string;
  subjectId: string;
  chapterNo: string;
  chapterName: string;
  pageNumber: string;
  topicCount: number;
  verification: string;
}

export interface TocEntry {
  fileId: string;
  bookId: string;
  fileName: string;
  bookName: string;
  courseId: string;
  courseName: string;
  subjectName: string;
  sectionName: string;
  chapterId: string;
  chapterNo: string;
  chapterName: string;
  topicId: string;
  topicNo: string;
  topicName: string;
  pageNumber: string;
  sourceReference: string;
  verification: string;
  subTopics?: SubTopic[];
}

export interface ClassDistribution {
  distId: string;
  courseId: string;
  courseName: string;
  subjectId: string;
  subjectName: string;
  subjectGroup: string;
  totalBooks: number;
  chaptersCount: number;
  topicsCount: number;
  proposedClasses: number;
  approvedClasses: number;
  adjustment: number;
  approvalStatus: string;
  verificationStatus: string;
  notes: string;
}

export interface Room {
  roomId: string;
  roomName: string;
  purpose: string;
  capacity: number;
  roomType: string;
  availability: string;
  status: string;
  remarks: string;
}

export interface Holiday {
  holidayId: string;
  date: string;
  holidayName: string;
  courseScope: string;
  status: string;
  remarks: string;
}

export interface ClassSession {
  classId: string;
  courseId: string;
  subjectId: string;
  teacherId: string;
  bookId: string;
  chapterId: string;
  topicId: string;
  originalDate: string;
  scheduledDate: string;
  periodId: string;
  startTime: string;
  endTime: string;
  duration: number;
  roomId: string;
  classType: string;
  sessionNumber: number;
  originalRoutineId: string;
  modificationReference: string;
  classStatus: 'Planned' | 'Completed' | 'Cancelled' | 'Rescheduled' | 'Pending';
  completionDate: string;
  actualDuration: string | number;
  remarks: string;
  createdDate: string;
  lastModifiedDate: string;
}

export interface ShortCourseSession {
  classId: string;
  courseId: string;
  shortCourseTitle: string;
  subjectName: string;
  teacherId: string;
  scheduledDate: string;
  periodId: string;
  startTime: string;
  endTime: string;
  duration: number;
  roomId: string;
  bookId: string;
  chapterId: string;
  topicId: string;
  classStatus: string;
  remarks: string;
}

export interface AuditEntry {
  changeId: string;
  classId: string;
  oldValue: string;
  newValue: string;
  changedField: string;
  modifiedBy: string;
  modificationDate: string;
  reason: string;
}

export interface AcademicDB {
  meta: {
    version: string;
    generatedAt: string;
    planningPeriod: string;
    mainCoursesTarget: number;
    scheduledMainClasses: number;
    unscheduledCount: number;
  };
  setup: SetupConfig;
  sourceFiles: SourceFile[];
  courses: Course[];
  subjects: Subject[];
  teachers: Teacher[];
  teacherAllocations: TeacherAllocation[];
  availability: TeacherAvailability[];
  books: Book[];
  chapters: Chapter[];
  topics: TopicItem[];
  tocEntries: TocEntry[];
  classDistribution: ClassDistribution[];
  rooms: Room[];
  holidays: Holiday[];
  calendarDays: { dayIndex: number; date: string; weekday: Weekday; month: string; isHoliday: boolean; holidayName: string }[];
  weeklyRoutine: { slotId: string; weekday: string; periodId: string; courseId: string; subjectId: string; teacherId: string; roomId: string; bookId: string }[];
  classSessions: ClassSession[];
  shortCourseSessions: ShortCourseSession[];
  unscheduledClasses: { unschedId: string; date: string; periodId: string; courseId: string; subjectId: string; reason: string }[];
  auditLog: AuditEntry[];
  systemLogs: { logId: string; timestamp: string; module: string; action: string; status: string; details: string }[];
}
