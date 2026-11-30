Attribute VB_Name = "modReportsAndBackup"
Option Explicit

'==============================================================================
' Module: modReportsAndBackup
' Purpose: Refresh Dashboard, Reset Filters, PDF Export & Safe Workbook Backup
'==============================================================================

Public Sub RefreshDashboard()
    On Error GoTo ErrHandler
    Application.ScreenUpdating = False
    Application.CalculateFullRebuild
    Application.ScreenUpdating = True
    MsgBox "Dashboard and all linked reports refreshed successfully.", vbInformation, "Refresh Dashboard"
    Exit Sub

ErrHandler:
    Application.ScreenUpdating = True
    MsgBox "Error refreshing dashboard: " & Err.Description, vbCritical, "System Error"
End Sub

Public Sub ResetDashboardFilters()
    On Error GoTo ErrHandler
    Dim wsDash As Worksheet
    Set wsDash = ThisWorkbook.Worksheets("01. Dashboard")

    wsDash.Range("B6").Value = "All"
    wsDash.Range("D6").Value = "All"
    wsDash.Range("F6").Value = "All"
    wsDash.Range("I6").Value = "All"
    wsDash.Range("K6").Value = "All"
    wsDash.Range("M6").Value = "All"
    Application.Calculate
    Exit Sub

ErrHandler:
    MsgBox "Error resetting filters: " & Err.Description, vbCritical, "System Error"
End Sub

Public Sub ExportRoutineToPDF()
    On Error GoTo ErrHandler
    Dim wsDaily As Worksheet
    Dim outPath As String

    Set wsDaily = ThisWorkbook.Worksheets("15. Daily Routine")
    outPath = ThisWorkbook.Path & "\Daily_Routine_" & Format(wsDaily.Range("C4").Value, "yyyy-mm-dd") & ".pdf"

    wsDaily.ExportAsFixedFormat Type:=xlTypePDF, Filename:=outPath, Quality:=xlQualityStandard, _
                                IncludeDocProperties:=True, IgnorePrintAreas:=False, OpenAfterPublish:=False
    MsgBox "Exported Daily Routine PDF to:" & vbCrLf & outPath, vbInformation, "PDF Export"
    Exit Sub

ErrHandler:
    MsgBox "Error exporting PDF: " & Err.Description, vbCritical, "System Error"
End Sub

Public Sub CreateBackup()
    On Error GoTo ErrHandler
    Dim backupFolder As String, backupPath As String
    backupFolder = ThisWorkbook.Path & "\backups"
    If Dir(backupFolder, vbDirectory) = "" Then MkDir backupFolder

    backupPath = backupFolder & "\Academic_System_Backup_" & Format(Now, "yyyymmdd_hhnnss") & ".xlsx"
    ThisWorkbook.SaveCopyAs backupPath
    MsgBox "Backup created successfully:" & vbCrLf & backupPath, vbInformation, "Create Backup"
    Exit Sub

ErrHandler:
    MsgBox "Error creating backup: " & Err.Description, vbCritical, "System Error"
End Sub
