# Demo 证据脚本，按 D446 例外，不属于产品与 CI 代码（v0.23.0；端口由 -Port 给出，不是 4173）
param(
  [Parameter(Mandatory)][string]$Shots,
  [Parameter(Mandatory)][int]$Port,
  [switch]$SkipCapture
)
. {
  $server=$null;$demo=$null;$db=$null;$port=$Port
  try {
  if ($port -eq 4173) { throw "port 4173 is forbidden" }
  $day = [DateTime]::UtcNow.ToString("yyyy-MM-dd")
  $year = $day.Substring(0,4)
  & scripts/demo/assert-web-dist.ps1 -Root (Get-Location).Path; if ($LASTEXITCODE) { throw "web dist check exit $LASTEXITCODE" }
  if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) { throw "port busy" }
  $demo = Join-Path ([IO.Path]::GetTempPath()) ("erp-demo-" + [guid]::NewGuid()); New-Item -ItemType Directory $demo -ErrorAction Stop | Out-Null
  "demo-account-path=$demo"
  $db = Join-Path $demo "demo.sqlite"
  npm run storage:admin -- migrate --provider sqlite --file $db | Out-Null; if ($LASTEXITCODE) { throw "migrate" }
  node docs/demo/v0.23.0/scripts/prepare.mjs $db $year; if ($LASTEXITCODE) { throw "prepare" }
  $env:ERP_SQLITE_FILE=$db;$env:ERP_PORT="$port";$env:ERP_HOST="127.0.0.1";$env:ERP_PROFILE="local"
  $server = Start-Process node -ArgumentList "packages/infra/src/main.ts" -PassThru -WindowStyle Hidden -ErrorAction Stop
  $ready=$false; 1..20|%{ if(-not $ready){ try{$ready=(Invoke-WebRequest "http://127.0.0.1:$port/" -UseBasicParsing -ErrorAction Stop).StatusCode -eq 200}catch{Start-Sleep 1} } }
  if(-not $ready -or $server.HasExited){throw "not ready"}
  $owner=@((Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction Stop).OwningProcess); if($owner.Count -ne 1 -or $owner[0] -ne $server.Id){throw "owner mismatch"}
  "ready port=$port pid=$($server.Id) start=$(Get-Date -Format HH:mm:ss)"
  node docs/demo/v0.4.0/scripts/seed-trade.mjs "http://127.0.0.1:$port" $day; if ($LASTEXITCODE) { throw "seed failed" }
  if ($SkipCapture) { node docs/demo/v0.23.0/scripts/run-demo.mjs "http://127.0.0.1:$port" $Shots $day --no-shots; "dry-run exit $LASTEXITCODE" }
  else { node docs/demo/v0.23.0/scripts/run-demo.mjs "http://127.0.0.1:$port" $Shots $day; "run-demo exit $LASTEXITCODE" }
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
