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
    # ppSaveAsPDF = 32; SaveAs avoids optional-argument COM binding differences.
    $presentation.SaveAs($outputPath, 32)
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
