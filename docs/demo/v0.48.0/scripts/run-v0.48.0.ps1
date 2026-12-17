# v0.48.0 Demo runner (release docs, not product or CI code). Derived from the v0.36.0 runner; needs a D442 slot.
# Port comes from -Port and must equal the approved slot-run -Ports. Never 4173.
# New in v0.37.0: seed-docs also posts the invoices of the AI-23..25 scenes (adjustment source, extra ledger lines); earlier: the account receipt before deletion (D1019), a robust owner check, seed-docs for the AI-14..18 scenes,
# and -StubServer so the guards can be rehearsed against a stub (stub-rehearsal.ps1); the stub replaces only the real-tree steps.
param(
  [Parameter(Mandatory)][string]$Shots,
  [Parameter(Mandatory)][int]$Port,
  [switch]$SkipCapture,
  [string]$StubServer,
  [string]$ReceiptFile = (Join-Path (Split-Path $Shots -Parent) "account-receipt.txt")
)
$ErrorActionPreference = "Stop"
if ($Port -in 4173, 4392, 4393) { throw "port $Port is reserved (4173 the user's ledger, 4392/4393 local demo services); never use it" }
. (Join-Path $PSScriptRoot "run-lib.ps1")
$server = $null; $demo = $null; $receiptOk = $null; $cleanupExit = 0
$apiBase = "http://127.0.0.1:$Port"
if (-not $PSBoundParameters.ContainsKey("ReceiptFile")) { New-Item -ItemType Directory -Force (Split-Path $ReceiptFile -Parent) | Out-Null }  # default receipt folder only (an explicit -ReceiptFile stays as given, rehearsal case E); a failure before the capture still needs the receipt folder (Gate 2 of v0.44.0)
try {
  $day = [DateTime]::UtcNow.ToString("yyyy-MM-dd")
  "day=$day start=$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')"
  if (-not $StubServer) { & scripts/demo/assert-web-dist.ps1 -Root (Get-Location).Path; if ($LASTEXITCODE) { throw "web dist check exit $LASTEXITCODE" } }
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port busy" }
  $demo = Join-Path ([IO.Path]::GetTempPath()) ("erp-demo-" + [guid]::NewGuid()); New-Item -ItemType Directory $demo | Out-Null
  "demo-account=$(Split-Path $demo -Leaf) (under TEMP)"
  $db = Join-Path $demo "demo.sqlite"
  $seedIds = Join-Path $demo "seed-ids.json"
  if ($StubServer) {
    [IO.File]::WriteAllText($db, "stub account", (New-Object Text.UTF8Encoding $false))
    # Hidden items the receipt must not miss: the removal deletes them too (rehearsal case A).
    $hiddenDir = New-Item -ItemType Directory (Join-Path $demo ".hidden-dir"); $hiddenDir.Attributes = "Hidden,Directory"
    [IO.File]::WriteAllText((Join-Path $hiddenDir "inner.txt"), "hidden inner", (New-Object Text.UTF8Encoding $false))
    $hiddenFile = Join-Path $demo "hidden.txt"; [IO.File]::WriteAllText($hiddenFile, "hidden file", (New-Object Text.UTF8Encoding $false)); (Get-Item $hiddenFile).Attributes = "Hidden"
  }
  else {
    npm run storage:admin -- migrate --provider sqlite --file $db | Out-Null; if ($LASTEXITCODE) { throw "migrate" }
    node (Join-Path $PSScriptRoot "prepare.mjs") $db $day.Substring(0, 4); if ($LASTEXITCODE) { throw "prepare" }
  }
  $env:ERP_SQLITE_FILE = $db; $env:ERP_PORT = "$Port"; $env:ERP_HOST = "127.0.0.1"; $env:ERP_PROFILE = "local"
  $env:AI_PROVIDER = "demo"
  $entry = if ($StubServer) { $StubServer } else { "packages/infra/src/main.ts" }
  $server = Start-Process node -ArgumentList $entry -PassThru -WindowStyle Hidden
  $ready = $false
  foreach ($attempt in 1..20) {
    try { $ready = (Invoke-WebRequest "$apiBase/" -UseBasicParsing).StatusCode -eq 200; break } catch { Start-Sleep 1 }
  }
  if (-not $ready) { throw "not ready" }
  Assert-Owner $Port $server "after start"
  "ready port=$Port pid=$($server.Id) at=$(Get-Date -Format HH:mm:ss)"
  $status = Invoke-RestMethod "$apiBase/api/v1/ai/status"
  "ai-status provider=$($status.provider) modes=$($status.modes -join ',')"
  if ($status.provider -ne "demo") { throw "AI provider is not demo: $($status.provider)" }
  Assert-Owner $Port $server "before seed"
  # Two AP invoices (AP-DEMO, AP-DEMO2) and the master data; the payment prompt in the capture settles the invoices.
  node docs/demo/v0.4.0/scripts/seed-trade.mjs $apiBase $day; if ($LASTEXITCODE) { throw "seed failed" }
  Assert-Owner $Port $server "before documents seed"
  # Stock item, stock invoices, order PO-DEMO35 and quote QT-DEMO35 for the AI-14..18 scenes; the ids go to seed-ids.json.
  node (Join-Path $PSScriptRoot "seed-docs.mjs") $apiBase $day $seedIds; if ($LASTEXITCODE) { throw "documents seed failed" }
  Assert-Owner $Port $server "before S65 seed"
  # v0.44.0: the cash-forecast company FC27 and the per-scene fictional bank companies BK*; their ids are merged into seed-ids.json.
  node (Join-Path $PSScriptRoot "seed-s65.mjs") $apiBase $seedIds; if ($LASTEXITCODE) { throw "S65 seed failed" }
  Assert-Owner $Port $server "before S66 seed"
  # v0.44.0 (S66): the per-scene fictional accrual companies ACP*, ACY*, ACB* and ACA*, a deferral schedule and the accrual journal id; merged into seed-ids.json.
  node (Join-Path $PSScriptRoot "seed-s66.mjs") $apiBase $seedIds; if ($LASTEXITCODE) { throw "S66 seed failed" }
  Assert-Owner $Port $server "before capture"
  if ($SkipCapture) { "capture skipped (dry-run)" }
  else {
    node (Join-Path $PSScriptRoot "capture-v0.48.0.mjs") $apiBase $Shots $seedIds
    if ($LASTEXITCODE) { throw "capture failed, exit $LASTEXITCODE" }
    "capture exit 0"
  }
} finally {
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id }
  Start-Sleep 2
  if ($demo -and (Split-Path $demo -Leaf) -like "erp-demo-*" -and (Test-Path -LiteralPath $demo)) {
    # The receipt must be complete before the account is deleted; if it is not, keep the account for disposal and fail (D1131).
    try { Write-AccountReceipt $demo $ReceiptFile; $receiptOk = $true }
    catch { "account receipt FAILED, account kept at ${demo}: $($_.Exception.Message)"; $receiptOk = $false }
  }
  # PROC-12 (template item 29): the shared helper deletes the account (only with a confirmed receipt) and proves the port is released; its last line is "cleanup ok" or "cleanup FAILED: ...".
  $cleanupArgs = @{ Port = "$Port" }
  if ($receiptOk -eq $true) { $cleanupArgs.Demo = $demo; $cleanupArgs.ReceiptFile = $ReceiptFile }
  & scripts/demo/assert-cleanup.ps1 @cleanupArgs
  $cleanupExit = $LASTEXITCODE
  # The three pieces of evidence the plan requires, recorded here and re-checked by window-commands.ps1: the external receipt (lines, SHA-256), the exact account path (exists=False), the port (listening=False). `cleanup ok` alone proves none of them.
  $evidence = [Collections.Generic.List[string]]::new()
  $evidence.Add("helper exit=$cleanupExit")
  if (Test-Path -LiteralPath $ReceiptFile) { $evidence.Add("receipt path=$ReceiptFile lines=$(@([IO.File]::ReadAllLines($ReceiptFile)).Count) sha256=$(Get-FileSha256 $ReceiptFile)") } else { $evidence.Add("receipt missing path=$ReceiptFile") }
  if ($demo) {
    $exists = Test-Path -LiteralPath $demo
    $evidence.Add("account path=$demo exists=$exists")
    if ($exists -and $receiptOk -eq $true -and -not $cleanupExit) { $cleanupExit = 8 }
  }
  $listening = [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
  $evidence.Add("port=$Port listening=$listening")
  if ($listening -and -not $cleanupExit) { $cleanupExit = 8 }
  $evidence | ForEach-Object { "cleanup evidence: $_" }
  $evidenceDir = Split-Path $ReceiptFile -Parent
  if (Test-Path -LiteralPath $evidenceDir) { [IO.File]::WriteAllLines((Join-Path $evidenceDir "cleanup-evidence.txt"), [string[]]$evidence, (New-Object Text.UTF8Encoding $false)) }
}
if ($demo -and $receiptOk -ne $true -and (Test-Path -LiteralPath $demo)) { "account kept without a confirmed receipt: $demo"; exit 1 }
if ($cleanupExit) { exit $cleanupExit }
if (-not (Test-Path -LiteralPath $ReceiptFile)) { "no account receipt was written: $ReceiptFile"; exit 9 }
