param([switch]$SkipBuild, [switch]$Install, [switch]$UseCodexApi, [switch]$NoCodexApi)
$ErrorActionPreference = 'Stop'
if ($UseCodexApi -and $NoCodexApi) { throw 'Choose either -UseCodexApi or -NoCodexApi.' }
$repo = Split-Path $PSScriptRoot -Parent
$run = Join-Path $repo '.local-run'
$settingsFile = Join-Path $run 'startup-settings.json'
$rememberedCodexApi = $false
if (!$NoCodexApi -and !$UseCodexApi -and !$env:DEVCOLLAB_CODEX_LLM_CONFIG -and (Test-Path $settingsFile)) {
    try {
        $settings = Get-Content -Raw -Encoding UTF8 -LiteralPath $settingsFile | ConvertFrom-Json
        $rememberedCodexApi = ($settings.useCodexApi -is [bool]) -and $settings.useCodexApi
    } catch { throw 'Cannot read .local-run/startup-settings.json. Fix the local preference or use -NoCodexApi.' }
}
# The Python launcher calls back with this bridge: consume it instead of relaunching.
if (($UseCodexApi -or $rememberedCodexApi) -and !$env:DEVCOLLAB_CODEX_LLM_CONFIG) {
    $python = (Get-Command python.exe -ErrorAction Stop).Source
    $launcherArgs = @((Join-Path $PSScriptRoot 'start-with-codex-api.py'))
    if ($SkipBuild) { $launcherArgs += '--skip-build' }
    if ($Install) { $launcherArgs += '--install' }
    & $python @launcherArgs
    if ($LASTEXITCODE -ne 0) { throw 'Local startup with Codex API failed.' }
    return
}
# Consume the one-time bridge before any build tools or other services start.
$backendEnvironment = @{}
if ($env:DEVCOLLAB_CODEX_LLM_CONFIG) {
    try {
        $llmConfig = $env:DEVCOLLAB_CODEX_LLM_CONFIG | ConvertFrom-Json
        foreach ($property in $llmConfig.PSObject.Properties) {
            if ($property.Name -notin @('LLM_BASE_URL', 'LLM_API_KEY', 'LLM_MODEL', 'LLM_WIRE_API', 'LLM_REASONING_EFFORT', 'LLM_HTTP_HEADERS_JSON', 'LLM_TIMEOUT_SECONDS', 'LLM_PROXY_URL')) {
                throw 'Unsupported local LLM setting.'
            }
            $backendEnvironment[$property.Name] = [string]$property.Value
        }
    } finally { Remove-Item Env:DEVCOLLAB_CODEX_LLM_CONFIG -ErrorAction SilentlyContinue }
}
$stateFile = Join-Path $run 'processes.json'
New-Item -ItemType Directory -Force -Path $run | Out-Null
if (Test-Path $stateFile) {
    $recorded = @(Get-Content -Raw -Encoding UTF8 $stateFile | ConvertFrom-Json)
    foreach ($service in $recorded) {
        $process = Get-Process -Id $service.Id -ErrorAction SilentlyContinue
        if ($process -and $process.StartTime.ToUniversalTime().Ticks -eq [long]$service.StartTicks -and $process.Path -eq $service.Executable) {
            throw 'Run scripts/stop-local.ps1 before starting again.'
        }
    }
    # A reboot or exited process may leave an obsolete record. Keep it for diagnosis.
    Move-Item -LiteralPath $stateFile -Destination (Join-Path $run ("processes-stale-{0}.json" -f (Get-Date -Format 'yyyyMMdd-HHmmss-fff')))
}
foreach ($port in @(8080, 1234, 5173)) {
    if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
        throw "Port $port is occupied. Close that service or use the manual startup instructions."
    }
}

$node = (Get-Command node.exe -ErrorAction Stop).Source
$npm = (Get-Command npm.cmd -ErrorAction Stop).Source
$portableJava = Get-ChildItem (Join-Path $repo '.local-tools/jdk-*/bin/java.exe') -ErrorAction SilentlyContinue | Select-Object -First 1
if ($portableJava) { $java = $portableJava.FullName }
elseif ($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME/bin/java.exe")) { $java = "$env:JAVA_HOME/bin/java.exe" }
else { $java = (Get-Command java.exe -ErrorAction Stop).Source }
$portableMaven = Join-Path $repo '.local-tools/apache-maven-3.9.9/bin/mvn.cmd'

foreach ($module in @('frontend', 'collab-server')) {
    $moduleDir = Join-Path $repo "code/$module"
    if ($Install -or !(Test-Path "$moduleDir/node_modules")) {
        Push-Location $moduleDir
        try {
            & $npm ci --no-audit --no-fund --cache (Join-Path $repo '.local-tools/npm-cache')
            if ($LASTEXITCODE -ne 0) { throw "npm ci failed in $module" }
        } finally { Pop-Location }
    }
}
$jar = Join-Path $repo 'code/backend/target/collab-doc-backend-0.1.0-SNAPSHOT.jar'
if (!$SkipBuild -or !(Test-Path $jar)) {
    if (Test-Path $portableMaven) { $maven = $portableMaven }
    else { $maven = (Get-Command mvn.cmd -ErrorAction Stop).Source }
    $oldJavaHome = $env:JAVA_HOME
    $oldMavenOpts = $env:MAVEN_OPTS
    if (!$env:MAVEN_OPTS) {
        $env:MAVEN_OPTS = '-Xms16m -Xmx192m -Xss256k -XX:MaxMetaspaceSize=128m -XX:+UseSerialGC -XX:ActiveProcessorCount=2 -XX:ReservedCodeCacheSize=32m'
    }
    $env:JAVA_HOME = Split-Path (Split-Path $java -Parent) -Parent
    Push-Location (Join-Path $repo 'code/backend')
    try {
        $mavenArgs = @('-B', '-ntp')
        $localSettings = Join-Path $repo '.local-tools/maven-settings.xml'
        if (Test-Path $localSettings) { $mavenArgs += @('-s', $localSettings) }
        & $maven @mavenArgs package
        if ($LASTEXITCODE -ne 0) { throw 'Backend build failed.' }
    } finally { Pop-Location; $env:JAVA_HOME = $oldJavaHome; $env:MAVEN_OPTS = $oldMavenOpts }
}

$script:services = @()
function Start-ServiceProcess($name, $exe, $arguments, $directory, $environment = @{}) {
    $exe = [System.IO.Path]::GetFullPath($exe)
    New-Item -ItemType Directory -Force -Path $directory | Out-Null
    $previous = @{}
    foreach ($key in $environment.Keys) {
        $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
        [Environment]::SetEnvironmentVariable($key, $environment[$key], 'Process')
    }
    try {
        $process = Start-Process -FilePath $exe -ArgumentList $arguments -WorkingDirectory $directory -WindowStyle Hidden -PassThru -RedirectStandardOutput "$run/$name.log" -RedirectStandardError "$run/$name.error.log"
    } finally {
        foreach ($key in $previous.Keys) { [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process') }
    }
    $script:services += [pscustomobject]@{ Name = $name; Id = $process.Id; StartTicks = $process.StartTime.ToUniversalTime().Ticks; Executable = $exe }
    ConvertTo-Json -InputObject @($script:services) | Set-Content -Encoding UTF8 $stateFile
    return $process
}
function Wait-Service($process, $url, $expectedStatus = 200) {
    $deadline = (Get-Date).AddSeconds(90)
    while ((Get-Date) -lt $deadline) {
        if ($process.HasExited) { throw "Service exited. Check logs under $run" }
        $status = 0
        try { $status = (Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2).StatusCode }
        catch { if ($_.Exception.Response) { $status = [int]$_.Exception.Response.StatusCode } }
        if ($status -eq $expectedStatus) { return }
        Start-Sleep -Milliseconds 500
    }
    throw "Service did not become ready: $url. Check logs under $run"
}
try {
    $localJavaOptions = $env:DEVCOLLAB_JAVA_OPTS
    if (!$localJavaOptions) {
        $localJavaOptions = '-Xms32m -Xmx192m -Xss256k -XX:MaxMetaspaceSize=128m -XX:+UseSerialGC -XX:ActiveProcessorCount=2 -XX:ReservedCodeCacheSize=32m'
    }
    $backend = Start-ServiceProcess 'backend' $java "$localJavaOptions -jar `"$jar`" --spring.profiles.active=standalone --server.port=8080" "$run/backend" $backendEnvironment
    Wait-Service $backend 'http://127.0.0.1:8080/api/users/me' 401
    $collab = Start-ServiceProcess 'collab' $node "`"$repo/code/collab-server/index.cjs`"" "$run/collab" @{ PORT = '1234'; BACKEND_URL = 'http://127.0.0.1:8080'; SQLITE_DB = "$run/collab/hocuspocus.sqlite" }
    Wait-Service $collab 'http://127.0.0.1:1234'
    $frontend = Start-ServiceProcess 'frontend' $node "`"$repo/code/frontend/node_modules/vite/bin/vite.js`" --host 127.0.0.1 --port 5173 --strictPort" "$repo/code/frontend" @{ BACKEND_URL = 'http://127.0.0.1:8080'; VITE_COLLAB_URL = 'ws://127.0.0.1:1234' }
    Wait-Service $frontend 'http://127.0.0.1:5173'
    Write-Host 'DevCollab is ready: http://127.0.0.1:5173'
    Write-Host "Logs and persistent data: $run"
    Write-Host 'Stop with: powershell -ExecutionPolicy Bypass -File scripts/stop-local.ps1'
} catch {
    & "$PSScriptRoot/stop-local.ps1"
    throw
}
