# v0.57.0 Demo window: the single entry (D1036 ②, release docs, not product or CI code). It is approved by its SHA-256 and is the only
# thing executed inside the D442 window; nothing is typed besides this command. Every step runs once, never retried.
#   pwsh -NoProfile -File <tool>\docs\demo\v0.57.0\scripts\window-commands.ps1 -AppRoot <app tree> -ToolRoot <tool tree> -OutDir <new dir outside the repo> -Port <approved port>
# Steps: 1 rebuild dist (app tree) -> background snapshot loop (4173 and the port) -> 2 browser dry run, a RE-CHECK of the
# rehearsal (stops the window on failure) -> 3 formal slot-run (steps-v0.57.0.ps1) -> stop the snapshot loop.
# Each step's exit value is appended to that step's own raw log (build.log, browser-dry.log, slot-run.log, snapshot.tsv.log), to
# <OutDir>\window.log, and to <OutDir>\<step>.exit ("exit=<n> at=<time with UTC offset>"), all in this process right after the step.
# The snapshot loop must show a live process and a first sample (data rows of snapshot 1 listening on both ports, no error row, not just the TSV header) before the browser phase, and still be alive before the formal run; an early exit, a non-zero exit, a 180 s
# timeout or a missing/invalid receipt fails the window (failed=snapshot). evidence-index.txt then lists, for every .exit original and the snapshot
# receipt: its path, LastWriteTime with its UTC offset, LastWriteTimeUtc, byte count and the SHA-256 of the ORIGINAL bytes
# (not a line-ending-normalised copy). Never port 4173; the account, shots and logs stay under -OutDir and %TEMP%.
param(
  [Parameter(Mandatory)][string]$AppRoot,
  [Parameter(Mandatory)][string]$ToolRoot,
  [Parameter(Mandatory)][string]$OutDir,
  [Parameter(Mandatory)][int]$Port,
  [int]$SnapshotSeconds = 60,
  # Window 1 (2026-12-09) cold start: header written 27 s after launch, first sample appended ~43 s after launch (takenAt precedes the slow CIM collection, so it is not the write time).
  [int]$SnapshotStartSeconds = 90
)
$ErrorActionPreference = "Stop"
if ($Port -in 4173, 4392, 4393) { throw "port $Port is reserved (4173 the user's ledger, 4392/4393 local demo services); never use it" }
$AppRoot = (Resolve-Path -LiteralPath $AppRoot).Path
$ToolRoot = (Resolve-Path -LiteralPath $ToolRoot).Path
if ($AppRoot -eq $ToolRoot) { throw "the app tree and the tool tree must be two different worktrees (SLOT-04)" }
$OutDir = [IO.Path]::GetFullPath($OutDir)
if ($OutDir.StartsWith($AppRoot, [StringComparison]::OrdinalIgnoreCase) -or $OutDir.StartsWith($ToolRoot, [StringComparison]::OrdinalIgnoreCase)) { throw "OutDir must be outside both worktrees" }
if ((Test-Path -LiteralPath $OutDir) -and @(Get-ChildItem -LiteralPath $OutDir -Force).Count) { throw "OutDir must be new or empty (no old evidence)" }
New-Item -ItemType Directory -Force $OutDir | Out-Null
$utf8 = New-Object Text.UTF8Encoding $false
$scripts = Join-Path $ToolRoot "docs/demo/v0.57.0/scripts"
$logFile = Join-Path $OutDir "window.log"
. (Join-Path $scripts "run-lib.ps1")

function Write-Log([string]$Line) { [IO.File]::AppendAllText($logFile, "$Line`n", $utf8); $Line }
# The step's own raw log, window.log and the .exit original are written immediately after the step, in this process.
# D1366: a native step succeeds or fails by its exit code only. Under $ErrorActionPreference = "Stop", Windows PowerShell 5.1 turns any stderr line of a native command (e.g. Vite's [PLUGIN_TIMINGS] notice) into a terminating error; stderr is still captured in the step's raw log.
function Invoke-Native([scriptblock]$Command, [string]$LogFile) {
  $previous = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try { & $Command *>> $LogFile; return $LASTEXITCODE } finally { $ErrorActionPreference = $previous }
}
function Save-Exit([string]$Step, [int]$Code, [string]$RawLog) {
  $stamp = [DateTimeOffset]::Now.ToString("o")
  [IO.File]::AppendAllText((Join-Path $OutDir $RawLog), "step=$Step exit=$Code at=$stamp`n", $utf8)
  Write-Log "step=$Step exit=$Code at=$stamp" | Out-Null
  [IO.File]::WriteAllText((Join-Path $OutDir "$Step.exit"), "exit=$Code at=$stamp`n", $utf8)
}
# The TSV header is written before the first sample, so a non-empty file is not a sample: need data rows of snapshot 1 listening on every port, and no error row.
function Get-FirstSample([string]$Path, [int[]]$Ports) {
  $result = @{ Ok = $false; Error = $false; Locked = $false }
  if (-not (Test-Path -LiteralPath $Path)) { return $result }
  # gate-snapshot creates the TSV with an exclusive handle while it writes the header; only that sharing/lock violation (Win32 32/33) is transient and the caller polls again until its deadline. Any other read error is rethrown.
  try { $stream = [IO.File]::Open($Path, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::ReadWrite) } catch [IO.IOException] {
    # PowerShell wraps .NET method errors in MethodInvocationException; the Win32 code is on the inner exception.
    $inner = if ($_.Exception.InnerException) { $_.Exception.InnerException } else { $_.Exception }
    if (($inner.HResult -band 0xFFFF) -in 32, 33) { $result.Locked = $true; return $result }
    throw
  }
  try { $text = (New-Object IO.StreamReader($stream, $utf8)).ReadToEnd() } finally { $stream.Dispose() }
  $rows = @($text -split "`n" | Select-Object -Skip 1 | Where-Object { $_.Trim() } | ForEach-Object { $c = $_ -split "`t"; [pscustomobject]@{ Snapshot = $c[0]; Kind = $c[2]; Port = $c[12] } })
  $result.Error = [bool]@($rows | Where-Object { $_.Kind -eq "error" }).Count
  $first = @($rows | Where-Object { $_.Snapshot -eq "1" -and $_.Kind -eq "listen" })
  $result.Ok = -not $result.Error -and @($Ports | Where-Object { $port = "$_"; -not @($first | Where-Object { $_.Port -eq $port }).Count }).Count -eq 0
  $result
}
# Independent re-check after the runs (not the runner's own words): the receipt of each phase that ran (fixed paths dry\account-receipt.txt and slot\account-receipt.txt) must be complete and match the runner's own cleanup-evidence.txt beside it, the account it names must not exist under TEMP, and the approved port must have no listener.
function Test-Cleanup([int]$Port, [string[]]$Phases) {
  $lines = [Collections.Generic.List[string]]::new()
  $ok = $true
  foreach ($phase in $Phases) {
    $dir = Join-Path $OutDir $phase
    $receipt = Join-Path $dir "account-receipt.txt"
    $own = Join-Path $dir "cleanup-evidence.txt"
    if (-not (Test-Path -LiteralPath $receipt -PathType Leaf)) { $lines.Add("$phase receipt missing path=$receipt"); $ok = $false; continue }
    $content = @([IO.File]::ReadAllLines($receipt))
    $sha = Get-FileSha256 $receipt
    $lines.Add("$phase receipt path=$receipt lines=$($content.Count) sha256=$sha")
    $leaf = if ($content.Count -and $content[0] -match "^account=(erp-demo-[0-9a-fA-F-]{36}) ") { $Matches[1] } else { $null }
    $complete = $leaf -and $content.Count -ge 2 -and $content[-1] -match "^files=(\d+)$" -and ([int]$Matches[1] -eq $content.Count - 2)
    if (-not $complete) { $lines.Add("$phase receipt incomplete (needs account= first line, one line per file, files=N last line matching the count)"); $ok = $false; continue }
    $account = Join-Path ([IO.Path]::GetTempPath()) $leaf
    $exists = Test-Path -LiteralPath $account
    $lines.Add("$phase account path=$account exists=$exists")
    if ($exists) { $ok = $false }
    # The runner's own evidence file must name this very receipt (lines, SHA-256) and the same account path, with helper exit 0.
    $runnerEvidence = if (Test-Path -LiteralPath $own -PathType Leaf) { @([IO.File]::ReadAllLines($own)) } else { @() }
    $bound = ($runnerEvidence -contains "helper exit=0") -and ($runnerEvidence -contains "receipt path=$receipt lines=$($content.Count) sha256=$sha") -and ($runnerEvidence -contains "account path=$account exists=False")
    $lines.Add("$phase runner evidence bound=$bound path=$own")
    if (-not $bound) { $ok = $false }
  }
  $listening = @([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | Where-Object { $_.Port -eq $Port }).Count -gt 0
  $lines.Add("port=$Port listening=$listening")
  if ($listening) { $ok = $false }
  [IO.File]::WriteAllLines((Join-Path $OutDir "cleanup-evidence.txt"), [string[]]$lines, $utf8)
  $lines | ForEach-Object { Write-Log "cleanup evidence: $_" | Out-Null }
  $ok
}
function Write-EvidenceIndex {
  $files = @(Get-ChildItem -LiteralPath $OutDir -Filter "*.exit" -File | Sort-Object Name) + @(Get-ChildItem -LiteralPath $OutDir -Filter "cleanup-evidence.txt" -File)
  $rows = foreach ($file in $files) {
    $local = [DateTimeOffset]::new($file.LastWriteTime)
    "{0}`tmtime={1}`tmtimeUtc={2}`tbytes={3}`tsha256={4}" -f $file.Name, $local.ToString("o"), $file.LastWriteTimeUtc.ToString("o"), $file.Length, (Get-FileSha256 $file.FullName)
  }
  [IO.File]::WriteAllLines((Join-Path $OutDir "evidence-index.txt"), [string[]]@($rows), $utf8)
}

Write-Log "window start=$([DateTimeOffset]::Now.ToString('o')) zone=$([TimeZoneInfo]::Local.Id) port=$Port app=$AppRoot tool=$ToolRoot"
Write-Log "entry-sha256=$(Get-FileSha256 $PSCommandPath)" | Out-Null
# Other sessions may run Node during the window: record who was there before step 1 (pid, parent pid, start time; no command lines, so no local paths). A foreign process taking the approved port is still caught by the runner's Assert-Owner abort.
$nodeEnum = $null
try {
  if ($env:ERP_SELFTEST_CIM_FAIL) { throw "selftest: simulated CIM failure" }
  $nodeRows = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction Stop | Sort-Object ProcessId | ForEach-Object { "{0}`t{1}`t{2}" -f $_.ProcessId, $_.ParentProcessId, $_.CreationDate.ToUniversalTime().ToString("o") })
} catch {
  $nodeRows = @()
  $nodeEnum = ($_.Exception.Message -replace "\s+", " ").Trim()
}
$nodeHead = @(if ($nodeEnum) { "enumeration=failed $nodeEnum" } else { "enumeration=ok" })
[IO.File]::WriteAllLines((Join-Path $OutDir "node-processes-before.tsv"), [string[]]($nodeHead + @("pid`tppid`tstartUtc") + $nodeRows), $utf8)
if ($nodeEnum) {
  Save-Exit "node-processes-before" 1 "node-processes-before.tsv.log"
  Write-Log "node processes before step 1: UNAVAILABLE, enumeration failed: $nodeEnum (node-processes-before.tsv, node-processes-before.exit)" | Out-Null
} else {
  Write-Log "node processes before step 1: $($nodeRows.Count) (node-processes-before.tsv)" | Out-Null
}
# D1305 ⑤: each tree resolves @erp/* to its OWN packages. The tool tree gets its own junctions (created here if node_modules exists and a link is missing); the resolved path is printed first, and a link outside its tree fails the window before anything runs.
# D1305 ⑥: the first precheck prints every node process that listens (PID and port only, no command line) so a long-running repo process such as the 4393 deployment is named before the slot's SR-C2 count; SR-C2 and the 15-minute limit are unchanged.
function Assert-ErpLinks([string]$Root, [bool]$Create) {
  $scope = Join-Path $Root "node_modules/@erp"
  if (-not (Test-Path -LiteralPath (Join-Path $Root "node_modules"))) { Write-Log "erp links: $Root has no node_modules (nothing to resolve)" | Out-Null; return }
  if ($Create) { New-Item -ItemType Directory -Force $scope | Out-Null }
  foreach ($name in "core", "infra", "web") {
    $link = Join-Path $scope $name
    if ($Create -and -not (Test-Path -LiteralPath $link)) { New-Item -ItemType Junction -Path $link -Target (Join-Path $Root "packages/$name") | Out-Null }
    if (-not (Test-Path -LiteralPath $link)) { Write-Log "erp links: @erp/$name missing in $Root" | Out-Null; throw "@erp/$name is not linked in $Root" }
    $target = [IO.Path]::GetFullPath((@((Get-Item -LiteralPath $link -Force).Target) + @($link))[0])
    Write-Log "erp links: @erp/$name -> $target" | Out-Null
    if (-not $target.StartsWith($Root, [StringComparison]::OrdinalIgnoreCase)) { throw "@erp/$name resolves to $target, outside $Root" }
  }
}
Assert-ErpLinks $ToolRoot $true
Assert-ErpLinks $AppRoot $false
$listenRows = @()
try {
  $nodePids = @(Get-Process -Name node -ErrorAction Stop | ForEach-Object { $_.Id })
  $listenRows = @(Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object { $nodePids -contains $_.OwningProcess } | Sort-Object OwningProcess, LocalPort | ForEach-Object { "pid=$($_.OwningProcess) port=$($_.LocalPort)" })
} catch { Write-Log "listening node processes: UNAVAILABLE ($($_.Exception.Message -replace '\s+', ' '))" | Out-Null }
Write-Log "listening node processes before step 1: $($listenRows.Count) $($listenRows -join '; ')" | Out-Null
$stop = Join-Path $OutDir "snapshot.stop"
$snapshot = $null
$failed = $null
$phasesRun = [Collections.Generic.List[string]]::new()
try {
  # 1. rebuild dist in the app tree, then start the snapshot loop
  Push-Location $AppRoot
  try { $code = Invoke-Native { npm run build } (Join-Path $OutDir "build.log") } finally { Pop-Location }
  Save-Exit "build" $code "build.log"
  if ($code) { $failed = "build"; exit 1 }
  $snapshot = Start-Process pwsh -PassThru -WindowStyle Hidden -ArgumentList @("-NoProfile", "-File", (Join-Path $scripts "snapshot-loop.ps1"), "-OutFile", (Join-Path $OutDir "snapshot.tsv"), "-Ports", "$Port,4173", "-StopFile", $stop, "-IntervalSeconds", "$SnapshotSeconds")
  Write-Log "snapshot loop pid=$($snapshot.Id) started=$([DateTimeOffset]::Now.ToString('o'))" | Out-Null
  $tsv = Join-Path $OutDir "snapshot.tsv"
  $lockLogged = $false
  $deadline = [DateTime]::UtcNow.AddSeconds($SnapshotStartSeconds)
  do {
    try { $sample = Get-FirstSample $tsv @($Port, 4173) }
    catch {
      Save-Exit "snapshot-start" 1 "snapshot.tsv.log"
      $e = if ($_.Exception.InnerException) { $_.Exception.InnerException } else { $_.Exception }
      Write-Log "snapshot first-sample read failed: $($e.GetType().Name) 0x$($e.HResult.ToString('X8')) $($e.Message)" | Out-Null
      $failed = "snapshot"; exit 1
    }
    if ($sample.Locked -and -not $lockLogged) { $lockLogged = $true; Write-Log "snapshot.tsv is locked by the header write; polling again" | Out-Null }
    if ($sample.Ok -or $sample.Error -or $snapshot.HasExited) { break }
    Start-Sleep -Milliseconds 500
  } while ([DateTime]::UtcNow -lt $deadline)
  $snapshot.Refresh()
  $first = $sample.Ok
  if ($snapshot.HasExited -or -not $first) {
    $code = if ($snapshot.HasExited) { $snapshot.ExitCode } else { 124 }
    Save-Exit "snapshot-start" $code "snapshot.tsv.log"
    Write-Log "snapshot did not start: exited=$($snapshot.HasExited) firstSample=$first errorRow=$($sample.Error)" | Out-Null
    $failed = "snapshot"; exit 1
  }
  # 2. browser dry run: a re-check of the real-browser rehearsal; a failure stops the window and is reported (no script edits inside the window)
  $env:ERP_DEMO_PORT = "$Port"
  Push-Location $AppRoot
  try { $code = Invoke-Native { & pwsh -NoProfile -File (Join-Path $scripts "run-v0.57.0.ps1") -Shots (Join-Path $OutDir "dry/shots") -Port $Port } (Join-Path $OutDir "browser-dry.log") } finally { Pop-Location }
  Save-Exit "browser-dry" $code "browser-dry.log"; $phasesRun.Add("dry")
  if ($code) { $failed = "browser-dry"; exit 1 }
  $snapshot.Refresh()
  if ($snapshot.HasExited) {
    Save-Exit "snapshot-early" $snapshot.ExitCode "snapshot.tsv.log"
    Write-Log "snapshot loop ended before the formal run: exit=$($snapshot.ExitCode)" | Out-Null
    $failed = "snapshot"; exit 1
  }
  # 3. formal run through the exclusive slot
  Push-Location $AppRoot
  try {
    $code = Invoke-Native { & pwsh -NoProfile -File (Join-Path $ToolRoot "scripts/slot/slot-run.ps1") -OutDir (Join-Path $OutDir "slot") -StepsFile (Join-Path $scripts "steps-v0.57.0.ps1") -Ports $Port -BaseRoot $ToolRoot } (Join-Path $OutDir "slot-run.log")
  } finally { Pop-Location }
  Save-Exit "slot-run" $code "slot-run.log"; $phasesRun.Add("slot")
  if ($code) { $failed = "slot-run" }
} finally {
  if ($snapshot) {
    # The loop ends when the stop file exists; its own receipt (snapshot.tsv.exit) is written after the tool exited.
    [IO.File]::WriteAllText($stop, "stop`n", $utf8)
    $receipt = Join-Path $OutDir "snapshot.tsv.exit"
    if (-not $snapshot.WaitForExit(180000)) {
      Write-Log "snapshot loop did not end within 180 s; stopping pid=$($snapshot.Id)" | Out-Null
      Stop-Process -Id $snapshot.Id
      Save-Exit "snapshot-outer" 124 "snapshot.tsv.log"
      $failed = "snapshot"
    }
    else {
      Save-Exit "snapshot-outer" $snapshot.ExitCode "snapshot.tsv.log"
      $text = if (Test-Path -LiteralPath $receipt) { [IO.File]::ReadAllText($receipt) } else { "" }
      if ($snapshot.ExitCode -ne 0 -or $text -notmatch "^exit=0 rows=([1-9]\d*) ") { Write-Log "snapshot failed: exit=$($snapshot.ExitCode) receipt=[$($text.Trim())]" | Out-Null; $failed = "snapshot" }
    }
  }
  if ((Test-Cleanup $Port @($phasesRun)) -eq $false -and -not $failed) { $failed = "cleanup" }
  Write-EvidenceIndex
  Write-Log "window end=$([DateTimeOffset]::Now.ToString('o')) failed=$(if ($failed) { $failed } else { 'none' }) nodeSnapshotBefore=$(if ($nodeEnum) { 'unavailable' } else { 'ok' })" | Out-Null
}
if ($failed) { exit 1 }
