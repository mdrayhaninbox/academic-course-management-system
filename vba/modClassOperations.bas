Attribute VB_Name = "modClassOperations"
Option Explicit

'==============================================================================
' Module: modClassOperations
' Purpose: Safe manual operations on 19. Class Sessions with Audit Log history
'==============================================================================

Public Sub MarkAsCompleted(ByVal targetClassId As String, Optional ByVal actualDurationMin As Long = 120)
    On Error GoTo ErrHandler
    Dim wsSess As Worksheet
    Dim lastRow As Long, r As Long, foundRow As Long
    Dim oldStatus As String

    Set wsSess = ThisWorkbook.Worksheets("19. Class Sessions")
    lastRow = wsSess.Cells(wsSess.Rows.Count, 1).End(xlUp).Row
    foundRow = 0

    For r = 5 To lastRow
        If CStr(wsSess.Cells(r, 1).Value) = targetClassId Then
            foundRow = r
            Exit For
        End If
    Next r

    If foundRow = 0 Then
        MsgBox "Class ID '" & targetClassId & "' not found in 19. Class Sessions.", vbExclamation, "Mark Completed"
        Exit Sub
    End If

    oldStatus = CStr(wsSess.Cells(foundRow, 19).Value)
    wsSess.Cells(foundRow, 19).Value = "Completed"
    wsSess.Cells(foundRow, 20).Value = Date
    wsSess.Cells(foundRow, 21).Value = actualDurationMin
    wsSess.Cells(foundRow, 24).Value = Date

    Call LogAuditEntry(targetClassId, oldStatus, "Completed", "Class Status", "Class marked Completed via VBA")
    Application.CalculateFull
    Exit Sub

ErrHandler:
    MsgBox "Error in MarkAsCompleted: " & Err.Description, vbCritical, "System Error"
End Sub

Public Sub RescheduleClass(ByVal targetClassId As String, ByVal newDate As Date, ByVal newPeriod As String, ByVal newRoomId As String, ByVal reasonText As String)
    On Error GoTo ErrHandler
    Dim wsSess As Worksheet
    Dim lastRow As Long, r As Long, foundRow As Long, newRow As Long
    Dim newClassId As String

    If Trim(reasonText) = "" Then
        MsgBox "A reason is required to reschedule a class.", vbExclamation, "Validation"
        Exit Sub
    End If

    Set wsSess = ThisWorkbook.Worksheets("19. Class Sessions")
    lastRow = wsSess.Cells(wsSess.Rows.Count, 1).End(xlUp).Row
    foundRow = 0

    For r = 5 To lastRow
        If CStr(wsSess.Cells(r, 1).Value) = targetClassId Then
            foundRow = r
            Exit For
        End If
    Next r

    If foundRow = 0 Then
        MsgBox "Class ID '" & targetClassId & "' not found.", vbExclamation, "Reschedule Class"
        Exit Sub
    End If

    ' Preserve original record as Rescheduled and create linked Make-up session
    wsSess.Cells(foundRow, 19).Value = "Rescheduled"
    wsSess.Cells(foundRow, 24).Value = Date

    newRow = lastRow + 1
    newClassId = "CLS-" & Format(newRow - 4, "0000")
    wsSess.Cells(newRow, 1).Value = newClassId
    wsSess.Cells(newRow, 2).Value = wsSess.Cells(foundRow, 2).Value
    wsSess.Cells(newRow, 3).Value = wsSess.Cells(foundRow, 3).Value
    wsSess.Cells(newRow, 4).Value = wsSess.Cells(foundRow, 4).Value
    wsSess.Cells(newRow, 5).Value = wsSess.Cells(foundRow, 5).Value
    wsSess.Cells(newRow, 6).Value = wsSess.Cells(foundRow, 6).Value
    wsSess.Cells(newRow, 7).Value = wsSess.Cells(foundRow, 7).Value
    wsSess.Cells(newRow, 8).Value = wsSess.Cells(foundRow, 8).Value
    wsSess.Cells(newRow, 9).Value = newDate
    wsSess.Cells(newRow, 10).Value = newPeriod
    wsSess.Cells(newRow, 14).Value = newRoomId
    wsSess.Cells(newRow, 15).Value = "Make-up"
    wsSess.Cells(newRow, 16).Value = wsSess.Cells(foundRow, 16).Value
    wsSess.Cells(newRow, 17).Value = wsSess.Cells(foundRow, 17).Value
    wsSess.Cells(newRow, 18).Value = targetClassId
    wsSess.Cells(newRow, 19).Value = "Planned"
    wsSess.Cells(newRow, 22).Value = "Rescheduled from " & targetClassId & ": " & reasonText
    wsSess.Cells(newRow, 23).Value = Date
    wsSess.Cells(newRow, 24).Value = Date

    wsSess.Cells(foundRow, 18).Value = newClassId

    Call LogAuditEntry(targetClassId, CStr(wsSess.Cells(foundRow, 9).Value) & " " & CStr(wsSess.Cells(foundRow, 10).Value), _
                       Format(newDate, "yyyy-mm-dd") & " " & newPeriod & " (" & newClassId & ")", "Reschedule", reasonText)
    Application.CalculateFull
    Exit Sub

ErrHandler:
    MsgBox "Error in RescheduleClass: " & Err.Description, vbCritical, "System Error"
End Sub

Public Sub LogAuditEntry(ByVal classId As String, ByVal oldVal As String, ByVal newVal As String, ByVal fieldName As String, ByVal reasonText As String)
    On Error GoTo ErrHandler
    Dim wsAudit As Worksheet
    Dim nextRow As Long

    Set wsAudit = ThisWorkbook.Worksheets("28. Audit Log")
    nextRow = wsAudit.Cells(wsAudit.Rows.Count, 1).End(xlUp).Row + 1
    If nextRow < 5 Then nextRow = 5

    wsAudit.Cells(nextRow, 1).Value = "AUD-" & Format(nextRow - 4, "0000")
    wsAudit.Cells(nextRow, 2).Value = classId
    wsAudit.Cells(nextRow, 3).Value = oldVal
    wsAudit.Cells(nextRow, 4).Value = newVal
    wsAudit.Cells(nextRow, 5).Value = fieldName
    wsAudit.Cells(nextRow, 6).Value = Application.UserName
    wsAudit.Cells(nextRow, 7).Value = Format(Date, "yyyy-mm-dd")
    wsAudit.Cells(nextRow, 8).Value = reasonText
    Exit Sub

ErrHandler:
    MsgBox "Error writing Audit Log: " & Err.Description, vbCritical, "System Error"
End Sub
