# D1019: runs the window's self-built snapshot loop (scripts/slot/gate-snapshot.ps1) and keeps its exit code and a receipt.
# Receipt <OutFile>.exit: exit code, snapshot rows, SHA-256 of the TSV and start/end times. Without it the loop's outcome is unknown.
#   pwsh -NoProfile -File snapshot-loop.ps1 -OutFile <new.tsv> -Ports "<port>" -StopFile <path> [-IntervalSeconds 60]
# Create the StopFile (it must not exist beforehand) to end the loop; the receipt is written after the tool has exited.
param(
  [Parameter(Mandatory)][string]$OutFile,
  [Parameter(Mandatory)][string]$Ports,
  [Parameter(Mandatory)][string]$StopFile,
  [int]$IntervalSeconds = 60,
  [string]$Tool = (Join-Path $PSScriptRoot "../../../../scripts/slot/gate-snapshot.ps1")
)
. (Join-Path $PSScriptRoot "run-lib.ps1")
$started = [DateTime]::UtcNow
& pwsh -NoProfile -File $Tool -OutFile $OutFile -Ports $Ports -StopFile $StopFile -IntervalSeconds $IntervalSeconds
$code = $LASTEXITCODE
$rows = if (Test-Path -LiteralPath $OutFile) { @([IO.File]::ReadAllLines($OutFile)).Count } else { 0 }
$hash = if ($rows) { Get-FileSha256 $OutFile } else { "none" }
$receipt = "exit=$code rows=$rows sha256=$hash started=$($started.ToString('o')) ended=$([DateTime]::UtcNow.ToString('o'))"
[IO.File]::WriteAllText("$OutFile.exit", "$receipt`n", (New-Object Text.UTF8Encoding $false))
"snapshot loop $receipt"
exit $code
