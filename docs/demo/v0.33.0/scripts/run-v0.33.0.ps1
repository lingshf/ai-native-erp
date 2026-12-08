# v0.33.0 Demo runner (release docs, not product or CI code). Derived from the v0.30.0 runner; needs a D442 slot.
# Port comes from -Port and must equal the approved slot-run -Ports. Never 4173.
param(
  [Parameter(Mandatory)][string]$Shots,
  [Parameter(Mandatory)][int]$Port,
  [switch]$SkipCapture
)
$ErrorActionPreference = "Stop"
if ($Port -eq 4173) { throw "port 4173 is the user's ledger; never use it" }
$server = $null; $demo = $null
function Assert-Owner([string]$When) {
  $owner = @((Get-NetTCPConnection -LocalPort $Port -State Listen).OwningProcess)
  if ($server.HasExited -or $owner.Count -ne 1 -or $owner[0] -ne $server.Id) { throw "port owner mismatch $When" }
}
try {
  $day = [DateTime]::UtcNow.ToString("yyyy-MM-dd")
  "day=$day start=$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')"
  & scripts/demo/assert-web-dist.ps1 -Root (Get-Location).Path; if ($LASTEXITCODE) { throw "web dist check exit $LASTEXITCODE" }
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port busy" }
  $demo = Join-Path ([IO.Path]::GetTempPath()) ("erp-demo-" + [guid]::NewGuid()); New-Item -ItemType Directory $demo | Out-Null
  "demo-account=$(Split-Path $demo -Leaf) (under TEMP)"
  $db = Join-Path $demo "demo.sqlite"
  npm run storage:admin -- migrate --provider sqlite --file $db | Out-Null; if ($LASTEXITCODE) { throw "migrate" }
  node docs/demo/v0.4.0/scripts/prepare.mjs $db $day.Substring(0, 4); if ($LASTEXITCODE) { throw "prepare" }
  $env:ERP_SQLITE_FILE = $db; $env:ERP_PORT = "$Port"; $env:ERP_HOST = "127.0.0.1"; $env:ERP_PROFILE = "local"
  $env:AI_PROVIDER = "demo"
  $server = Start-Process node -ArgumentList "packages/infra/src/main.ts" -PassThru -WindowStyle Hidden
  $ready = $false
  foreach ($attempt in 1..20) {
    try { $ready = (Invoke-WebRequest "http://127.0.0.1:$Port/" -UseBasicParsing).StatusCode -eq 200; break } catch { Start-Sleep 1 }
  }
  if (-not $ready) { throw "not ready" }
  Assert-Owner "after start"
  "ready port=$Port pid=$($server.Id) at=$(Get-Date -Format HH:mm:ss)"
  $status = Invoke-RestMethod "http://127.0.0.1:$Port/api/v1/ai/status"
  "ai-status provider=$($status.provider) modes=$($status.modes -join ',')"
  if ($status.provider -ne "demo") { throw "AI provider is not demo: $($status.provider)" }
  Assert-Owner "before seed"
  # Seeds two AP invoices (AP-DEMO, AP-DEMO2); the payment prompt in the capture settles them.
  node docs/demo/v0.4.0/scripts/seed-trade.mjs "http://127.0.0.1:$Port" $day; if ($LASTEXITCODE) { throw "seed failed" }
  Assert-Owner "before order seed"
  # Saves one unposted purchase order, PO-DEMO33 (two lines), for the order interpretation scene.
  node docs/demo/v0.33.0/scripts/seed-order.mjs "http://127.0.0.1:$Port" $day; if ($LASTEXITCODE) { throw "order seed failed" }
  Assert-Owner "before capture"
  if ($SkipCapture) { "capture skipped (dry-run)" }
  else {
    node (Join-Path $PSScriptRoot "capture-v0.33.0.mjs") "http://127.0.0.1:$Port" $Shots
    if ($LASTEXITCODE) { throw "capture failed, exit $LASTEXITCODE" }
    "capture exit 0"
  }
} finally {
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id }
  Start-Sleep 2
  if ($demo -and (Split-Path $demo -Leaf) -like "erp-demo-*" -and (Test-Path $demo)) {
    # The sqlite handle may be released late; retry and record each outcome instead of failing silently.
    foreach ($try in 1..5) {
      try { Remove-Item -Recurse -Force $demo -ErrorAction Stop; "demo-account removed (try $try)"; break }
      catch { "cleanup try $try failed: $($_.Exception.GetType().Name)"; Start-Sleep 2 }
    }
  }
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port still listening" } else { "port $Port released" }
}
