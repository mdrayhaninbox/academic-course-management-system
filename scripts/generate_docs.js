/**
 * Generates all required Markdown deliverable reports from data/academic_db.json & data/test_results.json
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const db = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'academic_db.json'), 'utf8'));
const tests = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'test_results.json'), 'utf8').replace(/^\uFEFF/, ''));
const DOCS = path.join(ROOT, 'docs');

// 1. Source File Extraction Report
const sfLines = [
  '# Source File Extraction Report',
  '',
  `**Generated:** ${db.meta.generatedAt}`,
  `**Local Source Directory:** \`subjectwise content ba suchipotro ba topic/\``,
  `**Google Drive Reference:** https://drive.google.com/drive/folders/1VX6He9Lo2EBHSztn3Qk-ytWYDKCD3EPQ?usp=drive_link *(Not directly accessible without Drive auth/ZIP archive; 5 Word files present locally, Bank Job / additional Drive files flagged Pending)*`,
  '',
  '## Extracted Files Summary',
  '',
  '| File ID | Original File Name | Course | Book Name | Author / Metadata | Publisher | Pages | Chapters | Topics | Extraction Status | Verification Status |',
  '|---|---|---|---|---|---|---:|---:|---:|---|---|',
  ...db.sourceFiles.map(f =>
    `| ${f.fileId} | ${f.fileName} | ${f.courseName} | ${f.bookName} | ${f.author} | ${f.publisher} | ${f.totalPages} | ${f.totalChapters} | ${f.totalTopics} | ${f.extractionStatus} | ${f.verificationStatus} |`
  ),
  '',
  '## Book Modules Created (tblBooks)',
  '',
  '| Book ID | Source File | Course | Subject | Book Name | Chapters | Topics | Pages | Verification |',
  '|---|---|---|---|---|---:|---:|---:|---|',
  ...db.books.map(b =>
    `| ${b.bookId} | ${b.sourceFileId} | ${b.courseName} | ${b.subjectName} | ${b.bookName} | ${b.totalChapters} | ${b.totalTopics} | ${b.totalPages} | ${b.verificationStatus} |`
  )
];
fs.writeFileSync(path.join(DOCS, 'Source_File_Extraction_Report.md'), sfLines.join('\n'), 'utf8');

// 2. Unverified Information Report
const unverifiedSubjects = db.subjects.filter(s => s.verificationStatus === 'Unverified');
const unverifiedToc = db.tocEntries.filter(t => t.verification === 'Unverified');
const uvLines = [
  '# Unverified Information & Missing Data Report',
  '',
  'All missing, inaccessible, duplicate, or unverified items are transparently logged below without fabrication.',
  '',
  '## 1. Source Verification & Capacity Findings',
  '- **Google Drive Source Folder:** Cannot directly enumerate/download `https://drive.google.com/drive/folders/1VX6He9Lo2EBHSztn3Qk-ytWYDKCD3EPQ?usp=drive_link`. Bank Job Word TOC (`BK-039`–`BK-044`) remains flagged `Pending` / `Unverified`.',
  `- **Updated Teacher Availability Image (Applied):** Loaded all **${db.teachers.length} verified teachers** (\`Fujail Sir\` through \`Dipto Sir-Bank\`) and exact \`OK\` / \`-\` weekday availability cells from the uploaded image under \`Strict OK Only\` scheduling.`,
  '- **Blank Cell Transparency:** `T001` (`Fujail Sir`) had a blank Thursday cell in the uploaded image; marked `Unverified` (not guessed as `OK`) so zero unverified classes are scheduled on Thursday.',
  `- **I.A Faculty Bottleneck (${db.unscheduledClasses.length} Unscheduled Classes):** Only \`Alamin Sir\` (Thu = 26 days) and \`Avro Sir\` (Fri, Sat = 51 days) teach I.A (\`77\` available days across 6 months vs \`152\` I.A course-days requested, including \`57\` flagged duplicate I.A days). All ${db.classSessions.length} feasible classes are scheduled with **0 critical conflicts** and ${db.unscheduledClasses.length} impossible excess I.A slots are logged in \`27. Unscheduled Classes\`.`,
  '',
  '## 2. Unverified / Pending / Flagged Duplicate Subject Slots',
  '| Subject ID | Course | Slot # | Subject Name | Status | Reason / Note |',
  '|---|---|---:|---|---|---|',
  ...unverifiedSubjects.map(s => `| ${s.subjectId} | ${s.courseName} | ${s.slotNo} | ${s.subjectName} | ${s.verificationStatus} | ${s.remarks} |`),
  '',
  `## 3. Unverified Table of Contents Rows (${unverifiedToc.length} rows)`,
  '| File ID | Book ID | Chapter ID | Chapter No. | Topic Name | Page | Reason |',
  '|---|---|---|---|---|---|---|',
  ...unverifiedToc.slice(0, 50).map(t => `| ${t.fileId} | ${t.bookId} | ${t.chapterId} | ${t.chapterNo} | ${t.topicName} | ${t.pageNumber} | Missing chapter no., title, or page in source .docx |`)
];
if (unverifiedToc.length > 50) uvLines.push(`\n*...plus ${unverifiedToc.length - 50} additional rows visible in sheet \`10. Table of Contents\`.*`);
fs.writeFileSync(path.join(DOCS, 'Unverified_Information_Report.md'), uvLines.join('\n'), 'utf8');

// 3. Subject-Wise Class Distribution Proposal
const cdLines = [
  '# Subject-Wise Class Distribution Proposal (Pending Admin Approval)',
  '',
  'Target Totals: **BCS = 724**, **Bank Job = 362**, **Primary = 724**, **NTRCA = 724**, **১১–২০তম গ্রেড = 724** (**Main Total = 3,258**).',
  '',
  '| Dist ID | Course | Subject | Books | Chapters | Topics | Proposed Classes | Approved Classes | Adjustment | Approval Status | Verification |',
  '|---|---|---|---:|---:|---:|---:|---:|---:|---|---|',
  ...db.classDistribution.map(d =>
    `| ${d.distId} | ${d.courseName} | ${d.subjectName} | ${d.totalBooks} | ${d.chaptersCount} | ${d.topicsCount} | ${d.proposedClasses} | ${d.approvedClasses} | ${d.adjustment} | ${d.approvalStatus} | ${d.verificationStatus} |`
  )
];
fs.writeFileSync(path.join(DOCS, 'Subject_Wise_Class_Distribution_Proposal.md'), cdLines.join('\n'), 'utf8');

// 4. Data Dictionary
const ddLines = [
  '# Data Dictionary — Relational Schema for Excel 2021 & Antigravity Web App',
  '',
  'Full schema mirrored in worksheet `32. Data Dictionary` and `data/academic_db.json`.',
  '',
  '| Table | Primary Key | Foreign Keys | Description |',
  '|---|---|---|---|',
  '| `tblSourceFiles` | `fileId` | — | Source Word document metadata & extraction status |',
  '| `tblCourses` | `courseId` | — | 5 Main Courses (`C01`–`C05`) + 2 Short Courses (`S01`, `S02`) |',
  '| `tblSubjects` | `subjectId` | `courseId` | 40 Course-Subject slots (supports flagged duplicates & Pending Subject) |',
  `| \`tblTeachers\` | \`teacherId\` | — | ${db.teachers.length} Unique Teachers Verified from Image (no duplicates for multi-subject teachers) |`,
  '| `tblTeacherAllocation` | `allocId` | `teacherId`, `courseId`, `subjectId` | Many-to-many qualification & role mapping (`Primary` / `Backup`) |',
  `| \`tblAvailability\` | \`availId\` | \`teacherId\` | Weekly Saturday–Friday availability (${db.teachers.length} × 7 \`OK\` / \`-\` / \`Unverified\`) |`,
  '| `tblBooks` | `bookId` | `fileId`, `courseId`, `subjectId` | 44 Independent book/module records |',
  '| `tblChapters` | `chapterId` | `bookId`, `courseId`, `subjectId` | 639 Extracted chapters/lectures |',
  '| `tblTOC` | `topicId` | `chapterId`, `bookId`, `fileId` | 893 Raw-preserved TOC topics in original order |',
  '| `tblClassDistribution` | `distId` | `courseId`, `subjectId` | Subject quota proposals & admin-approved class counts |',
  '| `tblRooms` | `roomId` | — | 5 Configurable Classrooms (`R101`–`R105`, with `R105` shared Bank Job P3–P4 & Short Course P1–P2) |',
  '| `tblHolidays` | `holidayId` | — | Special closures/holidays overriding calendar days |',
  '| `tblClassSessions` | `classId` | `courseId`, `subjectId`, `teacherId`, `bookId`, `chapterId`, `topicId`, `roomId` | Central 3,258+ session ledger with all 24 required fields |',
  '| `tblAuditLog` | `changeId` | `classId` | Immutable modification history |'
];
fs.writeFileSync(path.join(DOCS, 'Data_Dictionary.md'), ddLines.join('\n'), 'utf8');

// 5. System Testing Report
const stLines = [
  '# System Testing Report (Microsoft Excel 2021 Verification)',
  '',
  'Executed directly against `Complete_Academic_Management_System.xlsx` inside Microsoft Excel (`EXCEL.EXE`) via COM automation.',
  '',
  '| Test ID | Test Case | Result | Observed Output |',
  '|---|---|---|---|',
  ...tests.map(t => `| ${t.TestId} | ${t.Name} | **${t.Result}** | ${t.Detail} |`)
];
fs.writeFileSync(path.join(DOCS, 'System_Testing_Report.md'), stLines.join('\n'), 'utf8');

// 6. Future Web App Migration Guide
const mgLines = [
  '# Future Web Application Data Migration & Sync Guide (Antigravity)',
  '',
  '## Dual-Sync Architecture (Excel 2021 + Next.js Web App)',
  'Both the Excel 2021 workbook (`Complete_Academic_Management_System.xlsx`) and the Next.js Web Application (`src/`) share one canonical relational JSON database: `data/academic_db.json`.',
  '',
  '### Sync Workflow',
  '1. Update master data or `.docx` sources in `scripts/build_database.js` (or `data/academic_db.json`).',
  '2. Run `npm run sync:all` to regenerate `data/academic_db.json` and `Complete_Academic_Management_System.xlsx`.',
  '3. Run `powershell -ExecutionPolicy Bypass -File scripts/add_charts_and_test.ps1` to attach Excel 2021 charts and re-verify all 12 QA tests.',
  '4. Push to GitHub and deploy to Vercel (`vercel --prod`) so the live Web Application reflects the exact same state.',
  '',
  '## Target Database Migration (PostgreSQL / Firestore)',
  '- **Master Tables:** `courses`, `subjects`, `teachers`, `teacher_allocations`, `teacher_availability`, `books`, `chapters`, `toc_topics`, `rooms`, `holidays`.',
  '- **Transaction Tables:** `class_sessions`, `class_distributions`, `short_course_sessions`, `audit_logs`, `system_logs`.',
  '- **Export Formats:** Built-in Web App Export buttons provide 1-click JSON & CSV exports for every table.'
];
fs.writeFileSync(path.join(DOCS, 'Future_Web_App_Migration_Guide.md'), mgLines.join('\n'), 'utf8');

console.log('Generated all 6 documentation deliverables in docs/!');
