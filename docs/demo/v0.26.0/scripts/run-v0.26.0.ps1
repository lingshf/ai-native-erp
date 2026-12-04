# v0.26.0 Demo runner (release docs, not product or CI code). Port comes from -Port and must equal the approved slot-run -Ports.
param(
  [Parameter(Mandatory)][string]$Shots,
  [Parameter(Mandatory)][int]$Port,
  [switch]$SkipCapture
)
$ErrorActionPreference = "Stop"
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
  node docs/demo/v0.4.0/scripts/seed-trade.mjs "http://127.0.0.1:$Port" $day; if ($LASTEXITCODE) { throw "seed failed" }
  # Tax seed: every write is preceded by a listener-ownership check, and the result is read back.
  # A TAX-controlled settlement account must not be any tax code's account, so the ledger gets its own (2199).
  $base = "http://127.0.0.1:$Port"
  $json = "application/json; charset=utf-8"
  function Send-Json([string]$Path, [string]$Body) {
    Assert-Owner "before POST $Path"
    Invoke-RestMethod "$base$Path" -Method Post -ContentType $json -Body ([Text.Encoding]::UTF8.GetBytes($Body))
  }
  $null = Send-Json "/api/v1/accounts" ('{"company":"DEFAULT","code":"2199","name":"\u7a0e\u6b3e\u7ed3\u7b97\uff08\u6f14\u793a\uff09","category":"LIABILITY","reportGroup":"taxLiabilities","normalSide":"CREDIT","purpose":"control","controlModule":"TAX","contraOf":null,"manualAllowed":false,"active":true,"revision":0}')
  Assert-Owner "before GET accounts"
  $chart = (Invoke-RestMethod "$base/api/v1/accounts?company=DEFAULT&limit=500").items
  $settle = @($chart | Where-Object { $_.code -eq "2199" })
  if ($settle.Count -ne 1 -or $settle[0].category -ne "LIABILITY" -or $settle[0].controlModule -ne "TAX" -or -not $settle[0].active) { throw "account 2199 read-back mismatch" }
  $pay = @($chart | Where-Object { $_.active -and $_.reportGroup -eq "cash" -and $_.purpose -eq "general" })
  if ($pay.Count -lt 1) { throw "no cash account in the chart" }
  $payCode = $pay[0].code
  $null = Send-Json "/api/v1/tax-settlements/settings" ('{"company":"DEFAULT","settlementAccount":"2199","paymentAccount":"' + $payCode + '"}')
  Assert-Owner "before GET settings"
  $cfg = (Invoke-RestMethod "$base/api/v1/tax-settlements/settings?company=DEFAULT").settings
  if ($cfg.settlementAccount -ne "2199" -or $cfg.paymentAccount -ne $payCode) { throw "tax settings read-back mismatch" }
  "tax-seed ok settlement=2199 payment=$payCode"
  Assert-Owner "before capture"
  if ($SkipCapture) { "capture skipped (dry-run)" }
  else {
    node (Join-Path $PSScriptRoot "capture-v0.26.0.mjs") "http://127.0.0.1:$Port" $Shots
    if ($LASTEXITCODE) { throw "capture failed, exit $LASTEXITCODE" }
    "capture exit 0"
  }
} finally {
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id }
  if ($demo -and (Split-Path $demo -Leaf) -like "erp-demo-*" -and (Test-Path $demo)) { Remove-Item -Recurse -Force $demo }
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { "port still listening" } else { "port $Port released" }
}
