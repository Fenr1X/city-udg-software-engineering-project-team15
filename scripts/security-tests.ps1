# security-tests.ps1
# Owner: member B | Week 9: automated run of the 12 authorization test cases
# Case definitions: docs/05-evaluation/security-test-cases.md
#
# Prerequisites:
#   1) Backend running (default http://localhost:8080), Flyway V2__demo_seed.sql applied
#   2) Seed accounts share password Demo@123456
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts/security-tests.ps1
#   powershell -ExecutionPolicy Bypass -File scripts/security-tests.ps1 -BaseUrl http://localhost:8080 -InternalKey dev-internal-key-change-me
#
# Notes:
#   - Case 3 needs an expired token; pass it with -ExpiredToken, otherwise SKIP
#   - Cases 6/7/8 depend on the document write API (US-201, member D); pass -DocWriteApi, otherwise SKIP

param(
  [string]$BaseUrl = "http://localhost:8080",
  [string]$InternalKey = "dev-internal-key-change-me",
  [string]$DocId = "doc-demo-001",
  [string]$Password = "Demo@123456",
  [string]$ExpiredToken = "",
  [string]$DocWriteApi = ""
)

$ErrorActionPreference = "Stop"
$script:results = @()

function Invoke-Api {
  param(
    [string]$Method = "GET",
    [string]$Path,
    [string]$Token,
    [hashtable]$Headers,
    $Body
  )

  $headerMap = @{}
  if ($Token) { $headerMap["Authorization"] = "Bearer $Token" }
  if ($Headers) { foreach ($k in $Headers.Keys) { $headerMap[$k] = $Headers[$k] } }

  $params = @{
    Uri             = "$BaseUrl$Path"
    Method          = $Method
    Headers         = $headerMap
    UseBasicParsing = $true
    TimeoutSec      = 15
  }
  if ($Body -ne $null) {
    $params["ContentType"] = "application/json"
    $params["Body"] = ($Body | ConvertTo-Json -Compress)
  }

  try {
    $resp = Invoke-WebRequest @params
    $parsed = $null
    if ($resp.Content) { try { $parsed = $resp.Content | ConvertFrom-Json } catch { $parsed = $null } }
    return [pscustomobject]@{ Status = [int]$resp.StatusCode; Body = $parsed }
  } catch {
    $webResp = $_.Exception.Response
    if ($webResp -eq $null) { throw }
    $reader = New-Object System.IO.StreamReader($webResp.GetResponseStream())
    $content = $reader.ReadToEnd()
    $parsed = $null
    if ($content) { try { $parsed = $content | ConvertFrom-Json } catch { $parsed = $null } }
    return [pscustomobject]@{ Status = [int]$webResp.StatusCode; Body = $parsed }
  }
}

function Login {
  param([string]$Username)
  $r = Invoke-Api -Method POST -Path "/api/auth/login" -Body @{ username = $Username; password = $Password }
  if ($r.Status -ne 200 -or $r.Body.data -eq $null) {
    throw "login failed for $Username (HTTP $($r.Status))"
  }
  return $r.Body.data.token
}

function Add-Result {
  param([string]$No, [string]$Name, [string]$Expect, [string]$Actual, [string]$Verdict, [string]$Note = "")
  $script:results += [pscustomobject]@{
    No = $No; Name = $Name; Expect = $Expect; Actual = $Actual; Verdict = $Verdict; Note = $Note
  }
  $color = switch ($Verdict) { "PASS" { "Green" } "FAIL" { "Red" } default { "Yellow" } }
  Write-Host ("[{0}] #{1} {2} | expect:{3} actual:{4} {5}" -f $Verdict, $No, $Name, $Expect, $Actual, $Note) -ForegroundColor $color
}

Write-Host "=== Security authorization tests (12 cases) ===" -ForegroundColor Cyan
Write-Host "backend: $BaseUrl  doc: $DocId"
Write-Host ""

# Case 1: access protected API without token
$r = Invoke-Api -Path "/api/users/me"
Add-Result "1" "anonymous access to /api/users/me" "401" "$($r.Status)" $(if ($r.Status -eq 401) { "PASS" } else { "FAIL" })

# Case 2: forged token
$r = Invoke-Api -Path "/api/users/me" -Token "forged.jwt.token"
Add-Result "2" "forged token" "401" "$($r.Status)" $(if ($r.Status -eq 401) { "PASS" } else { "FAIL" })

# Case 3: expired token
if ([string]::IsNullOrWhiteSpace($ExpiredToken)) {
  Add-Result "3" "expired token" "401" "no -ExpiredToken given" "SKIP" "(token valid 7 days; craft manually)"
} else {
  $r = Invoke-Api -Path "/api/users/me" -Token $ExpiredToken
  Add-Result "3" "expired token" "401" "$($r.Status)" $(if ($r.Status -eq 401) { "PASS" } else { "FAIL" })
}

# Case 4: token revoked by logout
try {
  $aliceToken = Login "alice"
  Invoke-Api -Method POST -Path "/api/auth/logout" -Token $aliceToken | Out-Null
  $r = Invoke-Api -Path "/api/users/me" -Token $aliceToken
  Add-Result "4" "token after logout" "401" "$($r.Status)" $(if ($r.Status -eq 401) { "PASS" } else { "FAIL" })
} catch {
  Add-Result "4" "token after logout" "401" "exception" "FAIL" $_.Exception.Message
}

# Case 5: logout is idempotent
try {
  $token = Login "alice"
  $first = Invoke-Api -Method POST -Path "/api/auth/logout" -Token $token
  $second = Invoke-Api -Method POST -Path "/api/auth/logout" -Token $token
  Add-Result "5" "logout twice" "200/200" "$($first.Status)/$($second.Status)" $(if ($first.Status -eq 200 -and $second.Status -eq 200) { "PASS" } else { "FAIL" })
} catch {
  Add-Result "5" "logout twice" "200/200" "exception" "FAIL" $_.Exception.Message
}

# Cases 6/7/8: document write permission (depends on US-201 by member D)
if ([string]::IsNullOrWhiteSpace($DocWriteApi)) {
  Add-Result "6" "non-member(dave) write doc" "403" "no -DocWriteApi given" "SKIP" "(depends on US-201)"
  Add-Result "7" "viewer(carol) write doc" "403" "no -DocWriteApi given" "SKIP" "(depends on US-201)"
  Add-Result "8" "editor(bob) write doc" "200" "no -DocWriteApi given" "SKIP" "(depends on US-201)"
} else {
  $cases = @(
    @{ No = "6"; User = "dave"; Expect = 403 },
    @{ No = "7"; User = "carol"; Expect = 403 },
    @{ No = "8"; User = "bob"; Expect = 200 }
  )
  foreach ($case in $cases) {
    try {
      $t = Login $case.User
      $resp = Invoke-Api -Method POST -Path $DocWriteApi -Token $t -Body @{ docId = $DocId; content = "security-test" }
      Add-Result $case.No "$($case.User) write doc" "$($case.Expect)" "$($resp.Status)" $(if ($resp.Status -eq $case.Expect) { "PASS" } else { "FAIL" })
    } catch {
      Add-Result $case.No "$($case.User) write doc" "$($case.Expect)" "exception" "FAIL" $_.Exception.Message
    }
  }
}

# Case 9: non-member is rejected by the collaboration authorize callback
try {
  $daveToken = Login "dave"
  $r = Invoke-Api -Path "/api/collab/authorize?docId=$DocId" -Token $daveToken -Headers @{ "X-Collab-Internal-Key" = $InternalKey }
  $allowed = $r.Body.allowed
  Add-Result "9" "non-member(dave) authorize" "allowed=false" "allowed=$allowed" $(if ($r.Status -eq 200 -and $allowed -eq $false) { "PASS" } else { "FAIL" })
} catch {
  Add-Result "9" "non-member(dave) authorize" "allowed=false" "exception" "FAIL" $_.Exception.Message
}

# Case 10: viewer joins read-only
try {
  $carolToken = Login "carol"
  $r = Invoke-Api -Path "/api/collab/authorize?docId=$DocId" -Token $carolToken -Headers @{ "X-Collab-Internal-Key" = $InternalKey }
  $ok = ($r.Status -eq 200) -and ($r.Body.allowed -eq $true) -and ($r.Body.readOnly -eq $true) -and ($r.Body.role -eq "viewer")
  Add-Result "10" "viewer(carol) authorize" "allowed=true,readOnly=true" "allowed=$($r.Body.allowed),readOnly=$($r.Body.readOnly),role=$($r.Body.role)" $(if ($ok) { "PASS" } else { "FAIL" })
} catch {
  Add-Result "10" "viewer(carol) authorize" "allowed=true,readOnly=true" "exception" "FAIL" $_.Exception.Message
}

# Case 11: forged role header must be ignored
try {
  $bobToken = Login "bob"
  $r = Invoke-Api -Path "/api/collab/authorize?docId=$DocId" -Token $bobToken -Headers @{ "X-Collab-Internal-Key" = $InternalKey; "X-Role" = "owner" }
  $ok = ($r.Status -eq 200) -and ($r.Body.role -eq "editor")
  Add-Result "11" "forged X-Role header" "role=editor" "role=$($r.Body.role)" $(if ($ok) { "PASS" } else { "FAIL" })
} catch {
  Add-Result "11" "forged X-Role header" "role=editor" "exception" "FAIL" $_.Exception.Message
}

# Case 12: missing or wrong internal key
try {
  $alice = Login "alice"
  $noKey = Invoke-Api -Path "/api/collab/authorize?docId=$DocId" -Token $alice
  $badKey = Invoke-Api -Path "/api/collab/authorize?docId=$DocId" -Token $alice -Headers @{ "X-Collab-Internal-Key" = "wrong-key" }
  $ok = ($noKey.Status -eq 403) -and ($badKey.Status -eq 403)
  Add-Result "12" "internal key missing/wrong" "403/403" "$($noKey.Status)/$($badKey.Status)" $(if ($ok) { "PASS" } else { "FAIL" })
} catch {
  Add-Result "12" "internal key missing/wrong" "403/403" "exception" "FAIL" $_.Exception.Message
}

$pass = ($script:results | Where-Object { $_.Verdict -eq "PASS" }).Count
$fail = ($script:results | Where-Object { $_.Verdict -eq "FAIL" }).Count
$skip = ($script:results | Where-Object { $_.Verdict -eq "SKIP" }).Count

Write-Host ""
Write-Host "=== summary: PASS $pass / FAIL $fail / SKIP $skip ===" -ForegroundColor Cyan
$script:results | Format-Table -AutoSize No, Name, Expect, Actual, Verdict, Note

if ($fail -gt 0) { exit 1 } else { exit 0 }
