# TAX-04 evidence script (D446 exception; not product or CI code). Port comes from -Port and must equal the approved slot-run -Ports (R3/4207, D666).
param(
  [Parameter(Mandatory)][string]$Shots,   # per-run output dir named by the caller; capture writes only into it
  [Parameter(Mandatory)][int]$Port,
  [switch]$SkipCapture                    # browserless dry-run: migrate, start, seed; no Chrome
)
$ErrorActionPreference = "Stop"
$server = $null; $demo = $null
function Assert-Owner([string]$When) {
  $owner = @((Get-NetTCPConnection -LocalPort $Port -State Listen).OwningProcess)
  if ($server.HasExited -or $owner.Count -ne 1 -or $owner[0] -ne $server.Id) { throw "port owner mismatch $When" }
}
try {
  # The seed confirms the statement of this UTC day's month; the capture opens that tax period.
  $day = [DateTime]::UtcNow.ToString("yyyy-MM-dd")
  "day=$day start=$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')"
  & scripts/demo/assert-web-dist.ps1 -Root (Get-Location).Path; if ($LASTEXITCODE) { throw "web dist check exit $LASTEXITCODE" }
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port busy" }
  $demo = Join-Path ([IO.Path]::GetTempPath()) ("erp-demo-" + [guid]::NewGuid()); New-Item -ItemType Directory $demo | Out-Null
  "demo-account-path=$demo"
  $db = Join-Path $demo "demo.sqlite"
  npm run storage:admin -- migrate --provider sqlite --file $db | Out-Null; if ($LASTEXITCODE) { throw "migrate" }
  node docs/demo/v0.4.0/scripts/prepare.mjs $db $day.Substring(0, 4); if ($LASTEXITCODE) { throw "prepare" }
  $env:ERP_SQLITE_FILE = $db; $env:ERP_PORT = "$Port"; $env:ERP_HOST = "127.0.0.1"; $env:ERP_PROFILE = "local"
  $server = Start-Process node -ArgumentList "packages/infra/src/main.ts" -PassThru -WindowStyle Hidden
  $ready = $false
  foreach ($attempt in 1..20) {
    try { $ready = (Invoke-WebRequest "http://127.0.0.1:$Port/" -UseBasicParsing).StatusCode -eq 200; break } catch { Start-Sleep 1 }
  }
  if (-not $ready) { throw "not ready" }
  Assert-Owner "after start"
  "ready port=$Port pid=$($server.Id) at=$(Get-Date -Format HH:mm:ss)"
  foreach ($seed in @("docs/demo/v0.4.0/scripts/seed-trade.mjs", (Join-Path $PSScriptRoot "seed-tax04.mjs"))) {
    Assert-Owner "before $seed"
    node $seed "http://127.0.0.1:$Port" $day; if ($LASTEXITCODE) { throw "seed failed: $seed" }
  }
  if ($SkipCapture) { "capture skipped (dry-run)" }
  else {
    node (Join-Path $PSScriptRoot "capture-tax04.mjs") "http://127.0.0.1:$Port" $Shots $day
    if ($LASTEXITCODE) { throw "capture failed, exit $LASTEXITCODE" }
    "capture exit 0"
  }
} finally {
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id }
  if ($demo -and (Split-Path $demo -Leaf) -like "erp-demo-*" -and (Test-Path $demo)) { Remove-Item -Recurse -Force $demo }
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port still listening" } else { "port $Port released" }
}
