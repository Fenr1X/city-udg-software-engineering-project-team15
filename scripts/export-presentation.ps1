param(
    [string]$InputFile = 'docs/06-deliverables/presentation-2026-12-01.pptx',
    [string]$OutputFile = 'docs/06-deliverables/presentation-2026-12-01.pdf'
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$inputPath = [IO.Path]::GetFullPath((Join-Path $projectRoot $InputFile))
$outputPath = [IO.Path]::GetFullPath((Join-Path $projectRoot $OutputFile))
$application = $null
$presentation = $null
try {
    $application = New-Object -ComObject PowerPoint.Application
    $presentation = $application.Presentations.Open($inputPath, -1, 0, 0)
    # Unhide only the read-only in-memory copy so PDF always includes backups.
    # The PPTX on disk retains its hidden-slide flags. ppSaveAsPDF = 32.
    foreach ($slide in $presentation.Slides) {
        $slide.SlideShowTransition.Hidden = 0
    }
    $presentation.SaveAs($outputPath, 32)
    $presentation.Saved = -1
    Write-Output "Exported: $outputPath"
} finally {
    if ($null -ne $presentation) {
        $presentation.Close()
        [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($presentation)
    }
    if ($null -ne $application) {
        $application.Quit()
        [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($application)
    }
}
