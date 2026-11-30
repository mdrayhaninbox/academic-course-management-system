# System Testing Report (Microsoft Excel 2021 Verification)

Executed directly against `Complete_Academic_Management_System.xlsx` inside Microsoft Excel (`EXCEL.EXE`) via COM automation.

| Test ID | Test Case | Result | Observed Output |
|---|---|---|---|
| Test 01 | Calendar 181 Days (01 Nov 2026 - 30 Apr 2027) | **PASS** | Setup!C7 = 181 days |
| Test 02 | Course Reconciliation (Target=3258, Scheduled=2958 + Unscheduled=300) | **PASS** | Target=[724,362,724,724,724=3258] | Scheduled=[660,362,700,640,596=2958] | Unscheduled=300 |
| Test 03 | Daily Schedule (18 main classes on 2026-11-01) | **PASS** | Daily Routine!G4 = 18 |
| Test 04 | Teacher Double-Booking Conflict Detection | **PASS** | CNF-01 detected 2 conflicting rows when T-ID duplicated in same Date+Period |
| Test 05 | Room Double-Booking Conflict Detection | **PASS** | CNF-02 detected 2 conflicting rows when Room ID duplicated in same Date+Period |
| Test 06 | Teacher Unavailable Weekday Detection (-) | **PASS** | CNF-04 detected 40 unavailable-day assignments when T013 Sunday set to '-' |
| Test 07 | Class Completion Propagation Across All Modules | **PASS** | Dashboard=1, Subject=1, Teacher=1, Book=1, Chapter=1 |
| Test 08 | Manual Editing Updates Downstream Reports | **PASS** | Room Report R105 usage dynamically updated from 362 to 363 |
| Test 09 | Short Course Operational Conflict + Main Quota Isolation | **PASS** | SC conflict=TEACHER CONFLICT, Main Scheduled remains 2958 |
| Test 10 | Relational Data Integrity & 0 Critical Hard-Constraint Violations | **PASS** | Clean-state Critical Conflicts = 0 |
| Test 11 | Unscheduled Classes Handling & Explanation | **PASS** | Unscheduled Classes!B4 tracked 300 existing + test row -> 301 total |
| Test 12 | Microsoft Excel Formula Compatibility Scan (All 32 Sheets) | **PASS** | Scanned all 32 worksheets; formula errors found = 0 |