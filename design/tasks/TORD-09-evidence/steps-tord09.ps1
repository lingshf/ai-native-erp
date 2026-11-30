# TORD-09 evidence steps (D446 exception; not product code). Port 4207 is the R3 slot approved by D666.
param([string] $OutDir, [string] $Root, [string] $BaseRoot)
$shots = Join-Path $OutDir "shots"
$run = Join-Path $PSScriptRoot "run-tord09.ps1"
@(@{ name = "tord09-capture"; dir = $Root; file = "powershell.exe"
  args = "-NoProfile -File `"$run`" -Shots `"$shots`" -Port 4207"
  env = @{ ERP_E2E_BROWSER_CHANNEL = "chrome" } })
