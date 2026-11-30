/**
 * Canonical Academic & Course Management System Database Builder
 * Reads extracted Word (.docx) TOC JSONs and generates:
 *   1. data/academic_db.json  (Single Source of Truth for BOTH Excel 2021 & Next.js Web App)
 *   2. Constraint-based 6-month conflict-free routine (3,258 main sessions across 181 days)
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const EXTRACTED_PATH = path.join(ROOT, 'data', 'extracted_toc_master.json');

const OUT_DB_PATH = path.join(ROOT, 'data', 'academic_db.json');

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function getWeekdayName(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return names[dt.getUTCDay()];
}

function getMonthLabel(dateStr) {
  const [y, m] = dateStr.split('-').map(Number);
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${names[m - 1]} ${y}`;
}

function main() {
  const extracted = JSON.parse(fs.readFileSync(EXTRACTED_PATH, 'utf8'));

  // 1. Setup Configuration
  const setup = {
    startDate: '2026-11-01',
    endDate: '2027-04-30',
    totalCalendarDays: 181,
    weeklyClassDays: 7,
    classDurationMinutes: 120,
    timeMode: 'PM',
    unverifiedAvailabilityMode: 'Strict OK Only',
    periods: [
      { periodId: 'P1', labelBn: '১ম পিরিয়ড', start24: '15:00', end24: '17:00', startDisplay: '03:00', endDisplay: '05:00', durationMin: 120 },
      { periodId: 'P2', labelBn: '২য় পিরিয়ড', start24: '17:00', end24: '19:00', startDisplay: '05:00', endDisplay: '07:00', durationMin: 120 },
      { periodId: 'P3', labelBn: '৩য় পিরিয়ড', start24: '19:00', end24: '21:00', startDisplay: '07:00', endDisplay: '09:00', durationMin: 120 },
      { periodId: 'P4', labelBn: '৪র্থ পিরিয়ড', start24: '21:00', end24: '23:00', startDisplay: '09:00', endDisplay: '11:00', durationMin: 120 }
    ]
  };

  // 2. Courses (5 Main + 2 Short)
  const courses = [
    {
      courseId: 'C01', courseName: 'BCS', courseType: 'Main',
      startDate: '2026-11-01', endDate: '2027-04-30', durationDays: 181,
      allowedPeriods: ['P1', 'P2', 'P3', 'P4'],
      dailyTarget: 4, weeklyTarget: 28, sixMonthTarget: 724,
      defaultRoomId: 'R101', status: 'Active', remarks: 'All 4 periods available'
    },
    {
      courseId: 'C02', courseName: 'Bank Job', courseType: 'Main',
      startDate: '2026-11-01', endDate: '2027-04-30', durationDays: 181,
      allowedPeriods: ['P3', 'P4'],
      dailyTarget: 2, weeklyTarget: 14, sixMonthTarget: 362,
      defaultRoomId: 'R105', status: 'Active', remarks: 'Restricted strictly to 07:00 (P3) & 09:00 (P4)'
    },
    {
      courseId: 'C03', courseName: 'Primary', courseType: 'Main',
      startDate: '2026-11-01', endDate: '2027-04-30', durationDays: 181,
      allowedPeriods: ['P1', 'P2', 'P3', 'P4'],
      dailyTarget: 4, weeklyTarget: 28, sixMonthTarget: 724,
      defaultRoomId: 'R102', status: 'Active', remarks: 'All 4 periods available'
    },
    {
      courseId: 'C04', courseName: 'NTRCA', courseType: 'Main',
      startDate: '2026-11-01', endDate: '2027-04-30', durationDays: 181,
      allowedPeriods: ['P1', 'P2', 'P3', 'P4'],
      dailyTarget: 4, weeklyTarget: 28, sixMonthTarget: 724,
      defaultRoomId: 'R103', status: 'Active', remarks: 'All 4 periods available'
    },
    {
      courseId: 'C05', courseName: '১১–২০তম গ্রেড', courseType: 'Main',
      startDate: '2026-11-01', endDate: '2027-04-30', durationDays: 181,
      allowedPeriods: ['P1', 'P2', 'P3', 'P4'],
      dailyTarget: 4, weeklyTarget: 28, sixMonthTarget: 724,
      defaultRoomId: 'R104', status: 'Active', remarks: 'All 4 periods available'
    },
    {
      courseId: 'S01', courseName: 'Short Course', courseType: 'Short',
      startDate: '2026-11-15', endDate: '2027-02-15', durationDays: 93,
      allowedPeriods: ['P1', 'P2', 'P3', 'P4'],
      dailyTarget: 0, weeklyTarget: 0, sixMonthTarget: 0,
      defaultRoomId: 'R105', status: 'Planned', remarks: 'Configurable short course slot 1 (uses Room 105 P1/P2; excluded from 3,258 main target)'
    },
    {
      courseId: 'S02', courseName: 'Short Course 2', courseType: 'Short',
      startDate: '2027-01-01', endDate: '2027-03-31', durationDays: 90,
      allowedPeriods: ['P1', 'P2', 'P3', 'P4'],
      dailyTarget: 0, weeklyTarget: 0, sixMonthTarget: 0,
      defaultRoomId: 'R105', status: 'Planned', remarks: 'Configurable short course slot 2 (uses Room 105 P1/P2; excluded from 3,258 main target)'
    }
  ];

  // 3. Rooms (Strictly 5 Configurable Classrooms — Room 105 shares Bank Job evening & Short Course afternoon)
  const rooms = [
    { roomId: 'R101', roomName: 'Room 101', purpose: 'Main Course - BCS (P1-P4)', capacity: 60, roomType: 'Main Classroom', availability: 'All Days (P1-P4)', status: 'Active', remarks: 'Dedicated BCS classroom' },
    { roomId: 'R102', roomName: 'Room 102', purpose: 'Main Course - Primary (P1-P4)', capacity: 60, roomType: 'Main Classroom', availability: 'All Days (P1-P4)', status: 'Active', remarks: 'Dedicated Primary classroom' },
    { roomId: 'R103', roomName: 'Room 103', purpose: 'Main Course - NTRCA (P1-P4)', capacity: 60, roomType: 'Main Classroom', availability: 'All Days (P1-P4)', status: 'Active', remarks: 'Dedicated NTRCA classroom' },
    { roomId: 'R104', roomName: 'Room 104', purpose: 'Main Course - ১১–২০তম গ্রেড (P1-P4)', capacity: 60, roomType: 'Main Classroom', availability: 'All Days (P1-P4)', status: 'Active', remarks: 'Dedicated 11-20 Grade classroom' },
    { roomId: 'R105', roomName: 'Room 105', purpose: 'Bank Job (P3-P4) & Short Course (P1-P2)', capacity: 50, roomType: 'Shared Classroom', availability: 'Bank P3-P4 / Short P1-P2', status: 'Active', remarks: '5th classroom: Bank Job evening (07:00 & 09:00) + Short Courses/Make-up (03:00 & 05:00)' }
  ];

  // 4. Teachers (21 Verified Teachers from Updated Availability Image — dailyLimit=4 for 4-period course-day blocks)
  const teacherSpecs = [
    {
      teacherId: 'T001', teacherName: 'Fujail Sir', subjectGroup: 'Bangla', teachingSubjects: 'বাংলা',
      assignedCourses: 'BCS, Primary, NTRCA, ১১–২০তম গ্রেড, Bank Job',
      avail: { Friday: 'OK', Saturday: 'OK', Sunday: '-', Monday: '-', Tuesday: 'OK', Wednesday: '-', Thursday: 'Unverified' },
      remarks: 'Verified from Teacher Availability Image (Thursday cell left blank -> flagged Unverified).'
    },
    {
      teacherId: 'T002', teacherName: 'Milon Sir', subjectGroup: 'Bangla', teachingSubjects: 'বাংলা',
      assignedCourses: 'NTRCA, BCS, Primary, ১১–২০তম গ্রেড, Bank Job',
      avail: { Friday: 'OK', Saturday: '-', Sunday: '-', Monday: '-', Tuesday: '-', Wednesday: '-', Thursday: 'OK' },
      remarks: 'Verified from Teacher Availability Image (Fri, Thu OK).'
    },
    {
      teacherId: 'T003', teacherName: 'Zihad Sir', subjectGroup: 'English', teachingSubjects: 'ইংরেজি',
      assignedCourses: '১১–২০তম গ্রেড, BCS, Primary, NTRCA, Bank Job',
      avail: { Friday: 'OK', Saturday: 'OK', Sunday: 'OK', Monday: '-', Tuesday: '-', Wednesday: '-', Thursday: '-' },
      remarks: 'Verified from Teacher Availability Image (Fri, Sat, Sun OK).'
    },
    {
      teacherId: 'T004', teacherName: 'Jahid Sir', subjectGroup: 'English', teachingSubjects: 'ইংরেজি',
      assignedCourses: 'BCS, Primary, NTRCA, ১১–২০তম গ্রেড, Bank Job',
      avail: { Friday: '-', Saturday: 'OK', Sunday: '-', Monday: 'OK', Tuesday: 'OK', Wednesday: 'OK', Thursday: '-' },
      remarks: 'Verified from Teacher Availability Image (Sat, Mon, Tue, Wed OK).'
    },
    {
      teacherId: 'T005', teacherName: 'Nazmul Sir', subjectGroup: 'English', teachingSubjects: 'ইংরেজি',
      assignedCourses: 'Primary, NTRCA, BCS, ১১–২০তম গ্রেড, Bank Job',
      avail: { Friday: 'OK', Saturday: '-', Sunday: '-', Monday: '-', Tuesday: '-', Wednesday: '-', Thursday: 'OK' },
      remarks: 'Verified from Teacher Availability Image (Fri, Thu OK).'
    },
    {
      teacherId: 'T006', teacherName: 'Sumon Sir', subjectGroup: 'Math', teachingSubjects: 'গণিত, Pending Subject',
      assignedCourses: 'Primary, NTRCA, ১১–২০তম গ্রেড, BCS, Bank Job',
      avail: { Friday: 'OK', Saturday: 'OK', Sunday: '-', Monday: '-', Tuesday: '-', Wednesday: '-', Thursday: '-' },
      remarks: 'Verified from Teacher Availability Image (Fri, Sat OK).'
    },
    {
      teacherId: 'T007', teacherName: 'Alamin Sir', subjectGroup: 'I.A', teachingSubjects: 'আন্তর্জাতিক বিষয়াবলি, ইথিকস',
      assignedCourses: 'BCS, Bank Job, Primary, NTRCA, ১১–২০তম গ্রেড',
      avail: { Friday: '-', Saturday: '-', Sunday: '-', Monday: '-', Tuesday: '-', Wednesday: '-', Thursday: 'OK' },
      remarks: 'Verified from Teacher Availability Image (Thu only OK -> 26 days/6M).'
    },
    {
      teacherId: 'T008', teacherName: 'Belal Sir', subjectGroup: 'D.S / Science', teachingSubjects: 'ডেইলি সাইন্স (DS)',
      assignedCourses: 'BCS (ডেইলি সাইন্স), Bank Job (Pending D.S)',
      avail: { Friday: '-', Saturday: '-', Sunday: 'OK', Monday: '-', Tuesday: '-', Wednesday: '-', Thursday: '-' },
      remarks: 'Verified from Teacher Availability Image (Sun only OK).'
    },
    {
      teacherId: 'T009', teacherName: 'Rustom Sir', subjectGroup: 'B.A / Geography', teachingSubjects: 'বাংলাদেশ বিষয়াবলি, জিওগ্রাফি',
      assignedCourses: 'BCS, Bank Job, Primary, NTRCA, ১১–২০তম গ্রেড',
      avail: { Friday: 'OK', Saturday: 'OK', Sunday: '-', Monday: '-', Tuesday: '-', Wednesday: '-', Thursday: '-' },
      remarks: 'Verified from Teacher Availability Image (Fri, Sat OK).'
    },
    {
      teacherId: 'T010', teacherName: 'Towhid Sir', subjectGroup: 'ICT', teachingSubjects: 'আইসিটি (ICT)',
      assignedCourses: 'BCS, Primary, NTRCA, ১১–২০তম গ্রেড, Bank Job',
      avail: { Friday: '-', Saturday: '-', Sunday: 'OK', Monday: 'OK', Tuesday: '-', Wednesday: '-', Thursday: '-' },
      remarks: 'Verified from Teacher Availability Image (Sun, Mon OK).'
    },
    {
      teacherId: 'T011', teacherName: 'Irfan Sir', subjectGroup: 'D.S / Science', teachingSubjects: 'ডেইলি সাইন্স, সাধারণ বিজ্ঞান',
      assignedCourses: 'BCS (ডেইলি সাইন্স), Bank Job (Pending D.S)',
      avail: { Friday: 'OK', Saturday: 'OK', Sunday: '-', Monday: '-', Tuesday: '-', Wednesday: '-', Thursday: '-' },
      remarks: 'Verified from Teacher Availability Image (Fri, Sat OK).'
    },
    {
      teacherId: 'T012', teacherName: 'Shawn Sir', subjectGroup: 'B.A / Geography', teachingSubjects: 'বাংলাদেশ বিষয়াবলি, জিওগ্রাফি',
      assignedCourses: 'NTRCA, ১১–২০তম গ্রেড, BCS, Primary, Bank Job',
      avail: { Friday: '-', Saturday: 'OK', Sunday: 'OK', Monday: 'OK', Tuesday: 'OK', Wednesday: 'OK', Thursday: 'OK' },
      remarks: 'Verified from Teacher Availability Image (Sat–Thu OK; Fri off).'
    },
    {
      teacherId: 'T013', teacherName: 'Shohag Sir', subjectGroup: 'Math / M.A', teachingSubjects: 'গণিত, মেন্টাল এবিলিটি, Pending Subject',
      assignedCourses: 'BCS, Primary, NTRCA, ১১–২০তম গ্রেড, Bank Job',
      avail: { Friday: '-', Saturday: 'OK', Sunday: 'OK', Monday: 'OK', Tuesday: 'OK', Wednesday: 'OK', Thursday: 'OK' },
      remarks: 'Verified from Teacher Availability Image (Sat–Thu OK; single Teacher ID for Math & M.A).'
    },
    {
      teacherId: 'T014', teacherName: 'Ocean Sir', subjectGroup: 'Bangla', teachingSubjects: 'বাংলা',
      assignedCourses: '১১–২০তম গ্রেড, Primary, BCS, NTRCA, Bank Job',
      avail: { Friday: '-', Saturday: 'OK', Sunday: 'OK', Monday: 'OK', Tuesday: 'OK', Wednesday: 'OK', Thursday: 'OK' },
      remarks: 'Verified from Teacher Availability Image (Sat–Thu OK; Fri off).'
    },
    {
      teacherId: 'T015', teacherName: 'Robiul Sir', subjectGroup: 'Math / M.A', teachingSubjects: 'গণিত, মেন্টাল এবিলিটি, Pending Subject',
      assignedCourses: 'BCS, NTRCA, ১১–২০তম গ্রেড, Primary, Bank Job',
      avail: { Friday: '-', Saturday: 'OK', Sunday: 'OK', Monday: 'OK', Tuesday: 'OK', Wednesday: 'OK', Thursday: 'OK' },
      remarks: 'Verified from Teacher Availability Image (Sat–Thu OK; single Teacher ID for Math & M.A).'
    },
    {
      teacherId: 'T016', teacherName: 'Avro Sir', subjectGroup: 'I.A', teachingSubjects: 'আন্তর্জাতিক বিষয়াবলি, ইথিকস',
      assignedCourses: 'BCS, NTRCA, ১১–২০তম গ্রেড, Primary, Bank Job',
      avail: { Friday: 'OK', Saturday: 'OK', Sunday: '-', Monday: '-', Tuesday: '-', Wednesday: '-', Thursday: '-' },
      remarks: 'Verified from Teacher Availability Image (Fri, Sat only OK -> 51 days/6M).'
    },
    {
      teacherId: 'T017', teacherName: 'Sajjad Sir', subjectGroup: 'B.A / Geography', teachingSubjects: 'বাংলাদেশ বিষয়াবলি, জিওগ্রাফি',
      assignedCourses: 'BCS, Primary, NTRCA, ১১–২০তম গ্রেড, Bank Job',
      avail: { Friday: '-', Saturday: 'OK', Sunday: 'OK', Monday: 'OK', Tuesday: 'OK', Wednesday: 'OK', Thursday: 'OK' },
      remarks: 'Verified from Teacher Availability Image (Sat–Thu OK; Fri off).'
    },
    {
      teacherId: 'T018', teacherName: 'Probal Sir', subjectGroup: 'Math', teachingSubjects: 'গণিত, Pending Subject',
      assignedCourses: 'Primary, NTRCA, ১১–২০তম গ্রেড, BCS',
      avail: { Friday: '-', Saturday: 'OK', Sunday: '-', Monday: '-', Tuesday: '-', Wednesday: '-', Thursday: '-' },
      remarks: 'Verified from Teacher Availability Image (Sat only OK).'
    },
    {
      teacherId: 'T019', teacherName: 'Dip Sir-Bank', subjectGroup: 'Math', teachingSubjects: 'গণিত (Bank), Pending Subject',
      assignedCourses: 'Bank Job (Primary), BCS, Primary, NTRCA, ১১–২০তম গ্রেড',
      avail: { Friday: '-', Saturday: 'OK', Sunday: 'OK', Monday: 'OK', Tuesday: 'OK', Wednesday: 'OK', Thursday: 'OK' },
      remarks: 'Verified from Teacher Availability Image (Sat–Thu OK; dedicated Bank Job Math).'
    },
    {
      teacherId: 'T020', teacherName: 'Pranjol Sir-Bank', subjectGroup: 'ICT', teachingSubjects: 'আইসিটি (Bank ও Main)',
      assignedCourses: 'Bank Job (Primary Pending ICT), BCS, Primary, NTRCA, ১১–২০তম গ্রেড',
      avail: { Friday: '-', Saturday: 'OK', Sunday: 'OK', Monday: 'OK', Tuesday: 'OK', Wednesday: 'OK', Thursday: 'OK' },
      remarks: 'Verified from Teacher Availability Image (Sat–Thu OK; Bank ICT + Main Backup).'
    },
    {
      teacherId: 'T021', teacherName: 'Dipto Sir-Bank', subjectGroup: 'English', teachingSubjects: 'ইংরেজি (Bank)',
      assignedCourses: 'Bank Job (Primary), BCS, Primary, NTRCA, ১১–২০তম গ্রেড',
      avail: { Friday: 'OK', Saturday: 'OK', Sunday: '-', Monday: '-', Tuesday: '-', Wednesday: '-', Thursday: '-' },
      remarks: 'Verified from Teacher Availability Image (Fri, Sat OK; Bank English).'
    }
  ];

  const teachers = teacherSpecs.map(spec => ({
    teacherId: spec.teacherId,
    teacherName: spec.teacherName,
    subjectGroup: spec.subjectGroup,
    teachingSubjects: spec.teachingSubjects,
    assignedCourses: spec.assignedCourses,
    dailyLimit: 4,
    weeklyLimit: 20,
    status: 'Active',
    verificationStatus: Object.values(spec.avail).includes('Unverified') ? 'Unverified' : 'Verified',
    remarks: spec.remarks
  }));

  // 5. Teacher Availability (Saturday–Friday) — Direct mapping from Updated Teacher Availability Image
  const availability = teacherSpecs.map((spec, idx) => {
    const hasBlank = Object.values(spec.avail).includes('Unverified');
    return {
      availId: `AV-${String(idx + 1).padStart(2, '0')}`,
      teacherId: spec.teacherId,
      teacherName: spec.teacherName,
      Saturday: spec.avail.Saturday,
      Sunday: spec.avail.Sunday,
      Monday: spec.avail.Monday,
      Tuesday: spec.avail.Tuesday,
      Wednesday: spec.avail.Wednesday,
      Thursday: spec.avail.Thursday,
      Friday: spec.avail.Friday,
      verificationStatus: hasBlank ? 'Unverified' : 'Verified',
      sourceReference: hasBlank
        ? 'Updated Teacher Availability Image (Thu blank)'
        : 'Updated Teacher Availability Image (21 Teachers)'
    };
  });

  // 6. Subjects (Exact Part 7 specification — quotas aligned cleanly to 4-period/day & 2-period/day course blocks)
  const subjects = [
    // BCS (10 slots -> sum = 724 = 181 days x 4 classes/day)
    { subjectId: 'SUB-01', courseId: 'C01', courseName: 'BCS', slotNo: 1, subjectName: 'বাংলা', subjectGroup: 'Bangla', proposedClasses: 104, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with BSC Lecture Content.docx (বাংলা ভাষা ও সাহিত্য)' },
    { subjectId: 'SUB-02', courseId: 'C01', courseName: 'BCS', slotNo: 2, subjectName: 'ইংরেজি', subjectGroup: 'English', proposedClasses: 104, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with BSC Lecture Content.docx (English + English Literature)' },
    { subjectId: 'SUB-03', courseId: 'C01', courseName: 'BCS', slotNo: 3, subjectName: 'বাংলাদেশ বিষয়াবলি', subjectGroup: 'B.A / Geography', proposedClasses: 104, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with BSC Lecture Content.docx (বাংলাদেশ বিষয়াবলি)' },
    { subjectId: 'SUB-04', courseId: 'C01', courseName: 'BCS', slotNo: 4, subjectName: 'আন্তর্জাতিক বিষয়াবলি', subjectGroup: 'I.A', proposedClasses: 76, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with BSC Lecture Content.docx (আন্তর্জাতিক বিষয়াবলি)' },
    { subjectId: 'SUB-05', courseId: 'C01', courseName: 'BCS', slotNo: 5, subjectName: 'মেন্টাল এবিলিটি', subjectGroup: 'M.A', proposedClasses: 52, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with BSC Lecture Content.docx (মানসিক দক্ষতা)' },
    { subjectId: 'SUB-06', courseId: 'C01', courseName: 'BCS', slotNo: 6, subjectName: 'জিওগ্রাফি', subjectGroup: 'B.A / Geography', proposedClasses: 52, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with BSC Lecture Content.docx (ভূগোল)' },
    { subjectId: 'SUB-07', courseId: 'C01', courseName: 'BCS', slotNo: 7, subjectName: 'ইথিকস', subjectGroup: 'I.A', proposedClasses: 24, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with BSC Lecture Content.docx (নৈতিকতা)' },
    { subjectId: 'SUB-08', courseId: 'C01', courseName: 'BCS', slotNo: 8, subjectName: 'ডেইলি সাইন্স', subjectGroup: 'D.S / Science', proposedClasses: 52, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with BSC Lecture Content.docx (দৈনন্দিন বিজ্ঞান)' },
    { subjectId: 'SUB-09', courseId: 'C01', courseName: 'BCS', slotNo: 9, subjectName: 'আইসিটি', subjectGroup: 'ICT', proposedClasses: 52, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with BSC Lecture Content.docx (কম্পিউটার ও তথ্যপ্রযুক্তি)' },
    { subjectId: 'SUB-10', courseId: 'C01', courseName: 'BCS', slotNo: 10, subjectName: 'Pending Subject', subjectGroup: 'Math', proposedClasses: 104, verificationStatus: 'Unverified', status: 'Active', remarks: '10th slot kept as Pending Subject per Part 7; BSC Lecture Content.docx includes গাণিতিক যুক্তি (20 lectures) — awaiting admin verification.' },

    // Bank Job (6 slots -> sum = 362 = 181 days x 2 classes/day)
    { subjectId: 'SUB-11', courseId: 'C02', courseName: 'Bank Job', slotNo: 1, subjectName: 'ইংরেজি', subjectGroup: 'English', proposedClasses: 102, verificationStatus: 'Verified', status: 'Active', remarks: 'Preliminary Bank Job slot 1 (Word TOC pending)' },
    { subjectId: 'SUB-12', courseId: 'C02', courseName: 'Bank Job', slotNo: 2, subjectName: 'গণিত', subjectGroup: 'Math', proposedClasses: 102, verificationStatus: 'Verified', status: 'Active', remarks: 'Preliminary Bank Job slot 2 (Word TOC pending)' },
    { subjectId: 'SUB-13', courseId: 'C02', courseName: 'Bank Job', slotNo: 3, subjectName: 'বাংলাদেশ বিষয়াবলি', subjectGroup: 'B.A / Geography', proposedClasses: 52, verificationStatus: 'Verified', status: 'Active', remarks: 'Preliminary Bank Job slot 3 (Word TOC pending)' },
    { subjectId: 'SUB-14', courseId: 'C02', courseName: 'Bank Job', slotNo: 4, subjectName: 'আন্তর্জাতিক বিষয়াবলি', subjectGroup: 'I.A', proposedClasses: 26, verificationStatus: 'Verified', status: 'Active', remarks: 'Preliminary Bank Job slot 4 (Word TOC pending)' },
    { subjectId: 'SUB-15', courseId: 'C02', courseName: 'Bank Job', slotNo: 5, subjectName: 'Pending Subject', subjectGroup: 'Bangla', proposedClasses: 40, verificationStatus: 'Unverified', status: 'Active', remarks: 'Bank Job 5th slot pending (no local Bank Job Word file)' },
    { subjectId: 'SUB-16', courseId: 'C02', courseName: 'Bank Job', slotNo: 6, subjectName: 'Pending Subject', subjectGroup: 'D.S / ICT', proposedClasses: 40, verificationStatus: 'Unverified', status: 'Active', remarks: 'Bank Job 6th slot pending (no local Bank Job Word file)' },

    // Primary (8 slots -> sum = 724 = 181 days x 4 classes/day)
    { subjectId: 'SUB-17', courseId: 'C03', courseName: 'Primary', slotNo: 1, subjectName: 'বাংলা', subjectGroup: 'Bangla', proposedClasses: 128, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with Primary Lecture Sheet Content.docx' },
    { subjectId: 'SUB-18', courseId: 'C03', courseName: 'Primary', slotNo: 2, subjectName: 'ইংরেজি', subjectGroup: 'English', proposedClasses: 128, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with Primary Lecture Sheet Content.docx' },
    { subjectId: 'SUB-19', courseId: 'C03', courseName: 'Primary', slotNo: 3, subjectName: 'বাংলাদেশ বিষয়াবলি', subjectGroup: 'B.A / Geography', proposedClasses: 104, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with Primary Lecture Sheet Content.docx' },
    { subjectId: 'SUB-20', courseId: 'C03', courseName: 'Primary', slotNo: 4, subjectName: 'আন্তর্জাতিক বিষয়াবলি', subjectGroup: 'I.A', proposedClasses: 76, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with Primary Lecture Sheet Content.docx' },
    { subjectId: 'SUB-21', courseId: 'C03', courseName: 'Primary', slotNo: 5, subjectName: 'বাংলাদেশ বিষয়াবলি', subjectGroup: 'B.A / Geography', proposedClasses: 80, verificationStatus: 'Unverified', status: 'Active', remarks: 'DUPLICATE FLAGGED FOR VERIFICATION (Part 7: repeated entry kept intentionally; check if Math/গণিত belongs here)' },
    { subjectId: 'SUB-22', courseId: 'C03', courseName: 'Primary', slotNo: 6, subjectName: 'আন্তর্জাতিক বিষয়াবলি', subjectGroup: 'I.A', proposedClasses: 76, verificationStatus: 'Unverified', status: 'Active', remarks: 'DUPLICATE FLAGGED FOR VERIFICATION (Part 7: repeated entry kept intentionally; check if ডেইলি সাইন্স belongs here)' },
    { subjectId: 'SUB-23', courseId: 'C03', courseName: 'Primary', slotNo: 7, subjectName: 'আইসিটি', subjectGroup: 'ICT', proposedClasses: 52, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with Primary Lecture Sheet Content.docx' },
    { subjectId: 'SUB-24', courseId: 'C03', courseName: 'Primary', slotNo: 8, subjectName: 'Pending Subject', subjectGroup: 'Math', proposedClasses: 80, verificationStatus: 'Unverified', status: 'Active', remarks: '8th slot pending verification (Primary Lecture Sheet Content.docx includes গণিত & সাধারণ বিজ্ঞান)' },

    // NTRCA (8 slots -> sum = 724 = 181 days x 4 classes/day)
    { subjectId: 'SUB-25', courseId: 'C04', courseName: 'NTRCA', slotNo: 1, subjectName: 'বাংলা', subjectGroup: 'Bangla', proposedClasses: 128, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with NTRCA Lecture Sheet Content.docx' },
    { subjectId: 'SUB-26', courseId: 'C04', courseName: 'NTRCA', slotNo: 2, subjectName: 'ইংরেজি', subjectGroup: 'English', proposedClasses: 128, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with NTRCA Lecture Sheet Content.docx' },
    { subjectId: 'SUB-27', courseId: 'C04', courseName: 'NTRCA', slotNo: 3, subjectName: 'বাংলাদেশ বিষয়াবলি', subjectGroup: 'B.A / Geography', proposedClasses: 104, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with NTRCA Lecture Sheet Content.docx' },
    { subjectId: 'SUB-28', courseId: 'C04', courseName: 'NTRCA', slotNo: 4, subjectName: 'আন্তর্জাতিক বিষয়াবলি', subjectGroup: 'I.A', proposedClasses: 76, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with NTRCA Lecture Sheet Content.docx' },
    { subjectId: 'SUB-29', courseId: 'C04', courseName: 'NTRCA', slotNo: 5, subjectName: 'বাংলাদেশ বিষয়াবলি', subjectGroup: 'B.A / Geography', proposedClasses: 80, verificationStatus: 'Unverified', status: 'Active', remarks: 'DUPLICATE FLAGGED FOR VERIFICATION (Part 7: repeated entry kept intentionally)' },
    { subjectId: 'SUB-30', courseId: 'C04', courseName: 'NTRCA', slotNo: 6, subjectName: 'আন্তর্জাতিক বিষয়াবলি', subjectGroup: 'I.A', proposedClasses: 76, verificationStatus: 'Unverified', status: 'Active', remarks: 'DUPLICATE FLAGGED FOR VERIFICATION (Part 7: repeated entry kept intentionally)' },
    { subjectId: 'SUB-31', courseId: 'C04', courseName: 'NTRCA', slotNo: 7, subjectName: 'আইসিটি', subjectGroup: 'ICT', proposedClasses: 52, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with NTRCA Lecture Sheet Content.docx' },
    { subjectId: 'SUB-32', courseId: 'C04', courseName: 'NTRCA', slotNo: 8, subjectName: 'Pending Subject', subjectGroup: 'Math', proposedClasses: 80, verificationStatus: 'Unverified', status: 'Active', remarks: '8th slot pending verification (NTRCA Lecture Sheet Content.docx includes গণিত & সাধারণ বিজ্ঞান)' },

    // ১১–২০তম গ্রেড (8 slots -> sum = 724 = 181 days x 4 classes/day)
    { subjectId: 'SUB-33', courseId: 'C05', courseName: '১১–২০তম গ্রেড', slotNo: 1, subjectName: 'বাংলা', subjectGroup: 'Bangla', proposedClasses: 128, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with 11-20th Grade Lecture Sheet Content.docx' },
    { subjectId: 'SUB-34', courseId: 'C05', courseName: '১১–২০তম গ্রেড', slotNo: 2, subjectName: 'ইংরেজি', subjectGroup: 'English', proposedClasses: 128, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with 11-20th Grade Lecture Sheet Content.docx' },
    { subjectId: 'SUB-35', courseId: 'C05', courseName: '১১–২০তম গ্রেড', slotNo: 3, subjectName: 'বাংলাদেশ বিষয়াবলি', subjectGroup: 'B.A / Geography', proposedClasses: 104, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with 11-20th Grade Lecture Sheet Content.docx' },
    { subjectId: 'SUB-36', courseId: 'C05', courseName: '১১–২০তম গ্রেড', slotNo: 4, subjectName: 'আন্তর্জাতিক বিষয়াবলি', subjectGroup: 'I.A', proposedClasses: 76, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with 11-20th Grade Lecture Sheet Content.docx' },
    { subjectId: 'SUB-37', courseId: 'C05', courseName: '১১–২০তম গ্রেড', slotNo: 5, subjectName: 'বাংলাদেশ বিষয়াবলি', subjectGroup: 'B.A / Geography', proposedClasses: 80, verificationStatus: 'Unverified', status: 'Active', remarks: 'DUPLICATE FLAGGED FOR VERIFICATION (Part 7: repeated entry kept intentionally)' },
    { subjectId: 'SUB-38', courseId: 'C05', courseName: '১১–২০তম গ্রেড', slotNo: 6, subjectName: 'আন্তর্জাতিক বিষয়াবলি', subjectGroup: 'I.A', proposedClasses: 76, verificationStatus: 'Unverified', status: 'Active', remarks: 'DUPLICATE FLAGGED FOR VERIFICATION (Part 7: repeated entry kept intentionally)' },
    { subjectId: 'SUB-39', courseId: 'C05', courseName: '১১–২০তম গ্রেড', slotNo: 7, subjectName: 'আইসিটি', subjectGroup: 'ICT', proposedClasses: 52, verificationStatus: 'Verified', status: 'Active', remarks: 'Matched with 11-20th Grade Lecture Sheet Content.docx' },
    { subjectId: 'SUB-40', courseId: 'C05', courseName: '১১–২০তম গ্রেড', slotNo: 8, subjectName: 'Pending Subject', subjectGroup: 'Math', proposedClasses: 80, verificationStatus: 'Unverified', status: 'Active', remarks: '8th slot pending verification (11-20th Grade Lecture Sheet Content.docx includes গণিত & সাধারণ বিজ্ঞান)' }
  ];

  // 7. Build Books, Chapters, Topics from extracted_toc_master.json
  const bookMap = new Map();
  const chapterMap = new Map();
  const topics = [];

  // Map extracted TOC subjectName -> Subject ID in our Subject Database
  function matchSubjectId(courseId, subjName) {
    const s = (subjName || '').toLowerCase();
    if (courseId === 'C01') {
      if (s.includes('বাংলা ভাষা')) return 'SUB-01';
      if (s.includes('english')) return 'SUB-02';
      if (s.includes('বাংলাদেশ')) return 'SUB-03';
      if (s.includes('আন্তর্জাতিক')) return 'SUB-04';
      if (s.includes('মানসিক')) return 'SUB-05';
      if (s.includes('ভূগোল')) return 'SUB-06';
      if (s.includes('নৈতিকতা')) return 'SUB-07';
      if (s.includes('বিজ্ঞান')) return 'SUB-08';
      if (s.includes('কম্পিউটার')) return 'SUB-09';
      if (s.includes('গাণিতিক')) return 'SUB-10';
    }
    if (courseId === 'C03') {
      if (s.includes('বাংলা') && !s.includes('বাংলাদেশ')) return 'SUB-17';
      if (s.includes('ইংরেজি')) return 'SUB-18';
      if (s.includes('সাধারণ জ্ঞান') || s.includes('বাংলাদেশ')) return 'SUB-19';
      if (s.includes('সাম্প্রতিক')) return 'SUB-20';
      if (s.includes('গণিত')) return 'SUB-24';
    }
    if (courseId === 'C04') {
      if (s.includes('বাংলা') && !s.includes('বাংলাদেশ')) return 'SUB-25';
      if (s.includes('ইংরেজি')) return 'SUB-26';
      if (s.includes('বাংলাদেশ')) return 'SUB-27';
      if (s.includes('আন্তর্জাতিক') || s.includes('সাম্প্রতিক')) return 'SUB-28';
      if (s.includes('বিজ্ঞান')) return 'SUB-32';
      if (s.includes('কম্পিউটার')) return 'SUB-31';
      if (s.includes('গণিত')) return 'SUB-32';
    }
    if (courseId === 'C05') {
      if (s.includes('বাংলা') && !s.includes('বাংলাদেশ')) return 'SUB-33';
      if (s.includes('ইংরেজি')) return 'SUB-34';
      if (s.includes('বাংলাদেশ')) return 'SUB-35';
      if (s.includes('আন্তর্জাতিক') || s.includes('সাম্প্রতিক')) return 'SUB-36';
      if (s.includes('বিজ্ঞান')) return 'SUB-40';
      if (s.includes('কম্পিউটার')) return 'SUB-39';
      if (s.includes('গণিত')) return 'SUB-40';
    }
    return 'PENDING';
  }

  for (const row of extracted.tocEntries) {
    const subjId = matchSubjectId(row.courseId, row.subjectName);
    if (!bookMap.has(row.bookId)) {
      const fMeta = extracted.fileSummaries.find(f => f.fileId === row.fileId) || {};
      bookMap.set(row.bookId, {
        bookId: row.bookId,
        bookName: row.bookName,
        courseId: row.courseId,
        courseName: row.courseName,
        subjectId: subjId,
        subjectName: row.subjectName,
        sourceFileId: row.fileId,
        author: fMeta.author || 'Unverified',
        publisher: fMeta.publisher || 'Unverified',
        totalPages: 0,
        chapterIds: new Set(),
        topicCount: 0,
        verificationStatus: subjId === 'PENDING' ? 'Unverified' : 'Verified',
        status: 'Active'
      });
    }
    const bk = bookMap.get(row.bookId);
    const nums = (row.pageNumber.match(/\d+/g) || []).map(Number);
    for (const n of nums) if (n > bk.totalPages && n < 2000) bk.totalPages = n;
    bk.chapterIds.add(row.chapterId);
    bk.topicCount++;

    if (!chapterMap.has(row.chapterId)) {
      chapterMap.set(row.chapterId, {
        chapterId: row.chapterId,
        bookId: row.bookId,
        courseId: row.courseId,
        subjectId: subjId,
        chapterNo: row.chapterNo,
        chapterName: row.chapterName,
        pageNumber: row.pageNumber,
        topicCount: 0,
        verification: row.verification
      });
    }
    chapterMap.get(row.chapterId).topicCount++;

    topics.push({
      topicId: row.topicId,
      chapterId: row.chapterId,
      bookId: row.bookId,
      courseId: row.courseId,
      subjectId: subjId,
      topicNo: row.topicNo,
      topicName: row.topicName,
      pageNumber: row.pageNumber,
      sourceReference: row.sourceReference,
      verification: row.verification
    });
  }

  const books = [...bookMap.values()].map(b => ({
    bookId: b.bookId,
    bookName: b.bookName,
    courseId: b.courseId,
    courseName: b.courseName,
    subjectId: b.subjectId,
    subjectName: b.subjectName,
    sourceFileId: b.sourceFileId,
    author: b.author,
    publisher: b.publisher,
    totalPages: b.totalPages,
    totalChapters: b.chapterIds.size,
    totalTopics: b.topicCount,
    verificationStatus: b.verificationStatus,
    status: b.status
  }));

  // Add Pending placeholder books for Bank Job subjects (since no Bank Job Word file exists locally)
  const bankSubjects = subjects.filter(s => s.courseId === 'C02');
  bankSubjects.forEach((bs, idx) => {
    const bookId = `BK-${String(books.length + 1).padStart(3, '0')}`;
    books.push({
      bookId,
      bookName: `Pending — Bank Job ${bs.subjectName} Book/Sheet`,
      courseId: 'C02',
      courseName: 'Bank Job',
      subjectId: bs.subjectId,
      subjectName: bs.subjectName,
      sourceFileId: 'FILE-06',
      author: 'Pending',
      publisher: 'Pending',
      totalPages: 0,
      totalChapters: 0,
      totalTopics: 0,
      verificationStatus: 'Unverified',
      status: 'Pending'
    });
  });

  const chapters = [...chapterMap.values()];

  // 8. Teacher Allocation (many-to-many Teacher-Course-Subject using Verified 21 Teachers)
  const groupPrimaryTeachers = {
    'Bangla': { 'C01': 'T001', 'C02': 'T014', 'C03': 'T014', 'C04': 'T002', 'C05': 'T014' },
    'English': { 'C01': 'T004', 'C02': 'T021', 'C03': 'T005', 'C04': 'T004', 'C05': 'T003' },
    'B.A / Geography': { 'C01': 'T017', 'C02': 'T009', 'C03': 'T017', 'C04': 'T012', 'C05': 'T012' },
    'I.A': { 'C01': 'T007', 'C02': 'T016', 'C03': 'T007', 'C04': 'T016', 'C05': 'T016' },
    'M.A': { 'C01': 'T013', 'C02': 'T013', 'C03': 'T013', 'C04': 'T015', 'C05': 'T015' },
    'Math': { 'C01': 'T013', 'C02': 'T019', 'C03': 'T006', 'C04': 'T015', 'C05': 'T018' },
    'D.S / Science': { 'C01': 'T008', 'C02': 'T011', 'C03': 'T008', 'C04': 'T011', 'C05': 'T011' },
    'ICT': { 'C01': 'T010', 'C02': 'T020', 'C03': 'T010', 'C04': 'T010', 'C05': 'T020' },
    'D.S / ICT': { 'C01': 'T010', 'C02': 'T020', 'C03': 'T010', 'C04': 'T010', 'C05': 'T020' }
  };

  const groupPool = {
    'Bangla': ['T001', 'T002', 'T014'],
    'English': ['T003', 'T004', 'T005', 'T021'],
    'B.A / Geography': ['T009', 'T012', 'T017'],
    'I.A': ['T007', 'T016'],
    'M.A': ['T013', 'T015'],
    'Math': ['T006', 'T013', 'T015', 'T018', 'T019'],
    'D.S / Science': ['T008', 'T011'],
    'ICT': ['T010', 'T020'],
    'D.S / ICT': ['T020', 'T010', 'T008', 'T011']
  };

  const teacherAllocations = [];
  let allocSeq = 1;
  for (const sub of subjects) {
    const primaryId = (groupPrimaryTeachers[sub.subjectGroup] && groupPrimaryTeachers[sub.subjectGroup][sub.courseId]) || groupPool[sub.subjectGroup][0];
    const pool = groupPool[sub.subjectGroup] || [primaryId];
    const primaryT = teachers.find(t => t.teacherId === primaryId);
    const backups = pool.filter(id => id !== primaryId).map(id => teachers.find(t => t.teacherId === id).teacherName);

    // Primary allocation row
    teacherAllocations.push({
      allocId: `AL-${String(allocSeq++).padStart(3, '0')}`,
      teacherId: primaryId,
      teacherName: primaryT.teacherName,
      courseId: sub.courseId,
      courseName: sub.courseName,
      subjectId: sub.subjectId,
      subjectName: sub.subjectName,
      subjectGroup: sub.subjectGroup,
      role: 'Primary',
      eligiblePeriods: sub.courseId === 'C02' ? 'P3, P4' : 'P1, P2, P3, P4',
      backupTeachers: backups.join(', '),
      status: 'Active'
    });
    // Backup allocation rows (so every qualified teacher-subject pair exists cleanly for conflict validation)
    for (const bId of pool.filter(id => id !== primaryId)) {
      const bT = teachers.find(t => t.teacherId === bId);
      teacherAllocations.push({
        allocId: `AL-${String(allocSeq++).padStart(3, '0')}`,
        teacherId: bId,
        teacherName: bT.teacherName,
        courseId: sub.courseId,
        courseName: sub.courseName,
        subjectId: sub.subjectId,
        subjectName: sub.subjectName,
        subjectGroup: sub.subjectGroup,
        role: 'Backup',
        eligiblePeriods: sub.courseId === 'C02' ? 'P3, P4' : 'P1, P2, P3, P4',
        backupTeachers: primaryT.teacherName,
        status: 'Active'
      });
    }
  }

  // 9. Class Distribution Proposal
  const classDistribution = subjects.map((sub, idx) => {
    const subBooks = books.filter(b => b.subjectId === sub.subjectId);
    const subChaps = chapters.filter(c => c.subjectId === sub.subjectId);
    const subTopics = topics.filter(t => t.subjectId === sub.subjectId);
    return {
      distId: `CD-${String(idx + 1).padStart(2, '0')}`,
      courseId: sub.courseId,
      courseName: sub.courseName,
      subjectId: sub.subjectId,
      subjectName: sub.subjectName,
      subjectGroup: sub.subjectGroup,
      totalBooks: subBooks.length,
      chaptersCount: subChaps.length,
      topicsCount: subTopics.length,
      proposedClasses: sub.proposedClasses,
      approvedClasses: sub.proposedClasses,
      adjustment: 0,
      approvalStatus: 'Pending Admin Approval',
      verificationStatus: sub.verificationStatus,
      notes: sub.remarks
    };
  });

  // 10. Generate 181-Day Academic Calendar
  const holidays = []; // Configurable holidays table (empty by default -> 181 active days)
  const calendarDays = [];
  for (let i = 0; i < setup.totalCalendarDays; i++) {
    const dt = addDays(setup.startDate, i);
    calendarDays.push({
      dayIndex: i + 1,
      date: dt,
      weekday: getWeekdayName(dt),
      month: getMonthLabel(dt),
      isHoliday: false,
      holidayName: ''
    });
  }

  // 11. Constraint-Based Course-Day Block Scheduling Engine (3,258 sessions across 181 days & 5 rooms)
  // Rule A1: On any day a teacher teaches a Course, that SAME teacher teaches all 4 periods (P1-P4)
  //          of THEIR OWN subject in that course (or both P3-P4 for Bank Job).
  // Rule A2: 5 Classrooms (R101-R104 dedicated to BCS/Primary/NTRCA/11-20 P1-P4; R105 shared by Bank Job P3-P4 & Short Course P1-P2).
  const remQuota = {};
  const totalQuota = {};
  for (const cd of classDistribution) {
    remQuota[cd.subjectId] = cd.approvedClasses;
    totalQuota[cd.subjectId] = cd.approvedClasses;
  }

  const subChapList = {};
  const subBookList = {};
  for (const sub of subjects) {
    subBookList[sub.subjectId] = books.filter(b => b.subjectId === sub.subjectId);
    subChapList[sub.subjectId] = chapters.filter(c => c.subjectId === sub.subjectId);
  }
  const subSessionCounter = {};
  for (const sub of subjects) subSessionCounter[sub.subjectId] = 0;

  const teacherTotalCount = {};
  const teacherWeekCount = {};
  for (const t of teachers) teacherTotalCount[t.teacherId] = 0;

  const mainCourses = courses.filter(c => c.courseType === 'Main');
  const sessions = [];
  const unscheduled = [];
  let classSeq = 1;

  for (let dayIdx = 0; dayIdx < calendarDays.length; dayIdx++) {
    const cal = calendarDays[dayIdx];
    const weekNum = Math.floor(dayIdx / 7);
    if (!teacherWeekCount[weekNum]) {
      teacherWeekCount[weekNum] = {};
      for (const t of teachers) teacherWeekCount[weekNum][t.teacherId] = 0;
    }

    // Order courses tightly by scarcity (fewest distinct remaining subject options / smallest teacher pool first)
    const daysLeft = calendarDays.length - dayIdx;
    const dayAssignments = new Map(); // courseId -> { sub, teacher, periods }
    const usedTeachersToday = new Set();

    function getCandidatesForCourse(course) {
      const blockSize = course.dailyTarget; // 4 for C01/C03/C04/C05, 2 for C02
      const subs = subjects
        .filter(s => s.courseId === course.courseId && remQuota[s.subjectId] >= blockSize)
        .sort((a, b) => {
          // Prioritize scarce I.A slots on Thu/Fri/Sat so zero I.A days go unused; prefer verified subjects before duplicate/pending slots
          const aIA = a.subjectGroup === 'I.A' ? 0 : 1;
          const bIA = b.subjectGroup === 'I.A' ? 0 : 1;
          if (aIA !== bIA) return aIA - bIA;
          if (a.verificationStatus !== b.verificationStatus) {
            return a.verificationStatus === 'Verified' ? -1 : 1;
          }
          const aRatio = remQuota[a.subjectId] / Math.max(1, totalQuota[a.subjectId]);
          const bRatio = remQuota[b.subjectId] / Math.max(1, totalQuota[b.subjectId]);
          if (Math.abs(bRatio - aRatio) > 0.001) return bRatio - aRatio;
          return remQuota[b.subjectId] - remQuota[a.subjectId];
        });

      const pairs = [];
      for (const sub of subs) {
        const allocs = teacherAllocations
          .filter(a => a.subjectId === sub.subjectId && a.status === 'Active')
          .sort((a, b) => {
            if (a.role !== b.role) return a.role === 'Primary' ? -1 : 1;
            const aWk = teacherWeekCount[weekNum][a.teacherId] || 0;
            const bWk = teacherWeekCount[weekNum][b.teacherId] || 0;
            if (aWk !== bWk) return aWk - bWk;
            return (teacherTotalCount[a.teacherId] || 0) - (teacherTotalCount[b.teacherId] || 0);
          });

        for (const al of allocs) {
          const tObj = teachers.find(t => t.teacherId === al.teacherId);
          if (!tObj || tObj.status !== 'Active') continue;
          if (usedTeachersToday.has(tObj.teacherId)) continue;
          if (blockSize > tObj.dailyLimit) continue;
          if ((teacherWeekCount[weekNum][tObj.teacherId] || 0) + blockSize > tObj.weeklyLimit) continue;

          const availRow = availability.find(av => av.teacherId === tObj.teacherId);
          const dayStatus = availRow ? availRow[cal.weekday] : 'Unverified';
          if (dayStatus === '-') continue;
          if (setup.unverifiedAvailabilityMode === 'Strict OK Only' && dayStatus !== 'OK') continue;

          pairs.push({ sub, teacher: tObj });
        }
      }
      return pairs;
    }

    // Order Bank Job & harder courses fairly so backtracking finds maximum valid daily assignment
    const orderedCourses = [...mainCourses].sort((a, b) => {
      const aOpts = getCandidatesForCourse(a).length;
      const bOpts = getCandidatesForCourse(b).length;
      return aOpts - bOpts;
    });

    let bestDayAssignments = new Map();
    let bestScore = -1;
    let searchNodes = 0;

    function solveDay(idx, curScore) {
      if (curScore > bestScore) {
        bestScore = curScore;
        bestDayAssignments = new Map(dayAssignments);
      }
      if (bestScore === orderedCourses.length * 10 + 1) return true;
      if (idx >= orderedCourses.length || searchNodes > 1500) return false;
      searchNodes++;

      const course = orderedCourses[idx];
      const candidates = getCandidatesForCourse(course);
      for (const pair of candidates) {
        usedTeachersToday.add(pair.teacher.teacherId);
        dayAssignments.set(course.courseId, pair);
        const bonus = pair.sub.subjectGroup === 'I.A' ? 11 : 10;
        if (solveDay(idx + 1, curScore + bonus)) return true;
        usedTeachersToday.delete(pair.teacher.teacherId);
        dayAssignments.delete(course.courseId);
      }
      // If this course has no compatible teacher today (e.g. only I.A left on Sun-Wed), still try assigning the remaining courses!
      solveDay(idx + 1, curScore);
      return false;
    }

    solveDay(0, 0);
    dayAssignments.clear();
    for (const [k, v] of bestDayAssignments.entries()) dayAssignments.set(k, v);

    for (const c of mainCourses) {
      if (!dayAssignments.has(c.courseId)) {
        const remSubs = subjects.filter(s => s.courseId === c.courseId && remQuota[s.subjectId] >= c.dailyTarget);
        const targetSub = remSubs[0];
        if (targetSub) {
          remQuota[targetSub.subjectId] -= c.dailyTarget;
          for (const pId of c.allowedPeriods) {
            unscheduled.push({
              unschedId: `UNS-${String(unscheduled.length + 1).padStart(4, '0')}`,
              date: cal.date,
              periodId: pId,
              courseId: c.courseId,
              subjectId: targetSub.subjectId,
              reason: targetSub.subjectGroup === 'I.A'
                ? `I.A capacity bottleneck: only Alamin Sir (Thu) & Avro Sir (Fri, Sat) available (${cal.weekday} has no OK I.A teacher)`
                : `No non-conflicting teacher available on ${cal.weekday} (Strict OK Only mode, daysLeft=${daysLeft})`
            });
          }
        }
      }
    }

    // Emit sessions ordered cleanly by Period (P1..P4) -> Course (C01..C05)
    for (const period of setup.periods) {
      for (const course of mainCourses) {
        if (!course.allowedPeriods.includes(period.periodId)) continue;
        const assign = dayAssignments.get(course.courseId);
        if (!assign) continue;

        const { sub: chosenSub, teacher: chosenTeacher } = assign;
        const chosenRoom = rooms.find(r => r.roomId === course.defaultRoomId && r.status === 'Active');
        if (!chosenRoom) continue;

        remQuota[chosenSub.subjectId]--;
        subSessionCounter[chosenSub.subjectId]++;
        const sessNum = subSessionCounter[chosenSub.subjectId];

        const chList = subChapList[chosenSub.subjectId] || [];
        const bkList = subBookList[chosenSub.subjectId] || [];
        let bookId = bkList.length ? bkList[0].bookId : 'PENDING';
        let chapterId = 'PENDING';
        let topicId = 'PENDING';
        if (chList.length > 0) {
          const totalSubSess = totalQuota[chosenSub.subjectId] || chList.length;
          const chIdx = Math.min(chList.length - 1, Math.floor(((sessNum - 1) / totalSubSess) * chList.length));
          const ch = chList[chIdx];
          chapterId = ch.chapterId;
          bookId = ch.bookId;
          const chTopics = topics.filter(tp => tp.chapterId === ch.chapterId);
          if (chTopics.length > 0) {
            topicId = chTopics[(sessNum - 1) % chTopics.length].topicId;
          }
        }

        const classId = `CLS-${String(classSeq++).padStart(4, '0')}`;
        sessions.push({
          classId,
          courseId: course.courseId,
          subjectId: chosenSub.subjectId,
          teacherId: chosenTeacher.teacherId,
          bookId,
          chapterId,
          topicId,
          originalDate: cal.date,
          scheduledDate: cal.date,
          periodId: period.periodId,
          startTime: period.startDisplay,
          endTime: period.endDisplay,
          duration: period.durationMin,
          roomId: chosenRoom.roomId,
          classType: 'Regular',
          sessionNumber: sessNum,
          originalRoutineId: `WR-${cal.weekday.slice(0, 3).toUpperCase()}-${period.periodId}-${course.courseId}`,
          modificationReference: '',
          classStatus: 'Planned',
          completionDate: '',
          actualDuration: '',
          remarks: chosenSub.verificationStatus === 'Unverified'
            ? 'Subject Unverified Duplicate/Pending (Verified Teacher Availability)'
            : 'Scheduled strictly on Teacher OK weekday (Course-Day 1-Teacher Block)',
          createdDate: '2026-11-30',
          lastModifiedDate: '2026-11-30'
        });
      }
    }

    // Update weekly & total teacher counters per course-day block
    for (const [cId, assign] of dayAssignments.entries()) {
      const cObj = mainCourses.find(c => c.courseId === cId);
      const cnt = cObj.dailyTarget;
      teacherWeekCount[weekNum][assign.teacher.teacherId] += cnt;
      teacherTotalCount[assign.teacher.teacherId] += cnt;
    }
  }

  // 12. Build Master Weekly Routine Template (7 days x 18 slots = 126 slots derived from Week 1)
  const weeklyRoutine = sessions.slice(0, 126).map((s, idx) => {
    const dt = s.scheduledDate;
    return {
      slotId: `WR-${String(idx + 1).padStart(3, '0')}`,
      weekday: getWeekdayName(dt),
      periodId: s.periodId,
      courseId: s.courseId,
      subjectId: s.subjectId,
      teacherId: s.teacherId,
      roomId: s.roomId,
      bookId: s.bookId
    };
  });

  // 13. Short Course sample entry (uses free Room 105 P1 slot & an OK teacher free on 2026-11-15 Sunday)
  const busyOnNov15 = new Set(sessions.filter(s => s.scheduledDate === '2026-11-15').map(s => s.teacherId));
  const freeScTeacher =
    teachers.find(t => {
      const av = availability.find(a => a.teacherId === t.teacherId);
      return av && av.Sunday === 'OK' && !busyOnNov15.has(t.teacherId);
    })?.teacherId || 'T014';
  const shortCourseSessions = [
    {
      classId: 'SC-001',
      courseId: 'S01',
      shortCourseTitle: 'Short Course 1 (স্বাস্থ্য সহকারী / Custom)',
      subjectName: 'স্বাস্থ্য সংক্রান্ত তথ্যাবলি ও MCQ',
      teacherId: freeScTeacher,
      scheduledDate: '2026-11-15',
      periodId: 'P1',
      startTime: '03:00',
      endTime: '05:00',
      duration: 120,
      roomId: 'R105',
      bookId: books.find(b => b.sourceFileId === 'FILE-05')?.bookId || 'PENDING',
      chapterId: chapters.find(c => c.courseId === 'S01')?.chapterId || 'PENDING',
      topicId: topics.find(t => t.courseId === 'S01')?.topicId || 'PENDING',
      classStatus: 'Planned',
      remarks: 'Sample Short Course 1 slot (Room 105 P1 free slot; excluded from 3,258 main total).'
    }
  ];

  // 14. Initial Audit Log & System Logs
  const auditLog = [
    {
      changeId: 'AUD-0001',
      classId: 'SYSTEM',
      oldValue: '16 Unverified Teachers',
      newValue: `${sessions.length.toLocaleString()} Scheduled Sessions (21 Verified Teachers)`,
      changedField: 'Teacher Matrix & Routine Update',
      modifiedBy: 'System Engine',
      modificationDate: '2026-11-30',
      reason: `Applied 21-teacher availability image (Strict OK Only); Unscheduled=${unscheduled.length}`
    }
  ];

  const systemLogs = [
    {
      logId: 'LOG-0001',
      timestamp: '2026-11-30 09:05:00',
      module: 'DOCX & Image Sync',
      action: 'Load 21-Teacher Availability Image',
      status: 'Success',
      details: `Updated 21 Teachers (Fujail Sir..Dipto Sir-Bank) from uploaded schedule image; Fujail Sir Thursday marked Unverified (blank cell).`
    },
    {
      logId: 'LOG-0002',
      timestamp: '2026-11-30 09:05:05',
      module: 'Routine Generator',
      action: 'Constraint-Based Scheduling (Strict OK)',
      status: unscheduled.length === 0 ? 'Success' : 'Warning',
      details: `Scheduled ${sessions.length}/3,258 main classes across ${calendarDays.length} days; Unscheduled=${unscheduled.length} (I.A Thu/Fri/Sat capacity ceiling).`
    }
  ];

  const db = {
    meta: {
      version: '2.0.0',
      generatedAt: '2026-11-30T00:35:00+06:00',
      planningPeriod: '01 November 2026 – 30 April 2027',
      mainCoursesTarget: 3258,
      scheduledMainClasses: sessions.length,
      unscheduledCount: unscheduled.length
    },
    setup,
    sourceFiles: extracted.fileSummaries,
    courses,
    subjects,
    teachers,
    teacherAllocations,
    availability,
    books,
    chapters,
    topics,
    tocEntries: extracted.tocEntries,
    classDistribution,
    rooms,
    holidays,
    calendarDays,
    weeklyRoutine,
    classSessions: sessions,
    shortCourseSessions,
    unscheduledClasses: unscheduled,
    auditLog,
    systemLogs
  };

  fs.writeFileSync(OUT_DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'public', 'academic_db.json'), JSON.stringify(db), 'utf8');
  console.log('=== DATABASE COMPILED SUCCESSFULLY ===');
  console.log(`Courses: ${courses.length} | Subjects: ${subjects.length} | Teachers: ${teachers.length} | Allocations: ${teacherAllocations.length}`);
  console.log(`Books: ${books.length} | Chapters: ${chapters.length} | Topics: ${topics.length}`);
  console.log(`Calendar Days: ${calendarDays.length} | Main Sessions: ${sessions.length} | Unscheduled: ${unscheduled.length}`);
  for (const c of courses.filter(x => x.courseType === 'Main')) {
    const cnt = sessions.filter(s => s.courseId === c.courseId).length;
    console.log(`  ${c.courseName}: ${cnt} / ${c.sixMonthTarget}`);
  }
  console.log('Teacher workloads (min/max):',
    Math.min(...Object.values(teacherTotalCount)),
    '/',
    Math.max(...Object.values(teacherTotalCount))
  );
}

main();


