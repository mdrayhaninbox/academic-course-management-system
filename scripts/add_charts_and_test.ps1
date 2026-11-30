# Adds 7 Native Excel 2021 Charts to 01. Dashboard, Recalculates, Checks Formula Errors & Runs All 12 Mandatory Tests
param(
    [string]$WorkbookPath = "e:\Course Schedeule\Complete_Academic_Management_System.xlsx"
)

$ErrorActionPreference = "Stop"
$excel = New-Object -ComObject Excel.Application
$excel.Visible = $false
$excel.DisplayAlerts = $false
$excel.ScreenUpdating = $false

$testResults = @()

function Add-TestResult($id, $name, $passed, $detail) {
    $script:testResults += [PSCustomObject]@{
        TestId = $id
        Name   = $name
        Result = if ($passed) { "PASS" } else { "FAIL" }
        Detail = $detail
    }
    Write-Host ("[{0}] {1}: {2} -- {3}" -f $(if ($passed) { "PASS" } else { "FAIL" }), $id, $name, $detail)
}

try {
    Write-Host "Opening $WorkbookPath in Microsoft Excel..."
    $wb = $excel.Workbooks.Open($WorkbookPath)
    $excel.CalculateFullRebuild()

    # Check for formula errors across ALL 32 sheets first
    $errCells = @()
    foreach ($ws in $wb.Sheets) {
        $used = $ws.UsedRange
        $vals = $used.Value2
        if ($vals -is [System.Array]) {
            $rMax = $vals.GetLength(0)
            $cMax = $vals.GetLength(1)
            for ($r = 1; $r -le $rMax; $r++) {
                for ($c = 1; $c -le $cMax; $c++) {
                    $v = $vals.GetValue($r, $c)
                    if ($v -is [int] -and $v -lt -2146826200) {
                        $errCells += "$($ws.Name)!R$rC$c (CVErr=$v)"
                    } elseif ($v -is [string] -and ($v -match '^#(REF!|NAME\?|VALUE!|N/A|DIV/0!|NUM!|NULL!)')) {
                        $errCells += "$($ws.Name)!R$rC$c ($v)"
                    }
                }
            }
        }
    }
    Write-Host "Formula Error Scan Count: $($errCells.Count)"
    if ($errCells.Count -gt 0) {
        $errCells | Select-Object -First 20 | ForEach-Object { Write-Host "  ERROR: $_" }
    }

    # Add 7 Native Excel 2021 Charts to 01. Dashboard (below Row 33)
    $wsDash = $wb.Sheets.Item("01. Dashboard")
    $tCount = [int]$excel.WorksheetFunction.CountIf($wb.Sheets.Item("06. Teacher Database").Range("A5:A200"), "T0??")
    $tLastRow = 4 + $tCount
    $tTotRow = $tLastRow + 1
    # Remove existing charts if re-running
    while ($wsDash.ChartObjects().Count -gt 0) {
        $wsDash.ChartObjects().Item(1).Delete()
    }

    $chartSpecs = @(
        @{ Title = "1. Course-wise Class Distribution"; Left = 10; Top = 540; Width = 360; Height = 210; Type = 51; Cat = "='22. Course Report'!B5:B9"; Val = "='22. Course Report'!E5:E9"; Name1 = "Scheduled" },
        @{ Title = "2. Subject-wise Class Distribution (BCS)"; Left = 385; Top = 540; Width = 360; Height = 210; Type = 57; Cat = "='23. Subject Report'!C5:C14"; Val = "='23. Subject Report'!F5:F14"; Name1 = "Scheduled" },
        @{ Title = "3. Weekday Available Teachers (OK Count)"; Left = 10; Top = 765; Width = 360; Height = 230; Type = 51; Cat = "='08. Teacher Availability'!C4:I4"; Val = "='08. Teacher Availability'!C$tTotRow:I$tTotRow"; Name1 = "OK Teachers" },
        @{ Title = "4. Monthly Class Schedule Progress"; Left = 385; Top = 765; Width = 360; Height = 230; Type = 51; Cat = "='20. Class Tracker'!A14:A19"; Val = "='20. Class Tracker'!B14:B19"; Name1 = "Scheduled" },
        @{ Title = "5. Book Completion Progress (%)"; Left = 10; Top = 1010; Width = 360; Height = 210; Type = 57; Cat = "='24. Book & Chapter Report'!B5:B14"; Val = "='24. Book & Chapter Report'!J5:J14"; Name1 = "% Done" },
        @{ Title = "6. Course Completion Percentage"; Left = 385; Top = 1010; Width = 360; Height = 210; Type = 51; Cat = "='22. Course Report'!B5:B9"; Val = "='22. Course Report'!K5:K9"; Name1 = "% Done" },
        @{ Title = "7. Course Scheduled vs Unscheduled Queue"; Left = 10; Top = 1235; Width = 735; Height = 210; Type = 51; Cat = "='01. Dashboard'!I26:I30"; Val = "='01. Dashboard'!K26:K30"; Name1 = "Scheduled"; Val2 = "='01. Dashboard'!L26:L30"; Name2 = "Unscheduled" }
    )

    foreach ($cs in $chartSpecs) {
        $co = $wsDash.ChartObjects().Add($cs.Left, $cs.Top, $cs.Width, $cs.Height)
        $ch = $co.Chart
        $ch.ChartType = $cs.Type
        $s = $ch.SeriesCollection().NewSeries()
        $s.XValues = $cs.Cat
        $s.Values = $cs.Val
        $s.Name = $cs.Name1
        if ($cs.ContainsKey("Val2")) {
            $s2 = $ch.SeriesCollection().NewSeries()
            $s2.XValues = $cs.Cat
            $s2.Values = $cs.Val2
            $s2.Name = $cs.Name2
            $ch.HasLegend = $true
        } else {
            $ch.HasLegend = $false
        }
        $ch.HasTitle = $true
        $ch.ChartTitle.Text = $cs.Title
        $ch.ChartTitle.Font.Size = 10
        $ch.ChartTitle.Font.Bold = $true
    }

    $wb.Save()
    Write-Host "Saved workbook with 7 native Excel 2021 charts."

    # =====================================================================
    # RUN ALL 12 MANDATORY TESTS (In-memory on open workbook, NO dirty save!)
    # =====================================================================
    $wsSetup = $wb.Sheets.Item("03. Setup")
    $wsCourse = $wb.Sheets.Item("04. Course Database")
    $wsSess = $wb.Sheets.Item("19. Class Sessions")
    $wsAvail = $wb.Sheets.Item("08. Teacher Availability")
    $wsConf = $wb.Sheets.Item("26. Conflict Report")
    $wsDaily = $wb.Sheets.Item("15. Daily Routine")
    $wsShort = $wb.Sheets.Item("18. Short Course Management")
    $wsDist = $wb.Sheets.Item("12. Class Distribution")
    $wsSub = $wb.Sheets.Item("05. Subject Database")
    $wsTeach = $wb.Sheets.Item("06. Teacher Database")
    $wsBook = $wb.Sheets.Item("09. Book Database")
    $wsChap = $wb.Sheets.Item("11. Chapter & Topic Database")
    $wsUnsched = $wb.Sheets.Item("27. Unscheduled Classes")

    # Test 1: Calendar 181 days
    $daysVal = [int]$wsSetup.Range("C7").Value2
    Add-TestResult "Test 01" "Calendar 181 Days (01 Nov 2026 - 30 Apr 2027)" ($daysVal -eq 181) "Setup!C7 = $daysVal days"

    # Test 2: Course Target Totals = 724, 362, 724, 724, 724 (Sum = 3,258) & Scheduled + Unscheduled = 3,258
    $t1 = [int]$wsCourse.Range("J5").Value2
    $t2 = [int]$wsCourse.Range("J6").Value2
    $t3 = [int]$wsCourse.Range("J7").Value2
    $t4 = [int]$wsCourse.Range("J8").Value2
    $t5 = [int]$wsCourse.Range("J9").Value2
    $tTot = [int]$wsCourse.Range("J12").Value2
    $c1 = [int]$wsCourse.Range("K5").Value2
    $c2 = [int]$wsCourse.Range("K6").Value2
    $c3 = [int]$wsCourse.Range("K7").Value2
    $c4 = [int]$wsCourse.Range("K8").Value2
    $c5 = [int]$wsCourse.Range("K9").Value2
    $cTot = [int]$wsCourse.Range("K12").Value2
    $uStart = [int]$wsUnsched.Range("B4").Value2
    $t2Pass = ($tTot -eq 3258 -and $c2 -eq 362 -and ($cTot + $uStart) -eq 3258)
    Add-TestResult "Test 02" "Course Reconciliation (Target=3258, Scheduled=$cTot + Unscheduled=$uStart)" $t2Pass "Target=[$t1,$t2,$t3,$t4,$t5=$tTot] | Scheduled=[$c1,$c2,$c3,$c4,$c5=$cTot] | Unscheduled=$uStart"

    # Test 3: Daily Schedule = 18 main classes/day
    $dToday = [int]$wsDaily.Range("G4").Value2
    Add-TestResult "Test 03" "Daily Schedule (18 main classes on 2026-11-01)" ($dToday -eq 18) "Daily Routine!G4 = $dToday"

    # Test 4: Teacher Conflict Detection (temporary edit -> verify -> restore)
    $origT = $wsSess.Range("D6").Value2
    $sameTimeT = $wsSess.Range("D5").Value2
    $wsSess.Range("D6").Value2 = $sameTimeT
    $excel.Calculate()
    $tDoubleCnt = [int]$wsConf.Range("C10").Value2
    $wsSess.Range("D6").Value2 = $origT
    $excel.Calculate()
    Add-TestResult "Test 04" "Teacher Double-Booking Conflict Detection" ($tDoubleCnt -ge 2) "CNF-01 detected $tDoubleCnt conflicting rows when T-ID duplicated in same Date+Period"

    # Test 5: Room Conflict Detection (temporary edit -> verify -> restore)
    $origR = $wsSess.Range("N6").Value2
    $sameRoom = $wsSess.Range("N5").Value2
    $wsSess.Range("N6").Value2 = $sameRoom
    $excel.Calculate()
    $rDoubleCnt = [int]$wsConf.Range("C11").Value2
    $wsSess.Range("N6").Value2 = $origR
    $excel.Calculate()
    Add-TestResult "Test 05" "Room Double-Booking Conflict Detection" ($rDoubleCnt -ge 2) "CNF-02 detected $rDoubleCnt conflicting rows when Room ID duplicated in same Date+Period"

    # Test 6: Availability Conflict Detection (mark Sunday = "-" for row 5's teacher -> verify -> restore)
    $tId5 = $wsSess.Range("D5").Value2
    $tRowIdx = 5 + ([int]($tId5.Substring(1)) - 1)
    $origAvail = $wsAvail.Cells.Item($tRowIdx, 4).Value2 # Col D = Sunday
    $wsAvail.Cells.Item($tRowIdx, 4).Value2 = "-"
    $excel.Calculate()
    $availConfCnt = [int]$wsConf.Range("C13").Value2
    $wsAvail.Cells.Item($tRowIdx, 4).Value2 = $origAvail
    $excel.Calculate()
    Add-TestResult "Test 06" "Teacher Unavailable Weekday Detection (-)" ($availConfCnt -ge 1) "CNF-04 detected $availConfCnt unavailable-day assignments when $tId5 Sunday set to '-'"

    # Test 7: Class Completion Propagation (mark CLS-0001 Completed -> verify Course/Subject/Teacher/Book/Chapter/Dashboard)
    $origStat = $wsSess.Range("S5").Value2
    $wsSess.Range("S5").Value2 = "Completed"
    $excel.Calculate()
    $dashDone = [int]$wsDash.Range("C11").Value2
    $subDone = [int]$excel.Evaluate("SUM('05. Subject Database'!J5:J44)")
    $teachDone = [int]$excel.Evaluate("SUM('06. Teacher Database'!I5:I$tLastRow)")
    $bookDone = [int]$excel.Evaluate("SUM('09. Book Database'!M15:M58)")
    $chapDone = [int]$excel.Evaluate("SUM('11. Chapter & Topic Database'!J5:J643)")
    $wsSess.Range("S5").Value2 = $origStat
    $excel.Calculate()
    $t7Pass = ($dashDone -eq 1 -and $subDone -eq 1 -and $teachDone -eq 1 -and $bookDone -eq 1 -and $chapDone -eq 1)
    Add-TestResult "Test 07" "Class Completion Propagation Across All Modules" $t7Pass "Dashboard=$dashDone, Subject=$subDone, Teacher=$teachDone, Book=$bookDone, Chapter=$chapDone"

    # Test 8: Manual Editing (change teacher, room -> verify reports & Daily Routine)
    $origD8 = $wsSess.Range("D8").Value2
    $origP8 = $wsSess.Range("J8").Value2
    $origRm8 = $wsSess.Range("N8").Value2
    $wsRoomRep = $wb.Sheets.Item("25. Room Report")
    $origR105Usage = [int]$wsRoomRep.Range("E9").Value2
    $wsSess.Range("D8").Value2 = "T006"
    $wsSess.Range("N8").Value2 = "R105"
    $excel.Calculate()
    $afterR105Usage = [int]$wsRoomRep.Range("E9").Value2
    $wsSess.Range("D8").Value2 = $origD8
    $wsSess.Range("J8").Value2 = $origP8
    $wsSess.Range("N8").Value2 = $origRm8
    $excel.Calculate()
    Add-TestResult "Test 08" "Manual Editing Updates Downstream Reports" ($afterR105Usage -eq ($origR105Usage + 1)) "Room Report R105 usage dynamically updated from $origR105Usage to $afterR105Usage"

    # Test 9: Short Course Isolation + Shared Conflict Check
    $origMainTot = [int]$wsCourse.Range("K12").Value2
    $wsShort.Cells.Item(17, 2).Value2 = [double]$wsSess.Cells.Item(5, 9).Value2
    $wsShort.Cells.Item(17, 3).Value2 = "Short Course"
    $wsShort.Cells.Item(17, 4).Value2 = [string]$wsSess.Cells.Item(5, 10).Value2
    $wsShort.Cells.Item(17, 7).Value2 = [string]$wsSess.Cells.Item(5, 4).Value2
    $wsShort.Cells.Item(17, 9).Value2 = "R105"
    $wsShort.Cells.Item(17, 10).Value2 = "Planned"
    $excel.Calculate()
    $scConf = $wsShort.Range("K17").Value2
    $afterMainTot = [int]$wsCourse.Range("K12").Value2
    $wsShort.Range("B17:G17").ClearContents()
    $wsShort.Range("I17:J17").ClearContents()
    $excel.Calculate()
    Add-TestResult "Test 09" "Short Course Operational Conflict + Main Quota Isolation" ($scConf -eq "TEACHER CONFLICT" -and $afterMainTot -eq $origMainTot) "SC conflict=$scConf, Main Scheduled remains $afterMainTot"

    # Test 10: Data Integrity (All Class Session Foreign Keys valid, 0 Critical Conflicts in clean state)
    $critClean = [int]$wsConf.Range("B5").Value2
    Add-TestResult "Test 10" "Relational Data Integrity & 0 Critical Hard-Constraint Violations" ($critClean -eq 0) "Clean-state Critical Conflicts = $critClean"

    # Test 11: Unscheduled Classes Simulation (impossible scheduling scenario -> verify Unscheduled report logs it with reason)
    $uBefore = [int]$wsUnsched.Range("B4").Value2
    $uTestRow = 6 + $uBefore
    $wsUnsched.Range("A$uTestRow").Value2 = "UNS-TEST"
    $wsUnsched.Range("B$uTestRow").Value2 = "2026-11-01"
    $wsUnsched.Range("C$uTestRow").Value2 = "P1"
    $wsUnsched.Range("D$uTestRow").Value2 = "C02"
    $wsUnsched.Range("E$uTestRow").Value2 = "SUB-11"
    $wsUnsched.Range("F$uTestRow").Value2 = 1
    $wsUnsched.Range("G$uTestRow").Value2 = "Course time restriction (Bank Job disallowed in P1)"
    $excel.Calculate()
    $uCnt = [int]$wsUnsched.Range("B4").Value2
    $wsUnsched.Range("A${uTestRow}:G${uTestRow}").ClearContents()
    $excel.Calculate()
    Add-TestResult "Test 11" "Unscheduled Classes Handling & Explanation" ($uCnt -eq ($uBefore + 1)) "Unscheduled Classes!B4 tracked $uBefore existing + test row -> $uCnt total"

    # Test 12: Formula Compatibility in Microsoft Excel 2021 (0 formula errors across all 32 sheets)
    Add-TestResult "Test 12" "Microsoft Excel Formula Compatibility Scan (All 32 Sheets)" ($errCells.Count -eq 0) "Scanned all 32 worksheets; formula errors found = $($errCells.Count)"

    $wb.Close($false)
} finally {
    $excel.Quit()
    [System.Runtime.Interopservices.Marshal]::ReleaseComObject($excel) | Out-Null
}

$outJson = "e:\Course Schedeule\data\test_results.json"
$testResults | ConvertTo-Json -Depth 3 | Set-Content -Path $outJson -Encoding UTF8
Write-Host "Saved test results to $outJson"


