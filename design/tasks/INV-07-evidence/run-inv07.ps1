# INV-07 evidence script (D446 exception; not product or CI code). Port comes from -Port and must equal the approved slot-run -Ports (R3/4207, D666).
param(
  [Parameter(Mandatory)][string]$Shots,   # per-run output dir named by the caller; capture writes only into it
  [Parameter(Mandatory)][int]$Port,
  [switch]$SkipCapture                    # browserless dry-run: migrate, start, seed, API asserts; no Chrome
)
. {
  $server=$null;$demo=$null;$db=$null;$port=$Port
  try {
  # The invoice page defaults its dates to the UTC day; seed and capture use the same day.
  $day = [DateTime]::UtcNow.ToString("yyyy-MM-dd"); $year = $day.Substring(0,4)
  "day=$day start=$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')"
  & scripts/demo/assert-web-dist.ps1 -Root (Get-Location).Path; if ($LASTEXITCODE) { throw "web dist check exit $LASTEXITCODE" }
  if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { throw "port busy" }
  $demo = Join-Path ([IO.Path]::GetTempPath()) ("erp-demo-" + [guid]::NewGuid()); New-Item -ItemType Directory $demo -ErrorAction Stop | Out-Null
  "demo-account-path=$demo"
  $db = Join-Path $demo "demo.sqlite"
  npm run storage:admin -- migrate --provider sqlite --file $db | Out-Null; if ($LASTEXITCODE) { throw "migrate" }
  node docs/demo/v0.4.0/scripts/prepare.mjs $db $year; if ($LASTEXITCODE) { throw "prepare" }
  $env:ERP_SQLITE_FILE=$db;$env:ERP_PORT="$port";$env:ERP_HOST="127.0.0.1";$env:ERP_PROFILE="local"
  $server = Start-Process node -ArgumentList "packages/infra/src/main.ts" -PassThru -WindowStyle Hidden -ErrorAction Stop
  $ready=$false; 1..20|%{ if(-not $ready){ try{$ready=(Invoke-WebRequest "http://127.0.0.1:$port/" -UseBasicParsing -ErrorAction Stop).StatusCode -eq 200}catch{Start-Sleep 1} } }
  if(-not $ready -or $server.HasExited){throw "not ready"}
  $owner=@((Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction Stop).OwningProcess); if($owner.Count -ne 1 -or $owner[0] -ne $server.Id){throw "owner mismatch"}
  "ready port=$port pid=$($server.Id) at=$(Get-Date -Format HH:mm:ss)"
  foreach ($seed in @("docs/demo/v0.4.0/scripts/seed-trade.mjs", (Join-Path $PSScriptRoot "seed-inv07.mjs"))) {
    $owner=@((Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction Stop).OwningProcess); if($server.HasExited -or $owner.Count -ne 1 -or $owner[0] -ne $server.Id){throw "owner mismatch before $seed"}
    node $seed "http://127.0.0.1:$port" $day; if ($LASTEXITCODE) { throw "seed failed: $seed" }
  }
  $stock=(Invoke-WebRequest "http://127.0.0.1:$port/api/v1/trade/inventory?company=DEFAULT&limit=100" -UseBasicParsing -ErrorAction Stop).Content
  if($stock -notmatch '"STOCK-A"'){ throw "readiness: STOCK-A missing from inventory" }
  "readiness ok: STOCK-A on hand 9 (AP-STOCK 10 in, AR-STOCK 1 out); API rejections asserted by seed-inv07"
  if ($SkipCapture) { "capture skipped (dry-run)" }
  else { node (Join-Path $PSScriptRoot "capture-inv07.mjs") "http://127.0.0.1:$port" $Shots $day; if ($LASTEXITCODE) { throw "capture failed, exit $LASTEXITCODE" }; "capture exit 0" }
  } finally {
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -ErrorAction Stop }
  if ($demo -and (Test-Path $demo)) {
    "inventory-before-delete path=$demo at=$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
    foreach ($f in (Get-ChildItem -LiteralPath $demo -Force -Recurse -File | Sort-Object FullName)) { "inventory file=$($f.FullName) bytes=$($f.Length) sha256=$((Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash)" }
    "inventory-end"
  }
  if ($demo -and (Split-Path $demo -Leaf) -like "erp-demo-*") { Remove-Item -Recurse -Force $demo -ErrorAction Stop }
  if ($port) { if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {"port still listening"} else {"port $port released"} }
  }
}
