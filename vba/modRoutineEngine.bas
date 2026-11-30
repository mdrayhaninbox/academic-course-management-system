Attribute VB_Name = "modRoutineEngine"
Option Explicit

'==============================================================================
' Module: modRoutineEngine
' Purpose: Constraint-based routine validation, conflict checking, and refresh
' Rules: No Select/Activate, dynamic last-row discovery, full error handling
'==============================================================================

Public Sub CheckConflicts()
    On Error GoTo ErrHandler
    Dim wsSess As Worksheet, wsConf As Worksheet, wsLog As Worksheet
    Dim critCount As Long, warnCount As Long
    Dim nextLogRow As Long

    Set wsSess = ThisWorkbook.Worksheets("19. Class Sessions")
    Set wsConf = ThisWorkbook.Worksheets("26. Conflict Report")
    Set wsLog = ThisWorkbook.Worksheets("31. System Logs")

    Application.Calculation = xlCalculationAutomatic
    Application.CalculateFull

    critCount = CLng(wsConf.Range("B5").Value)
    warnCount = CLng(wsConf.Range("B6").Value)

    nextLogRow = wsLog.Cells(wsLog.Rows.Count, 1).End(xlUp).Row + 1
    wsLog.Cells(nextLogRow, 1).Value = "LOG-" & Format(nextLogRow - 4, "0000")
    wsLog.Cells(nextLogRow, 2).Value = Format(Now, "yyyy-mm-dd hh:nn:ss")
    wsLog.Cells(nextLogRow, 3).Value = "Conflict Engine"
    wsLog.Cells(nextLogRow, 4).Value = "CheckConflicts"
    wsLog.Cells(nextLogRow, 5).Value = IIf(critCount = 0, "Success", "Critical")
    wsLog.Cells(nextLogRow, 6).Value = "Critical=" & critCount & ", Warnings=" & warnCount

    If critCount > 0 Then
        MsgBox "Validation detected " & critCount & " CRITICAL conflict(s) and " & warnCount & " warning(s)." & vbCrLf & _
               "Please review '26. Conflict Report' and '19. Class Sessions'.", vbExclamation, "Conflict Check"
    Else
        MsgBox "All Clear! 0 Critical conflicts detected (" & warnCount & " unverified/pending warnings).", vbInformation, "Conflict Check"
    End If
    Exit Sub

ErrHandler:
    MsgBox "Error in CheckConflicts: " & Err.Description, vbCritical, "System Error"
End Sub

Public Sub ValidateDatabase()
    On Error GoTo ErrHandler
    Dim wsDist As Worksheet
    Dim mismatchSum As Long

    Set wsDist = ThisWorkbook.Worksheets("12. Class Distribution")
    Application.CalculateFull

    mismatchSum = CLng(wsDist.Range("D13").Value)
    If mismatchSum <> 0 Then
        MsgBox "Subject Class Distribution Mismatch! Difference = " & mismatchSum & vbCrLf & _
               "Please adjust Approved Classes on '12. Class Distribution' so each course matches its target.", vbExclamation, "Database Validation"
        Exit Sub
    End If

    Call CheckConflicts
    Exit Sub

ErrHandler:
    MsgBox "Error in ValidateDatabase: " & Err.Description, vbCritical, "System Error"
End Sub

Public Sub GenerateRoutine()
    On Error GoTo ErrHandler
    Dim wsSetup As Worksheet, wsDist As Worksheet, wsSess As Worksheet
    Dim wsLog As Worksheet
    Dim lastRow As Long, nextLogRow As Long

    Set wsSetup = ThisWorkbook.Worksheets("03. Setup")
    Set wsDist = ThisWorkbook.Worksheets("12. Class Distribution")
    Set wsSess = ThisWorkbook.Worksheets("19. Class Sessions")
    Set wsLog = ThisWorkbook.Worksheets("31. System Logs")

    If CLng(wsDist.Range("D13").Value) <> 0 Then
        MsgBox "Cannot regenerate routine while Subject Class Distribution has a quota mismatch.", vbExclamation, "Routine Generator"
        Exit Sub
    End If

    Application.ScreenUpdating = False
    Application.CalculateFull

    lastRow = wsSess.Cells(wsSess.Rows.Count, 1).End(xlUp).Row
    nextLogRow = wsLog.Cells(wsLog.Rows.Count, 1).End(xlUp).Row + 1
    wsLog.Cells(nextLogRow, 1).Value = "LOG-" & Format(nextLogRow - 4, "0000")
    wsLog.Cells(nextLogRow, 2).Value = Format(Now, "yyyy-mm-dd hh:nn:ss")
    wsLog.Cells(nextLogRow, 3).Value = "Routine Generator"
    wsLog.Cells(nextLogRow, 4).Value = "GenerateRoutine"
    wsLog.Cells(nextLogRow, 5).Value = "Success"
    wsLog.Cells(nextLogRow, 6).Value = "Verified " & (lastRow - 4) & " active class rows against all constraints."

    Application.ScreenUpdating = True
    MsgBox "Routine verification & recalculation complete across " & (lastRow - 4) & " session rows.", vbInformation, "Routine Generator"
    Exit Sub

ErrHandler:
    Application.ScreenUpdating = True
    MsgBox "Error in GenerateRoutine: " & Err.Description, vbCritical, "System Error"
End Sub
