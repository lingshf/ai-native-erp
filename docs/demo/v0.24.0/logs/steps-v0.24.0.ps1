param([string] $OutDir, [string] $Root, [string] $BaseRoot)
$shots = Join-Path $OutDir "shots"
$run = Join-Path $Root "design\tasks\TORD-09-evidence\run-tord09.ps1"
@(@{ name = "v0.24.0-capture"; dir = $Root; file = "powershell.exe"
  args = "-NoProfile -File `"$run`" -Shots `"$shots`" -Port 4412"
  env = @{ ERP_E2E_BROWSER_CHANNEL = "chrome" } })
