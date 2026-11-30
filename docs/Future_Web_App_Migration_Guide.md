# Future Web Application Data Migration & Sync Guide (Antigravity)

## Dual-Sync Architecture (Excel 2021 + Next.js Web App)
Both the Excel 2021 workbook (`Complete_Academic_Management_System.xlsx`) and the Next.js Web Application (`src/`) share one canonical relational JSON database: `data/academic_db.json`.

### Sync Workflow
1. Update master data or `.docx` sources in `scripts/build_database.js` (or `data/academic_db.json`).
2. Run `npm run sync:all` to regenerate `data/academic_db.json` and `Complete_Academic_Management_System.xlsx`.
3. Run `powershell -ExecutionPolicy Bypass -File scripts/add_charts_and_test.ps1` to attach Excel 2021 charts and re-verify all 12 QA tests.
4. Push to GitHub and deploy to Vercel (`vercel --prod`) so the live Web Application reflects the exact same state.

## Target Database Migration (PostgreSQL / Firestore)
- **Master Tables:** `courses`, `subjects`, `teachers`, `teacher_allocations`, `teacher_availability`, `books`, `chapters`, `toc_topics`, `rooms`, `holidays`.
- **Transaction Tables:** `class_sessions`, `class_distributions`, `short_course_sessions`, `audit_logs`, `system_logs`.
- **Export Formats:** Built-in Web App Export buttons provide 1-click JSON & CSV exports for every table.