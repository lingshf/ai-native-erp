# Self-test for scripts/demo/assert-cleanup.ps1 (PROC-12 acceptance K1-K12, D1131). Run by hand on Windows; not in CI.
# Each scenario builds its fixture in the real temp dir (the helper only deletes direct children of it) and, for
# "outside temp" cases, in the temp dir's parent. -Helper then runs in pwsh and powershell.exe child processes with
# -Retries 1 -WaitSeconds 1. A run passes when exit code, result line, expected text and the paths that must stay
# (dirs, files, junctions) or be gone all match, within $MaxCaseSeconds. One line per scenario and host, then
# "selftest-cleanup: n/m passed, helper=<path>". Exit 0 when every line passes, else 1; a missing -Helper fails all.
# File locks and listeners are held by this process, so port cases expect this process's PID in the report.
param([string]$Helper = (Join-Path $PSScriptRoot 'assert-cleanup.ps1'))

$MaxCaseSeconds = 15
$ExitAllPassed = 0
$ExitSomeFailed = 1
$ChildHosts = @('pwsh', 'powershell.exe')
$FastArgs = @('-Retries', '1', '-WaitSeconds', '1')
$TempDir = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\')
$OutsideTemp = Split-Path $TempDir -Parent
$ReceiptDir = Join-Path $TempDir ('selftest-cleanup-' + [guid]::NewGuid().ToString('N'))

function New-Name([string]$Prefix) { $Prefix + [guid]::NewGuid().ToString() }
function Get-FreePort {
  $probe = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
  $probe.Start()
  try { $probe.LocalEndpoint.Port } finally { $probe.Stop() }
}

# Per-run fixture: helper arguments, expectations, and what to release and delete afterwards.
function New-Fixture {
  $port = Get-FreePort
  @{ Port = $port; Args = @('-Port', "$port"); Expect = @(); Reject = @(); Keep = @(); Same = @{}; Links = @(); Gone = @()
     Cleanup = [Collections.Generic.List[string]]::new(); Handles = @(); SetupError = '' }
}

# Creates $Dir with two files (plain .NET calls, so '[' and ']' are literal); expects them to stay unless told otherwise.
function New-AccountDir([hashtable]$Fixture, [string]$Dir) {
  [void][IO.Directory]::CreateDirectory($Dir)
  $Fixture.Cleanup.Add($Dir)
  foreach ($name in 'demo.sqlite', 'notes.txt') { [IO.File]::WriteAllText((Join-Path $Dir $name), "fixture $name") }
  $Dir
}
function Add-KeepTree([hashtable]$Fixture, [string]$Dir) {
  $Fixture.Keep += @($Dir, (Join-Path $Dir 'demo.sqlite'), (Join-Path $Dir 'notes.txt'))
}
# Expects $File to stay with exactly its current bytes.
function Add-KeepFile([hashtable]$Fixture, [string]$File) {
  $Fixture.Keep += $File
  $Fixture.Same[$File] = (Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash
}
function New-DemoAccount([hashtable]$Fixture) { New-AccountDir $Fixture (Join-Path $TempDir (New-Name 'erp-demo-')) }
function New-OutsideDir([hashtable]$Fixture) { New-AccountDir $Fixture (Join-Path $OutsideTemp (New-Name 'selftest-cleanup-')) }
function New-Junction([hashtable]$Fixture, [string]$Link, [string]$Target) {
  [void](New-Item -ItemType Junction -Path $Link -Value $Target)
  $Fixture.Cleanup.Add($Link)
  $Fixture.Links += $Link
}

# Writes a receipt for $Demo in the run-lib.ps1 Write-AccountReceipt format. $Kind breaks the receipt itself
# (missing, empty, leaf, count, inside = written in $Demo, ghost = lists a file the account does not have).
function New-Receipt([hashtable]$Fixture, [string]$Demo, [string]$Kind = 'valid') {
  $receipt = Join-Path $ReceiptDir (New-Name 'receipt-')
  if ($Kind -eq 'missing') { return $receipt }
  $leaf = Split-Path $Demo -Leaf
  if ($Kind -eq 'leaf') { $leaf = New-Name 'erp-demo-' }
  $lines = @("account=$leaf recordedAt=$([DateTime]::UtcNow.ToString('o'))")
  if (Test-Path -LiteralPath $Demo) {
    foreach ($file in @(Get-ChildItem -LiteralPath $Demo -Recurse -File -Force)) {
      $hash = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
      $lines += "$($file.FullName.Substring($Demo.Length).TrimStart('\'))`t$($file.Length)`t$hash"
    }
  }
  if ($Kind -eq 'ghost') { $lines += "ghost.txt`t5`t$('0' * 64)" }
  if ($Kind -eq 'inside') { $receipt = Join-Path $Demo 'receipt.txt' }
  $count = $lines.Count - 1
  if ($Kind -eq 'count') { $count++ }
  $text = ($lines + "files=$count") -join "`n"
  if ($Kind -eq 'empty') { $text = '' } else { $text += "`n" }
  [IO.File]::WriteAllText($receipt, $text)
  $receipt
}

# Changes the account after a valid receipt was written: extra = adds an unlisted file (expected to stay); hash = same
# size, other bytes.
function Edit-AccountAfterReceipt([hashtable]$Fixture, [string]$Demo, [string]$Kind) {
  if ($Kind -eq 'extra') {
    $extra = Join-Path $Demo 'extra.txt'
    [IO.File]::WriteAllText($extra, 'unlisted')
    Add-KeepFile $Fixture $extra
  }
  if ($Kind -eq 'hash') { [IO.File]::WriteAllText((Join-Path $Demo 'demo.sqlite'), 'FIXTURE demo.sqlite') }
}
function Set-Demo([hashtable]$Fixture, [string]$Demo, [string]$Receipt) { $Fixture.Args += @('-Demo', $Demo, '-ReceiptFile', $Receipt) }
function Use-ValidDemo([hashtable]$Fixture, [string]$Demo) { Set-Demo $Fixture $Demo (New-Receipt $Fixture $Demo) }

# Read access shared for reading: hashing still works, deletion is denied (a FileShare.None lock would fail the receipt check first).
function Lock-FirstFile([hashtable]$Fixture, [string]$Dir) {
  $Fixture.Handles += [IO.File]::Open((Join-Path $Dir 'demo.sqlite'), 'Open', 'Read', 'Read')
  $Fixture.Reject += 'receipt'
}
function Start-Listener([hashtable]$Fixture, [string]$Address) {
  try {
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Parse($Address), $Fixture.Port)
    $listener.Start()
    $Fixture.Handles += $listener
  } catch { $Fixture.SetupError = "cannot listen on [$Address]: $($_.Exception.Message)" }
}
function Get-ListeningText([hashtable]$Fixture) { "port $($Fixture.Port) listening pids=$PID" }

# Scenario table: Build receives the fixture and the scenario's Arg; see the PROC-12 task file for K1-K12.
$Scenarios = @(
  @{ Id = 'K1'; Exit = 0; Build = { param($f) $d = New-DemoAccount $f; $r = New-Receipt $f $d; Set-Demo $f $d $r
       Add-KeepFile $f $r; $f.Gone += $d; $f.Expect += 'cleanup ok' } }
  @{ Id = 'K2'; Exit = 3; Build = { param($f) $d = New-DemoAccount $f; Use-ValidDemo $f $d; Lock-FirstFile $f $d
       $f.Keep += $d; $f.Expect += @('cleanup try 1 failed:', "cleanup FAILED: account kept $d") } }
  foreach ($a in @('a', '127.0.0.1'), @('b', '0.0.0.0'), @('c', '::1'), @('d', '::')) {
    @{ Id = "K3$($a[0])"; Exit = 4; Arg = $a[1]; Build = { param($f, $address) Start-Listener $f $address
         $f.Expect += "cleanup FAILED: $(Get-ListeningText $f)" } }
  }
  @{ Id = 'K4'; Exit = 5; Build = { param($f) $d = New-DemoAccount $f; Use-ValidDemo $f $d; Lock-FirstFile $f $d
       Start-Listener $f '127.0.0.1'; $f.Keep += $d; $f.Expect += "cleanup FAILED: account kept $d; $(Get-ListeningText $f)" } }
  @{ Id = 'K5a'; Exit = 6; Build = { param($f) $f.Args += '-SimulateProbeFailure'; $f.Expect += 'cleanup FAILED: port probe error' } }
  @{ Id = 'K5b'; Exit = 6; Build = { param($f) $d = New-DemoAccount $f; Use-ValidDemo $f $d; $f.Args += '-SimulateProbeFailure'
       $f.Gone += $d; $f.Expect += 'cleanup FAILED: port probe error' } }
  foreach ($a in @('a', 'missing'), @('b', 'empty'), @('c', 'leaf'), @('d', 'count'), @('e', 'inside'), @('f', 'extra'),
                 @('g', 'ghost'), @('h', 'hash')) {
    @{ Id = "K6$($a[0])"; Exit = 7; Arg = $a[1]; Build = { param($f, $kind) $d = New-DemoAccount $f
         Set-Demo $f $d (New-Receipt $f $d $kind); Edit-AccountAfterReceipt $f $d $kind
         Add-KeepTree $f $d; $f.Expect += 'cleanup FAILED: receipt not confirmed' } }
  }
  foreach ($a in @('a', 'keep-me-'), @('b', 'erp-demo-x'), @('c', 'erp-demo-[x]')) {
    @{ Id = "K7$($a[0])"; Exit = 2; Arg = $a[1]; Build = { param($f, $prefix)
         $name = if ($prefix -eq 'erp-demo-x') { $prefix } else { New-Name $prefix }
         $d = New-AccountDir $f (Join-Path $TempDir $name); Use-ValidDemo $f $d; Add-KeepTree $f $d
         if ($prefix -eq 'erp-demo-[x]') { Add-KeepTree $f (New-AccountDir $f (Join-Path $TempDir $name.Replace('[x]', 'x'))) }
         $f.Expect += "cleanup FAILED: refused $d" } }
  }
  @{ Id = 'K8a'; Exit = 2; Build = { param($f) $d = New-AccountDir $f (Join-Path $ReceiptDir (New-Name 'erp-demo-'))
       Use-ValidDemo $f $d; Add-KeepTree $f $d; $f.Expect += "cleanup FAILED: refused $d" } }
  @{ Id = 'K8b'; Exit = 2; Build = { param($f) $o = New-OutsideDir $f; $d = New-AccountDir $f (Join-Path $o (New-Name 'erp-demo-'))
       Use-ValidDemo $f $d; Add-KeepTree $f $d; $f.Expect += "cleanup FAILED: refused $d" } }
  @{ Id = 'K8c'; Exit = 2; Build = { param($f) $o = New-OutsideDir $f
       $d = Join-Path $TempDir ((New-Name 'erp-demo-') + '\..\..\' + (Split-Path $o -Leaf))
       Set-Demo $f $d (New-Receipt $f $o); Add-KeepTree $f $o; $f.Expect += "cleanup FAILED: refused $o" } }
  # An ordinary file with a demo name and a receipt listing it (relative path '') must not count as an account.
  @{ Id = 'K8d'; Exit = 2; Build = { param($f) $d = Join-Path $TempDir (New-Name 'erp-demo-')
       [IO.File]::WriteAllText($d, 'not an account'); $f.Cleanup.Add($d); Use-ValidDemo $f $d; Add-KeepFile $f $d
       $f.Expect += "cleanup FAILED: refused $d (not a directory)" } }
  @{ Id = 'K9'; Exit = 2; Build = { param($f) $o = New-OutsideDir $f; $d = Join-Path $TempDir (New-Name 'erp-demo-')
       New-Junction $f $d $o; Use-ValidDemo $f $d; Add-KeepTree $f $o; $f.Expect += "cleanup FAILED: refused $d (reparse point" } }
  @{ Id = 'K10'; Exit = 2; Build = { param($f) $d = New-DemoAccount $f; $o = New-OutsideDir $f; New-Junction $f "$d\link" $o
       Use-ValidDemo $f $d; Add-KeepTree $f $d; Add-KeepTree $f $o; $f.Expect += "cleanup FAILED: refused $d (reparse point" } }
  @{ Id = 'K11'; Exit = 0; Build = { param($f) $d = Join-Path $TempDir (New-Name 'erp-demo-'); Use-ValidDemo $f $d; $f.Expect += 'cleanup ok' } }
  foreach ($a in @('a', ''), @('b', 'port0'), @('c', 'port65536'), @('d', 'demo'), @('e', 'receipt')) {
    @{ Id = "K12$($a[0])"; Exit = 2; Arg = $a[1]; Build = { param($f, $variant) $d = New-DemoAccount $f; Add-KeepTree $f $d
         $receipt = New-Receipt $f $d; $f.Expect += 'cleanup FAILED: bad arguments'
         $f.Args = switch ($variant) {
           'port0' { @('-Port', '0') }  'port65536' { @('-Port', '65536') }
           'demo' { $f.Args + @('-Demo', $d) }  'receipt' { $f.Args + @('-ReceiptFile', $receipt) }  default { @() } } } }
  }
)

# Releases handles, then deletes created paths newest first; junctions are removed as links, never followed.
function Close-Fixture([hashtable]$Fixture) {
  foreach ($handle in $Fixture.Handles) { if ($handle -is [Net.Sockets.TcpListener]) { $handle.Stop() } else { $handle.Dispose() } }
  for ($i = $Fixture.Cleanup.Count - 1; $i -ge 0; $i--) {
    $path = $Fixture.Cleanup[$i]
    $item = Get-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue
    if (-not $item) { continue }
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { [IO.Directory]::Delete($path, $false) }
    else { Remove-Item -LiteralPath $path -Recurse -Force }
  }
}

function Invoke-Helper([string]$ChildHost, [string[]]$HelperArgs) {
  $watch = [Diagnostics.Stopwatch]::StartNew()
  $output = try { & $ChildHost -NoProfile -ExecutionPolicy Bypass -File $Helper @HelperArgs 2>&1 | Out-String } catch { "$_" }
  $code = $LASTEXITCODE
  $watch.Stop()
  @{ Code = $code; Output = "$output"; Seconds = $watch.Elapsed.TotalSeconds }
}

# Returns the reasons the paths after the run do not match the fixture's expectations (empty when they match).
function Get-PathFailures([hashtable]$Fixture) {
  foreach ($path in $Fixture.Keep) { if (-not (Test-Path -LiteralPath $path)) { "deleted: $path" } }
  foreach ($path in $Fixture.Gone) { if (Test-Path -LiteralPath $path) { "still exists: $path" } }
  foreach ($path in $Fixture.Same.Keys) {
    $now = Get-FileHash -LiteralPath $path -Algorithm SHA256 -ErrorAction SilentlyContinue
    if ($now -and $now.Hash -ne $Fixture.Same[$path]) { "changed: $path" }
  }
  foreach ($link in $Fixture.Links) {
    $item = Get-Item -LiteralPath $link -Force -ErrorAction SilentlyContinue
    if (-not $item -or -not ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { "junction gone: $link" }
  }
}

# Returns the failure reasons of one run (empty when it passes).
function Get-RunFailures([hashtable]$Scenario, [hashtable]$Fixture, [hashtable]$Run) {
  if ($Fixture.SetupError) { $Fixture.SetupError }
  if (-not (Test-Path -LiteralPath $Helper -PathType Leaf)) { "helper not found: $Helper" }
  if ($Run.Code -ne $Scenario.Exit) { "expected exit $($Scenario.Exit)" }
  if ($Run.Seconds -gt $MaxCaseSeconds) { "slower than $MaxCaseSeconds s" }
  $lastLine = @($Run.Output.Trim() -split "`r?`n")[-1]
  if ($lastLine -notmatch '^cleanup (ok$|FAILED: )') { "last line is not a result line: '$lastLine'" }
  foreach ($text in $Fixture.Expect) { if (-not $Run.Output.Contains($text)) { "output lacks '$text'" } }
  foreach ($text in $Fixture.Reject) { if ($Run.Output.Contains($text)) { "output has '$text'" } }
  Get-PathFailures $Fixture
}

function Invoke-Scenario([hashtable]$Scenario) {
  foreach ($childHost in $ChildHosts) {
    $fixture = New-Fixture
    try {
      & $Scenario.Build $fixture $Scenario.Arg
      $run = Invoke-Helper $childHost ($fixture.Args + $FastArgs)
      $reasons = @(Get-RunFailures $Scenario $fixture $run)
    } finally { Close-Fixture $fixture }
    $verdict = if ($reasons.Count) { 'FAIL' } else { 'PASS' }
    $line = '{0} {1} {2} exit={3} {4:0.00}s' -f $verdict, $Scenario.Id, $childHost, $run.Code, $run.Seconds
    if ($reasons.Count) { $line += ' (' + ($reasons -join '; ') + ")`n  last output line: " + @($run.Output.Trim() -split "`r?`n")[-1] }
    Write-Output $line
  }
}

[void][IO.Directory]::CreateDirectory($ReceiptDir)
try { $lines = @(foreach ($scenario in $Scenarios) { Invoke-Scenario $scenario }) }
finally { Remove-Item -LiteralPath $ReceiptDir -Recurse -Force -ErrorAction SilentlyContinue }
$lines
$results = @($lines | Where-Object { $_ -match '^(PASS|FAIL) ' })
$passed = @($results | Where-Object { $_ -like 'PASS *' }).Count
Write-Output ('selftest-cleanup: {0}/{1} passed, helper={2}' -f $passed, $results.Count, $Helper)
if ($results.Count -eq $Scenarios.Count * $ChildHosts.Count -and $passed -eq $results.Count) { exit $ExitAllPassed }
exit $ExitSomeFailed
