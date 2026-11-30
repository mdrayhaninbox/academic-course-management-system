# Complete 6-Month Academic & Course Management System

Synchronized **Excel 2021 Master Workbook (32 worksheets + 7 charts)** + **Next.js 15 Web Application** + **Firebase Auth & Cloud Firestore Real-Time Sync** + **Bi-directional Dual-Sync Pipeline**.

## Live Links
- **Production Web App (Vercel):** https://biddabari-routine2.vercel.app (also aliased at https://academic-course-management-system-m.vercel.app)
- **GitHub Repository:** https://github.com/mdrayhaninbox/academic-course-management-system
- **Firebase Console Project:** `academic-course-mgmt-2026`

## Key Capabilities
- **181-Day Academic Calendar:** `01 Nov 2026` – `30 Apr 2027` (7 days/week, configurable holiday overrides)
- **7 Courses:** 5 Main Courses (`BCS` 724, `Bank Job` 362, `Primary` 724, `NTRCA` 724, `১১–২০তম গ্রেড` 724 = **3,258 classes**) + 2 Short Course slots (`Short Course`, `Short Course 2`)
- **Course Content & Syllabus Manager:** Select Course → Book → inspect/edit all Chapters & Topics, add/check Sub-Topics, and view/link exact scheduled class dates & assigned teachers
- **Constraint-Based Scheduling & 20-Rule Conflict Engine:** Teacher double-booking, room collision, course period restrictions (Bank Job restricted to P3 & P4), weekly unavailable days, daily/weekly workload limits, Course-Day 1-Teacher block rule, and quota verification
- **Word (`.docx`) TOC Archive:** Complete Bijoy-to-Unicode extraction of 5 local `.docx` files (**44 books, 639 chapters, 893 topics**) preserving original order
- **Cloud Persistence & Security:** Public read-only student/viewer access with Firebase Auth (Google + Email/Password) required for admin edits, validated by `firestore.rules`

## Dual-Sync Commands (Excel + Web + Firebase)
```bash
npm run sync:pull    # Pull live admin edits from Cloud Firestore into data/academic_db.json & public/academic_db.json
npm run sync:excel   # Regenerate Complete_Academic_Management_System.xlsx from academic_db.json
npm run sync:all     # Rebuild academic_db.json from Word/master rules + regenerate Excel workbook
npm run build        # Verify TypeScript + Next.js production build
```

After updating `Complete_Academic_Management_System.xlsx`, run:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/add_charts_and_test.ps1
```
to attach the 7 native Excel charts and run all 12 Microsoft Excel COM QA checks (`0` formula errors).
