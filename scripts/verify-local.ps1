param([string]$BackendUrl = 'http://127.0.0.1:8080', [switch]$Integration, [switch]$Security, [switch]$Evaluation)
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
function Invoke-Checked($command, $arguments) {
    & $command @arguments
    if ($LASTEXITCODE -ne 0) { throw "Check failed: $command $arguments" }
}
Push-Location (Join-Path $repo 'code/frontend')
$previousBackend = $env:BACKEND_URL
try {
    Invoke-Checked 'npm.cmd' @('test', '--prefix', '../collab-server')
    Invoke-Checked 'npm.cmd' @('run', 'typecheck')
    Invoke-Checked 'npm.cmd' @('test')
    Invoke-Checked 'npm.cmd' @('run', 'build')
    $env:BACKEND_URL = $BackendUrl
    if ($Integration) {
        Invoke-Checked 'npm.cmd' @('run', 'test:e2e')
        # Requires the freshly packaged backend JAR; owns isolated services and a local LLM mock.
        Invoke-Checked 'npm.cmd' @('run', 'test:editor')
    }
    if ($Security) {
        if (!$env:SECURITY_TEST_JWT_SECRET) { throw 'Security checks require an isolated backend and its SECURITY_TEST_JWT_SECRET. See docs/05-evaluation/results.md.' }
        Invoke-Checked 'node.exe' @('tests/security.e2e.mjs')
    }
    if ($Evaluation) { Invoke-Checked 'node.exe' @('tests/collab.evaluation.mjs') }
} finally {
    $env:BACKEND_URL = $previousBackend
    Pop-Location
}
