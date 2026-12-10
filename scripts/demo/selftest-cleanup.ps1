# Self-test for scripts/demo/assert-cleanup.ps1 (PROC-12 acceptance K1-K9, D1131).
# Points TEMP/TMP at a private dir (the helper's "temp dir" for this run), builds each scenario's fixture there,
# and runs -Helper in pwsh and powershell.exe child processes. Both hosts must give the expected exit code, result
# line and leftover files within $MaxCaseSeconds. One line per scenario and host, then a summary line.
# Exit 0 when every line passes, else 1. A missing -Helper makes every scenario FAIL (never skipped).
# Locks and listeners are held by this process, so K3/K4 expect this process's PID in the helper's report.
param([string]$Helper = (Join-Path $PSScriptRoot 'assert-cleanup.ps1'))

$MaxCaseSeconds = 15
$ExitAllPassed = 0
$ExitSomeFailed = 1
$ChildHosts = @('pwsh', 'powershell.exe')
$FastArgs = @('-Retries', '1', '-WaitSeconds', '1')
$Refused = 'cleanup FAILED: refused'
$BadArgs = 'cleanup FAILED: bad arguments'

# Demo: none | temp (erp-demo-* in temp) | absent (erp-demo-* never created) | keepname (keep-me-* in temp)
#       | outside (erp-demo-* outside temp) | wildcard (erp-demo-[x]* in temp, next to erp-demo-x*)
# Port: free | held (listened on by this process) | missing | out-of-range
# After: gone (account dir no longer exists) | exists (dir still there) | intact (dir and every file still there)
$Scenarios = @(
  @{ Id = 'K1'; Demo = 'temp'; Lock = $false; Port = 'free'; Exit = 0; After = 'gone'; Expect = @('cleanup ok') }
  @{ Id = 'K2'; Demo = 'temp'; Lock = $true; Port = 'free'; Exit = 3; After = 'exists'
     Expect = @('cleanup try 1 failed:', 'cleanup FAILED: account kept {demo}') }
  @{ Id = 'K3'; Demo = 'none'; Lock = $false; Port = 'held'; Exit = 4; After = 'gone'
     Expect = @('cleanup FAILED: port {port} listening pids={pid}') }
  @{ Id = 'K4'; Demo = 'temp'; Lock = $true; Port = 'held'; Exit = 5; After = 'exists'
     Expect = @('cleanup FAILED: account kept {demo}; port {port} listening pids={pid}') }
  @{ Id = 'K5'; Demo = 'keepname'; Lock = $false; Port = 'free'; Exit = 2; After = 'intact'; Expect = @("$Refused {demo}") }
  @{ Id = 'K6'; Demo = 'outside'; Lock = $false; Port = 'free'; Exit = 2; After = 'intact'; Expect = @("$Refused {demo}") }
  @{ Id = 'K7'; Demo = 'absent'; Lock = $false; Port = 'free'; Exit = 0; After = 'gone'; Expect = @('cleanup ok') }
  @{ Id = 'K8'; Demo = 'wildcard'; Lock = $false; Port = 'free'; Exit = 0; After = 'gone'; Expect = @('cleanup ok') }
  @{ Id = 'K9a'; Demo = 'none'; Lock = $false; Port = 'missing'; Exit = 2; After = 'gone'; Expect = @($BadArgs) }
  @{ Id = 'K9b'; Demo = 'none'; Lock = $false; Port = 'out-of-range'; Exit = 2; After = 'gone'; Expect = @($BadArgs) }
)

function Get-FreePort {
  $probe = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
  $probe.Start()
  try { $probe.LocalEndpoint.Port } finally { $probe.Stop() }
}

# Creates $Dir with two files (plain .NET calls, so '[' and ']' in the name are taken literally); returns the files.
function New-AccountDir([string]$Dir) {
  [void][IO.Directory]::CreateDirectory($Dir)
  $files = @((Join-Path $Dir 'demo.sqlite'), (Join-Path $Dir 'receipt.txt'))
  foreach ($file in $files) { [IO.File]::WriteAllText($file, 'fixture') }
  $files
}

function Get-DemoPath([string]$Kind, [string]$Work, [string]$Tag) {
  switch ($Kind) {
    'none' { return $null }
    'keepname' { return Join-Path $Work "tmp\keep-me-$Tag" }
    'outside' { return Join-Path $Work "outside\erp-demo-$Tag" }
    'wildcard' { return Join-Path $Work "tmp\erp-demo-[x]$Tag" }
    default { return Join-Path $Work "tmp\erp-demo-$Tag" }
  }
}

# Builds one scenario's fixture: account dir (+ wildcard sibling), optional file lock and port listener.
function New-CaseFixture([hashtable]$Scenario, [string]$Work) {
  $tag = [guid]::NewGuid().ToString('N')
  $fixture = @{ Demo = Get-DemoPath $Scenario.Demo $Work $tag; Files = @(); Sibling = $null; Lock = $null; Listener = $null }
  if ($fixture.Demo -and $Scenario.Demo -ne 'absent') { $fixture.Files = @(New-AccountDir $fixture.Demo) }
  if ($Scenario.Demo -eq 'wildcard') {
    $fixture.Sibling = Join-Path $Work "tmp\erp-demo-x$tag"
    $fixture.Files += @(New-AccountDir $fixture.Sibling)
  }
  if ($Scenario.Lock) {
    $fixture.Lock = [IO.File]::Open($fixture.Files[0], 'Open', 'ReadWrite', 'None')
  }
  $fixture.Port = Get-FreePort
  if ($Scenario.Port -eq 'held') {
    $fixture.Listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $fixture.Port)
    $fixture.Listener.Start()
  }
  $fixture
}

function Close-CaseFixture([hashtable]$Fixture) {
  if ($Fixture.Lock) { $Fixture.Lock.Dispose() }
  if ($Fixture.Listener) { $Fixture.Listener.Stop() }
  foreach ($dir in @($Fixture.Demo, $Fixture.Sibling)) {
    if ($dir -and (Test-Path -LiteralPath $dir)) { Remove-Item -LiteralPath $dir -Recurse -Force }
  }
}

function Get-HelperArgs([hashtable]$Scenario, [hashtable]$Fixture) {
  $helperArgs = @()
  switch ($Scenario.Port) {
    'missing' { }
    'out-of-range' { $helperArgs += @('-Port', '70000') }
    default { $helperArgs += @('-Port', "$($Fixture.Port)") }
  }
  if ($Fixture.Demo) { $helperArgs += @('-Demo', $Fixture.Demo) }
  $helperArgs + $FastArgs
}

function Invoke-Helper([string]$ChildHost, [string[]]$HelperArgs) {
  $watch = [Diagnostics.Stopwatch]::StartNew()
  $output = try { & $ChildHost -NoProfile -ExecutionPolicy Bypass -File $Helper @HelperArgs 2>&1 | Out-String } catch { "$_" }
  $code = $LASTEXITCODE
  $watch.Stop()
  @{ Code = $code; Output = $output; Seconds = $watch.Elapsed.TotalSeconds }
}

# Returns the reasons the leftover files do not match $Scenario.After (empty when they match).
function Get-LeftoverFailures([hashtable]$Scenario, [hashtable]$Fixture) {
  $reasons = @()
  $demoExists = $Fixture.Demo -and (Test-Path -LiteralPath $Fixture.Demo)
  if ($Scenario.After -eq 'gone' -and $demoExists) { $reasons += "account dir still exists: $($Fixture.Demo)" }
  if ($Scenario.After -ne 'gone' -and -not $demoExists) { $reasons += "account dir was deleted: $($Fixture.Demo)" }
  $mustStay = @()
  if ($Scenario.After -eq 'intact') { $mustStay += $Fixture.Files }
  if ($Fixture.Sibling) { $mustStay += @($Fixture.Files | Where-Object { $_.StartsWith($Fixture.Sibling) }) }
  foreach ($file in $mustStay) {
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { $reasons += "file was deleted: $file" }
  }
  $reasons
}

# Returns the failure reasons of one run (empty when it passes).
function Get-CaseFailures([hashtable]$Scenario, [hashtable]$Fixture, [hashtable]$Run) {
  $reasons = @()
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { $reasons += "helper not found: $Helper" }
  if ($Run.Code -ne $Scenario.Exit) { $reasons += "expected exit $($Scenario.Exit)" }
  if ($Run.Seconds -gt $MaxCaseSeconds) { $reasons += "slower than $MaxCaseSeconds s" }
  $lastLine = @($Run.Output.Trim() -split "`r?`n")[-1]
  if ($lastLine -notmatch '^cleanup (ok|FAILED: )') { $reasons += "last line is not a result line: '$lastLine'" }
  foreach ($text in $Scenario.Expect) {
    $needle = $text.Replace('{demo}', "$($Fixture.Demo)").Replace('{port}', "$($Fixture.Port)").Replace('{pid}', "$PID")
    if (-not $Run.Output.Contains($needle)) { $reasons += "output lacks '$needle'" }
  }
  $reasons + @(Get-LeftoverFailures $Scenario $Fixture)
}

function Invoke-Case([hashtable]$Scenario, [string]$Work) {
  foreach ($childHost in $ChildHosts) {
    $fixture = New-CaseFixture $Scenario $Work
    try {
      $run = Invoke-Helper $childHost (Get-HelperArgs $Scenario $fixture)
      $reasons = @(Get-CaseFailures $Scenario $fixture $run)
    } finally { Close-CaseFixture $fixture }
    $verdict = 'PASS'; if ($reasons.Count) { $verdict = 'FAIL' }
    $line = '{0} {1} {2} exit={3} {4:0.00}s' -f $verdict, $Scenario.Id, $childHost, $run.Code, $run.Seconds
    if ($reasons.Count) { $line += ' (' + ($reasons -join '; ') + ')' }
    Write-Output $line
    if ($reasons.Count) { Write-Output ('  last output line: ' + @($run.Output.Trim() -split "`r?`n")[-1]) }
  }
}

$work = Join-Path ([IO.Path]::GetTempPath()) ('selftest-cleanup-' + [guid]::NewGuid().ToString('N'))
$savedTemp = $env:TEMP; $savedTmp = $env:TMP
try {
  foreach ($sub in 'tmp', 'outside') { New-Item -ItemType Directory -Path (Join-Path $work $sub) | Out-Null }
  $env:TEMP = Join-Path $work 'tmp'; $env:TMP = $env:TEMP
  $lines = @(foreach ($scenario in $Scenarios) { Invoke-Case $scenario $work })
} finally {
  $env:TEMP = $savedTemp; $env:TMP = $savedTmp
  if (Test-Path -LiteralPath $work) { Remove-Item -LiteralPath $work -Recurse -Force }
}
$lines
$results = @($lines | Where-Object { $_ -match '^(PASS|FAIL) ' })
$passed = @($results | Where-Object { $_ -like 'PASS *' }).Count
Write-Output ("selftest-cleanup: {0}/{1} passed, helper={2}" -f $passed, $results.Count, $Helper)
if ($results.Count -eq $Scenarios.Count * $ChildHosts.Count -and $passed -eq $results.Count) { exit $ExitAllPassed }
exit $ExitSomeFailed
