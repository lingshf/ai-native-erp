# Demo tool (PROC-12, D1131): fail-closed cleanup check for a Demo runner's finally block.
# Deletes the run's temporary demo account only with positive authorization, then proves the port is released.
# Anything that cannot be proven counts as a failure; exit 0 only when both are proven. Never stops any process:
# stopping the run's own server is the runner's job (Demo template item 4).
# Deletion is authorized only when all of these hold (otherwise nothing is deleted):
#   - -ReceiptFile confirms the account (first line "account=<leaf> ", last line "files=<N>", exactly N lines of three
#     tab-separated fields in between; format of Write-AccountReceipt in docs/demo/v0.38.0/scripts/run-lib.ps1),
#     lies outside the account, and lists exactly the account's files with matching sizes and SHA-256 (read-only check
#     after the path checks below have passed);
#   - the normalized -Demo path's parent is exactly the temp dir, its leaf is erp-demo-<guid>, and it is a directory
#     when it exists (an existing file is refused; an absent path is accepted and only proven gone);
#   - neither the path nor anything below it is a reparse point (junction or symlink).
# The port is probed on every local address with IPGlobalProperties.GetActiveTcpListeners(); PIDs are only reported.
# Retry lines start with "cleanup try"; the last line is the result. With several failures the exit code is the
# first matching row below and the result line lists every failure, separated by "; ".
#   exit 2  cleanup FAILED: bad arguments (...)                  missing/invalid arguments; nothing deleted, no probe
#   exit 2  cleanup FAILED: refused <path> (<reason>)            path not allowed; nothing deleted (port still probed)
#   exit 7  cleanup FAILED: receipt not confirmed (<reason>)     receipt check failed; nothing deleted (port probed)
#   exit 6  cleanup FAILED: port probe error <exception type>    the listener query failed; port not proven free
#   exit 5  cleanup FAILED: account kept <path>; port <n> listening pids=<..>   3 and 4 together
#   exit 4  cleanup FAILED: port <n> listening pids=<..|unknown>  still listening after -WaitSeconds
#   exit 3  cleanup FAILED: account kept <path>                  the account still exists after all retries
#   exit 0  cleanup ok                                            account gone (or no -Demo) and the port is free
# -SimulateProbeFailure is for selftest-cleanup.ps1 only; runners and the template must never pass it.
# Usage (runner finally block; see Demo template item 29 for the full pattern and exit-code priority):
#   & "$ToolRoot\scripts\demo\assert-cleanup.ps1" -Port $Port -Demo $demo -ReceiptFile $ReceiptFile
# Compatible with powershell.exe 5.1 and pwsh 7 (Demo template item 13).
param(
  [string]$Port,
  [string]$Demo,
  [string]$ReceiptFile,
  [string]$Retries = '5',
  [string]$WaitSeconds = '10',
  [switch]$SimulateProbeFailure
)

$ExitOk = 0
$ExitRefused = 2
$ExitAccountKept = 3
$ExitPortListening = 4
$ExitBoth = 5
$ExitProbeError = 6
$ExitReceipt = 7
$RetryPauseSeconds = 2
$DemoLeafRegex = '^erp-demo-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'

function Write-Result([int]$Code, [string]$Detail) {
  if ($Code -eq $ExitOk) { Write-Output 'cleanup ok' } else { Write-Output "cleanup FAILED: $Detail" }
  exit $Code
}

function New-Failure([int]$Code, [string]$Text) { @{ Code = $Code; Text = $Text } }

# Returns the integer in $Text when it lies in [$Min, $Max], else $null.
function ConvertTo-BoundedInt([string]$Text, [int]$Min, [int]$Max) {
  $value = 0
  if (-not [int]::TryParse($Text, [ref]$value)) { return $null }
  if ($value -lt $Min -or $value -gt $Max) { return $null }
  $value
}

# Attributes of the path itself (links are not followed), or $null when nothing is there.
function Get-PathAttributes([string]$Path) {
  try { [IO.File]::GetAttributes($Path) }
  catch [IO.FileNotFoundException], [IO.DirectoryNotFoundException] { $null }
}

# Returns the first reparse point at or below $Path without following any, or '' when there is none.
function Find-ReparsePoint([string]$Path) {
  $attributes = Get-PathAttributes $Path
  if ($null -eq $attributes) { return '' }
  if ($attributes -band [IO.FileAttributes]::ReparsePoint) { return $Path }
  if (-not ($attributes -band [IO.FileAttributes]::Directory)) { return '' }
  $pending = [Collections.Generic.Stack[IO.DirectoryInfo]]::new()
  $pending.Push([IO.DirectoryInfo]::new($Path))
  while ($pending.Count) {
    foreach ($entry in $pending.Pop().GetFileSystemInfos()) {
      if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) { return $entry.FullName }
      if ($entry -is [IO.DirectoryInfo]) { $pending.Push($entry) }
    }
  }
  ''
}

# Returns why $Target may not be deleted, or '' when its location, name and tree allow it.
function Get-DeleteRefusal([string]$Target) {
  $tempDir = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\', '/')
  $parent = [IO.Path]::GetDirectoryName($Target)
  if (-not [string]::Equals($parent, $tempDir, [StringComparison]::OrdinalIgnoreCase)) {
    return "(parent is not the temp dir $tempDir)"
  }
  if ([IO.Path]::GetFileName($Target) -notmatch $DemoLeafRegex) { return '(leaf is not erp-demo-<guid>)' }
  $attributes = Get-PathAttributes $Target
  if ($null -ne $attributes -and -not ($attributes -band [IO.FileAttributes]::Directory)) { return '(not a directory)' }
  $reparse = Find-ReparsePoint $Target
  if ($reparse) { return "(reparse point $reparse)" }
  ''
}

# Returns why the receipt file's location or format does not confirm $Target, or '' when it does.
function Get-ReceiptProblem([string]$Target, [string]$Receipt) {
  $receiptPath = [IO.Path]::GetFullPath($Receipt)
  if ($receiptPath.Equals($Target, [StringComparison]::OrdinalIgnoreCase) -or
      $receiptPath.StartsWith("$Target\", [StringComparison]::OrdinalIgnoreCase)) { return '(receipt inside account)' }
  if (-not (Test-Path -LiteralPath $Receipt -PathType Leaf)) { return "(no receipt file $Receipt)" }
  $lines = @([IO.File]::ReadAllLines($Receipt))
  if ($lines.Count -lt 2) { return "(receipt has $($lines.Count) lines)" }
  $leaf = [IO.Path]::GetFileName($Target)
  if (-not $lines[0].StartsWith("account=$leaf ", [StringComparison]::Ordinal)) { return "(first line does not name $leaf)" }
  if ($lines[-1] -notmatch '^files=(\d+)$') { return '(last line is not files=<N>)' }
  $entryCount = $lines.Count - 2
  if ([int]$Matches[1] -ne $entryCount) { return "(files=$($Matches[1]) but $entryCount entry lines)" }
  for ($i = 1; $i -le $entryCount; $i++) {
    if ($lines[$i].Split("`t").Count -ne 3) { return "(line $($i + 1) is not three tab-separated fields)" }
  }
  ''
}

# Lower-case hex SHA-256, as Get-FileSha256 in run-lib.ps1 writes it.
function Get-FileSha256([string]$Path) {
  $sha = [Security.Cryptography.SHA256]::Create()
  $stream = [IO.File]::OpenRead($Path)
  try { [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '').ToLowerInvariant() }
  finally { $stream.Dispose(); $sha.Dispose() }
}

# Receipt entry lines (already format-checked) as relative path -> "<bytes>`t<sha256>"; a repeated path throws.
function Read-ReceiptEntries([string]$Receipt) {
  $lines = @([IO.File]::ReadAllLines($Receipt))
  $entries = [Collections.Generic.Dictionary[string, string]]::new([StringComparer]::OrdinalIgnoreCase)
  for ($i = 1; $i -lt $lines.Count - 1; $i++) {
    $fields = $lines[$i].Split("`t")
    $entries.Add($fields[0], "$($fields[1])`t$($fields[2].ToLowerInvariant())")
  }
  $entries
}

# Read-only comparison of the receipt with the account, enumerated as Write-AccountReceipt does (run-lib.ps1:23-25).
# Returns the first difference, or '' when paths, sizes and hashes all match. Run only after Get-DeleteRefusal passed.
function Get-ManifestMismatch([string]$Target, [string]$Receipt) {
  try {
    $entries = Read-ReceiptEntries $Receipt
    $files = @(Get-ChildItem -LiteralPath $Target -Recurse -File -Force -ErrorAction Stop)
    foreach ($file in $files) {
      $relative = $file.FullName.Substring($Target.Length).TrimStart('\')
      if (-not $entries.ContainsKey($relative)) { return "(receipt does not match account: unlisted $relative)" }
      if ($entries[$relative] -ne "$($file.Length)`t$(Get-FileSha256 $file.FullName)") {
        return "(receipt does not match account: size or SHA-256 of $relative)"
      }
    }
    if ($entries.Count -ne $files.Count) { return '(receipt does not match account: listed file missing)' }
  } catch { return "(receipt does not match account: $($_.Exception.GetType().Name))" }
  ''
}

function Get-AuthorizationFailures([string]$Target, [string]$Receipt) {
  $refusal = Get-DeleteRefusal $Target
  if ($refusal) { New-Failure $ExitRefused "refused $Target $refusal" }
  $problem = Get-ReceiptProblem $Target $Receipt
  if (-not $problem -and -not $refusal -and $null -ne (Get-PathAttributes $Target)) {
    $problem = Get-ManifestMismatch $Target $Receipt
  }
  if ($problem) { New-Failure $ExitReceipt "receipt not confirmed $problem" }
}

# Deletes $Target with up to $Tries attempts, re-checking the refusal rules before each one; writes one
# "cleanup try" line per failed attempt. Returns nothing: Get-DeletionFailures judges the outcome.
function Remove-DemoAccount([string]$Target, [int]$Tries) {
  for ($try = 1; $try -le $Tries; $try++) {
    if ($null -eq (Get-PathAttributes $Target) -or (Get-DeleteRefusal $Target)) { return }
    try { Remove-Item -LiteralPath $Target -Recurse -Force -ErrorAction Stop }
    catch {
      Write-Output "cleanup try $try failed: $($_.Exception.GetType().Name)"
      if ($try -lt $Tries) { Start-Sleep -Seconds $RetryPauseSeconds }
    }
  }
}

function Get-DeletionFailures([string]$Target) {
  $refusal = Get-DeleteRefusal $Target
  if ($refusal) { return New-Failure $ExitRefused "refused $Target $refusal" }
  if ($null -ne (Get-PathAttributes $Target)) { New-Failure $ExitAccountKept "account kept $Target" }
}

function Test-PortListening([int]$PortNumber) {
  if ($SimulateProbeFailure) { throw [InvalidOperationException]::new('simulated probe failure') }
  $listeners = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
  @($listeners | Where-Object { $_.Port -eq $PortNumber }).Count -gt 0
}

# Comma-separated PIDs listening on $PortNumber (report only), or 'unknown'.
function Get-ListenerPids([int]$PortNumber) {
  try { $connections = @(Get-NetTCPConnection -LocalPort $PortNumber -State Listen -ErrorAction Stop) }
  catch { return 'unknown' }
  $pids = (@($connections | ForEach-Object { [int]$_.OwningProcess }) | Sort-Object -Unique) -join ','
  if ($pids) { $pids } else { 'unknown' }
}

# Polls once per second for up to $Seconds; returns a failure, or nothing when the port is proven free.
function Get-PortFailure([int]$PortNumber, [int]$Seconds) {
  $deadline = (Get-Date).AddSeconds($Seconds)
  while ($true) {
    try { $listening = Test-PortListening $PortNumber }
    catch { return New-Failure $ExitProbeError "port probe error $($_.Exception.GetType().Name)" }
    if (-not $listening) { return }
    if ((Get-Date) -ge $deadline) {
      return New-Failure $ExitPortListening "port $PortNumber listening pids=$(Get-ListenerPids $PortNumber)"
    }
    Start-Sleep -Seconds 1
  }
}

# Priority 2 > 7 > 6 > 5 > 4 > 3 > 0 (see the header).
function Get-ExitCode([object[]]$Failures) {
  $codes = @($Failures | ForEach-Object { $_.Code })
  foreach ($code in $ExitRefused, $ExitReceipt, $ExitProbeError) { if ($codes -contains $code) { return $code } }
  if ($codes -contains $ExitAccountKept -and $codes -contains $ExitPortListening) { return $ExitBoth }
  foreach ($code in $ExitPortListening, $ExitAccountKept) { if ($codes -contains $code) { return $code } }
  $ExitOk
}

$portNumber = ConvertTo-BoundedInt $Port 1 65535
$tries = ConvertTo-BoundedInt $Retries 1 100
$waitFor = ConvertTo-BoundedInt $WaitSeconds 0 600
if ($null -eq $portNumber -or $null -eq $tries -or $null -eq $waitFor) {
  Write-Result $ExitRefused "bad arguments (-Port '$Port' must be 1-65535; -Retries '$Retries' 1-100; -WaitSeconds '$WaitSeconds' 0-600)"
}
if ([bool]$Demo -ne [bool]$ReceiptFile) { Write-Result $ExitRefused 'bad arguments (-Demo and -ReceiptFile must be given together)' }

$failures = @()
if ($Demo) {
  try { $target = [IO.Path]::GetFullPath($Demo).TrimEnd('\', '/') }
  catch { Write-Result $ExitRefused "bad arguments (-Demo '$Demo' is not a valid path)" }
  $failures += @(Get-AuthorizationFailures $target $ReceiptFile)
  if (-not $failures.Count) {
    Remove-DemoAccount $target $tries
    $failures += @(Get-DeletionFailures $target)
  }
}
$failures += @(Get-PortFailure $portNumber $waitFor)
Write-Result (Get-ExitCode $failures) (@($failures | ForEach-Object { $_.Text }) -join '; ')
