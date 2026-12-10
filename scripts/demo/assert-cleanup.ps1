# Demo tool (PROC-12, D1131): fail-closed cleanup check for a Demo runner's finally block.
# Deletes the run's temporary demo account (only a leaf named erp-demo-* under the user temp dir), then waits for the
# approved port to have no Listen socket. Never stops any process: stopping the run's own server is the runner's job
# (Demo template item 4). Retry lines start with "cleanup try"; the last line is the result:
#   exit 0  cleanup ok                                    account gone (or no -Demo) and nothing listens on -Port
#   exit 2  cleanup FAILED: bad arguments ...             -Port missing or not 1-65535, or a bad -Retries/-WaitSeconds
#   exit 2  cleanup FAILED: refused <path>                -Demo is not erp-demo-* under the temp dir; nothing deleted
#   exit 3  cleanup FAILED: account kept <path>           the account directory still exists after all retries
#   exit 4  cleanup FAILED: port <n> listening pids=<..>  the port still has listeners after -WaitSeconds
#   exit 5  cleanup FAILED: account kept <path>; port <n> listening pids=<..>   3 and 4 together
# A failed port query counts as listening (pids=unknown), never as released.
# Usage (runner finally block; non-zero must become the process exit code, see Demo template item 29):
#   & "$ToolRoot\scripts\demo\assert-cleanup.ps1" -Port $Port -Demo $demo; $cleanupExit = $LASTEXITCODE
# Compatible with powershell.exe 5.1 and pwsh 7 (Demo template item 13).
param(
  [string]$Port,
  [string]$Demo,
  [string]$Retries = '5',
  [string]$WaitSeconds = '10'
)

$ExitOk = 0
$ExitRefused = 2
$ExitAccountKept = 3
$ExitPortListening = 4
$ExitBoth = 5
$RetryPauseSeconds = 2
$DemoLeafPattern = 'erp-demo-*'

function Write-Result([int]$Code, [string]$Detail) {
  if ($Code -eq $ExitOk) { Write-Output 'cleanup ok' } else { Write-Output "cleanup FAILED: $Detail" }
  exit $Code
}

# Returns the integer in $Text when it lies in [$Min, $Max], else $null.
function ConvertTo-BoundedInt([string]$Text, [int]$Min, [int]$Max) {
  $value = 0
  if (-not [int]::TryParse($Text, [ref]$value)) { return $null }
  if ($value -lt $Min -or $value -gt $Max) { return $null }
  $value
}

# True only for a leaf named erp-demo-* strictly below the user temp dir. The leaf is compared as plain text, so
# wildcard characters in the path itself never widen what is deleted.
function Test-DeletableDemo([string]$Path) {
  try { $full = [IO.Path]::GetFullPath($Path).TrimEnd('\', '/') } catch { return $false }
  $tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
  $leaf = [IO.Path]::GetFileName($full)
  $full.StartsWith($tempRoot, [StringComparison]::OrdinalIgnoreCase) -and $leaf -like $DemoLeafPattern
}

# Deletes $Path with up to $Tries attempts, writing one "cleanup try" line per failed attempt. Returns nothing:
# the caller checks whether the path still exists.
function Remove-DemoAccount([string]$Path, [int]$Tries) {
  for ($try = 1; $try -le $Tries; $try++) {
    if (-not (Test-Path -LiteralPath $Path)) { return }
    try { Remove-Item -LiteralPath $Path -Recurse -Force -ErrorAction Stop }
    catch {
      Write-Output "cleanup try $try failed: $($_.Exception.GetType().Name)"
      if ($try -lt $Tries) { Start-Sleep -Seconds $RetryPauseSeconds }
    }
  }
}

# Returns the comma-separated PIDs listening on $PortNumber on any local address (127.0.0.1, ::, 0.0.0.0, ...),
# '' when none, or 'unknown' when the query itself fails.
function Get-ListenerPids([int]$PortNumber) {
  try { $listeners = @(Get-NetTCPConnection -State Listen -ErrorAction Stop) }
  catch { return 'unknown' }
  $pids = $listeners | Where-Object { $_.LocalPort -eq $PortNumber } | ForEach-Object { [int]$_.OwningProcess }
  (@($pids) | Sort-Object -Unique) -join ','
}

# Polls once per second for up to $Seconds; returns the listener PIDs left at the end ('' when released).
function Wait-PortReleased([int]$PortNumber, [int]$Seconds) {
  $deadline = (Get-Date).AddSeconds($Seconds)
  while ($true) {
    $pids = Get-ListenerPids $PortNumber
    if ($pids -eq '' -or (Get-Date) -ge $deadline) { return $pids }
    Start-Sleep -Seconds 1
  }
}

$portNumber = ConvertTo-BoundedInt $Port 1 65535
$tries = ConvertTo-BoundedInt $Retries 1 100
$waitFor = ConvertTo-BoundedInt $WaitSeconds 0 600
if ($null -eq $portNumber -or $null -eq $tries -or $null -eq $waitFor) {
  Write-Result $ExitRefused "bad arguments (-Port '$Port' must be 1-65535; -Retries '$Retries' 1-100; -WaitSeconds '$WaitSeconds' 0-600)"
}
if ($Demo -and -not (Test-DeletableDemo $Demo)) {
  Write-Result $ExitRefused "refused $Demo (only a leaf named $DemoLeafPattern under $([IO.Path]::GetTempPath()) is deleted)"
}

if ($Demo) { Remove-DemoAccount $Demo $tries }
$accountGone = -not ($Demo -and (Test-Path -LiteralPath $Demo))
$pids = Wait-PortReleased $portNumber $waitFor
$portFree = $pids -eq ''

$accountProblem = "account kept $Demo"
$portProblem = "port $portNumber listening pids=$pids"
if ($accountGone -and $portFree) { Write-Result $ExitOk '' }
if ($portFree) { Write-Result $ExitAccountKept $accountProblem }
if ($accountGone) { Write-Result $ExitPortListening $portProblem }
Write-Result $ExitBoth "$accountProblem; $portProblem"
