# Data Dictionary — Relational Schema for Excel 2021 & Antigravity Web App

Full schema mirrored in worksheet `32. Data Dictionary` and `data/academic_db.json`.

| Table | Primary Key | Foreign Keys | Description |
|---|---|---|---|
| `tblSourceFiles` | `fileId` | — | Source Word document metadata & extraction status |
| `tblCourses` | `courseId` | — | 5 Main Courses (`C01`–`C05`) + 2 Short Courses (`S01`, `S02`) |
| `tblSubjects` | `subjectId` | `courseId` | 40 Course-Subject slots (supports flagged duplicates & Pending Subject) |
| `tblTeachers` | `teacherId` | — | 21 Unique Teachers Verified from Image (no duplicates for multi-subject teachers) |
| `tblTeacherAllocation` | `allocId` | `teacherId`, `courseId`, `subjectId` | Many-to-many qualification & role mapping (`Primary` / `Backup`) |
| `tblAvailability` | `availId` | `teacherId` | Weekly Saturday–Friday availability (21 × 7 `OK` / `-` / `Unverified`) |
| `tblBooks` | `bookId` | `fileId`, `courseId`, `subjectId` | 44 Independent book/module records |
| `tblChapters` | `chapterId` | `bookId`, `courseId`, `subjectId` | 639 Extracted chapters/lectures |
| `tblTOC` | `topicId` | `chapterId`, `bookId`, `fileId` | 893 Raw-preserved TOC topics in original order |
| `tblClassDistribution` | `distId` | `courseId`, `subjectId` | Subject quota proposals & admin-approved class counts |
| `tblRooms` | `roomId` | — | 5 Configurable Classrooms (`R101`–`R105`, with `R105` shared Bank Job P3–P4 & Short Course P1–P2) |
| `tblHolidays` | `holidayId` | — | Special closures/holidays overriding calendar days |
| `tblClassSessions` | `classId` | `courseId`, `subjectId`, `teacherId`, `bookId`, `chapterId`, `topicId`, `roomId` | Central 3,258+ session ledger with all 24 required fields |
| `tblAuditLog` | `changeId` | `classId` | Immutable modification history |