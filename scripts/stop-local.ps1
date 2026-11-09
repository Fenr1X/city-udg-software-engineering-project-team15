$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$stateFile = Join-Path $repo '.local-run/processes.json'
if (!(Test-Path $stateFile)) { Write-Host 'No recorded local services.'; return }
[array]$services = Get-Content -Raw -Encoding UTF8 $stateFile | ConvertFrom-Json
[array]::Reverse($services)
foreach ($service in $services) {
    $process = Get-Process -Id $service.Id -ErrorAction SilentlyContinue
    if (!$process) { continue }
    if ($process.StartTime.ToUniversalTime().Ticks -ne [long]$service.StartTicks -or $process.Path -ne $service.Executable) {
        Write-Warning "PID $($service.Id) no longer matches $($service.Name); leaving it running."
        continue
    }
    Stop-Process -Id $process.Id
    $process.WaitForExit(10000) | Out-Null
    Write-Host "Stopped $($service.Name)."
}
Remove-Item -LiteralPath $stateFile
Write-Host 'Persistent databases and logs have been kept in .local-run.'
