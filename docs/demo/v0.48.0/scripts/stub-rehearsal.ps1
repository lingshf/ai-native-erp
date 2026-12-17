# Isolated rehearsal of the v0.48.0 runner against the stub server (D1022 ①; TEMPLATE 9-12). Run before the window, outside it:
#   pwsh -NoProfile -File docs/demo/v0.48.0/scripts/stub-rehearsal.ps1 -Port 4491 -OutDir <dir>
# Cases: A pass; B the port owner changes after the seed (the Assert-Owner rejection branch must fire for real);
# C the stub validates the seeds' writes: its domain rules reject an AR invoice on an expense product, and an event confirm must carry the
#   fingerprint recomputed over the previewed inputs (changed amount/memo/date/company with the old fingerprint -> 409, nothing posted); D the snapshot-loop wrapper keeps exit code and receipt.
# TEMP/TMP are redirected into -OutDir, so the runner's temporary account never touches the real TEMP. No product or real data is read.
param(
  [Parameter(Mandatory)][int]$Port,
  [Parameter(Mandatory)][string]$OutDir
)
$ErrorActionPreference = "Stop"
if ($Port -in 4173, 4392, 4393) { throw "port $Port is reserved (4173 the user's ledger, 4392/4393 local demo services); never use it" }
. (Join-Path $PSScriptRoot "run-lib.ps1")
$scripts = $PSScriptRoot
$repo = (Resolve-Path (Join-Path $scripts "../../../..")).Path
$stub = Join-Path $scripts "stub-server.mjs"
$failures = [Collections.Generic.List[string]]::new()
if ((Test-Path $OutDir) -and @(Get-ChildItem $OutDir -Force).Count) { throw "-OutDir $OutDir is not empty; evidence of an earlier run must not mix into this one, use a new directory" }
New-Item -ItemType Directory $OutDir -Force | Out-Null
$OutDir = (Resolve-Path $OutDir).Path
$isolatedTemp = Join-Path $OutDir "temp"; New-Item -ItemType Directory $isolatedTemp -Force | Out-Null

function Expect([bool]$Condition, [string]$What) {
  if ($Condition) { "  ok   $What" } else { "  FAIL $What"; $failures.Add($What) }
}
# A missing request log is a failure, not an empty log: every case reaches the stub at least with its readiness probe.
function Read-Log([string]$Path) {
  if (-not (Test-Path $Path)) { throw "stub request log missing: $Path" }
  @([IO.File]::ReadAllLines($Path) | Where-Object { $_ } | ForEach-Object { $_ | ConvertFrom-Json })
}

# Runs the runner against the stub with an isolated TEMP; returns its exit code, text output and the stub's request log.
function Invoke-Runner([string]$Name, [hashtable]$Env, [string[]]$ExtraArgs = @()) {
  $dir = Join-Path $OutDir $Name; New-Item -ItemType Directory $dir -Force | Out-Null
  $log = Join-Path $dir "stub-requests.jsonl"
  $saved = @{}
  $Env += @{ TEMP = $isolatedTemp; TMP = $isolatedTemp; STUB_LOG = $log }
  foreach ($key in $Env.Keys) { $saved[$key] = [Environment]::GetEnvironmentVariable($key); [Environment]::SetEnvironmentVariable($key, $Env[$key]) }
  try {
    Push-Location $repo
    $output = & pwsh -NoProfile -File (Join-Path $scripts "run-v0.48.0.ps1") -Shots (Join-Path $dir "shots") -Port $Port -SkipCapture -StubServer $stub @ExtraArgs 2>&1 | ForEach-Object { "$_" }
    $code = $LASTEXITCODE
  } finally {
    Pop-Location
    foreach ($key in $saved.Keys) { [Environment]::SetEnvironmentVariable($key, $saved[$key]) }
  }
  [IO.File]::WriteAllText((Join-Path $dir "runner.log"), ($output -join "`n") + "`n", (New-Object Text.UTF8Encoding $false))
  @{ Code = $code; Output = $output; Requests = Read-Log $log; Dir = $dir; Receipt = (Join-Path $dir "account-receipt.txt") }
}

$guarded = Get-ChildItem $scripts -File | Sort-Object Name | ForEach-Object { "$($_.Name) $(Get-FileSha256 $_.FullName)" }

"== A: pass"
$a = Invoke-Runner "A-pass" @{}
Expect ($a.Code -eq 0) "runner exit 0 (got $($a.Code))"
Expect (Test-Path $a.Receipt) "account receipt written"
$stubAccountBytes = (New-Object Text.UTF8Encoding $false).GetBytes("stub account")
$stubAccountSha = [BitConverter]::ToString([Security.Cryptography.SHA256]::HashData($stubAccountBytes)).Replace("-", "").ToLowerInvariant()
$receiptLines = if (Test-Path $a.Receipt) { @(Get-Content $a.Receipt) } else { @() }
Expect ($receiptLines -contains "demo.sqlite`t$($stubAccountBytes.Length)`t$stubAccountSha") "receipt line for demo.sqlite carries the expected size and SHA-256"
$sha = { param($text) [BitConverter]::ToString([Security.Cryptography.SHA256]::HashData((New-Object Text.UTF8Encoding $false).GetBytes($text))).Replace("-", "").ToLowerInvariant() }
Expect ($receiptLines -contains "hidden.txt`t11`t$(& $sha 'hidden file')") "receipt lists the hidden file with its SHA-256"
Expect ($receiptLines -contains ".hidden-dir\inner.txt`t12`t$(& $sha 'hidden inner')") "receipt lists the file inside the hidden directory with its SHA-256"
Expect ($receiptLines -contains "files=4") "receipt counts exactly the account files (demo.sqlite, seed-ids.json, hidden.txt, .hidden-dir\inner.txt)"
Expect (@($a.Requests | Where-Object write).Count -ge 12) "seed writes reached the stub ($(@($a.Requests | Where-Object write).Count))"
$termsWrites = @($a.Requests | Where-Object { $_.write -and $_.method -eq "POST" -and $_.path -eq "/api/v1/trade/tradeTerms" })
$n30 = @($termsWrites | Where-Object { $_.termsCode -eq "N30" -and $_.allowPartialDiscount -eq $true -and $_.code -eq 200 })
$n10w = @($termsWrites | Where-Object { $_.termsCode -eq "N10W" -and $_.allowPartialDiscount -eq $false -and $_.code -eq 200 })
Expect ($n30.Count -eq 1) "the happy path posts payment terms N30 (allowPartialDiscount true) once, from seed-trade"
Expect ($n10w.Count -eq 1) "the happy path posts payment terms N10W (allowPartialDiscount false) once, from seed-docs (the v0.41.0 seed)"
Expect ($n10w[0].n -gt $n30[0].n) "N10W is written after N30"
$s65 = @($a.Requests | Where-Object { $_.write -and $_.method -eq "POST" })
Expect (@($s65 | Where-Object { $_.path -eq "/api/v1/companies" -and $_.code -eq 201 }).Count -eq 25) "seed-s65 and seed-s66 created 25 fictional companies (FC27, 8 bank scenes x 2 languages, 4 accrual scenes x 2 languages)"
Expect (@($s65 | Where-Object { $_.path -match "/accruals$" -and $_.code -eq 201 }).Count -eq 4) "seed-s66 created 4 accruals (the pending April one and the paired January one, in both languages)"
Expect (@($s65 | Where-Object { $_.path -match "/deferral-schedules$" -and $_.code -eq 201 }).Count -eq 2) "seed-s66 created 2 deferral schedules (one per language)"
Expect (@($s65 | Where-Object { $_.path -match "/bank-accounts$" -and $_.code -eq 201 }).Count -eq 14) "seed-s65 registered 14 bank accounts (every bank scene except the empty 83, in both languages)"
Expect (@($s65 | Where-Object { $_.path -match "/bank-statements$" -and $_.code -eq 201 }).Count -eq 12) "seed-s65 imported 12 March statements (scenes 85-89 and the voided one, in both languages)"
Expect (@($s65 | Where-Object { $_.path -match "/bank-statements/[^/]+/void$" }).Count -eq 2) "seed-s65 voided 2 statements"
Expect ((@($s65 | Where-Object { $_.path -eq "/api/v1/companies" })[0].n) -gt $n10w[0].n) "seed-s65 runs after seed-docs"
Expect (@(Get-ChildItem $isolatedTemp -Directory -Filter "erp-demo-*").Count -eq 0) "temporary account removed"
Expect ($a.Output -contains "cleanup ok") "the helper printed 'cleanup ok'"
Expect ([bool]($a.Output -match "^cleanup evidence: receipt path=.* lines=6 sha256=$(Get-FileSha256 $a.Receipt)$")) "evidence 1: the runner recorded the receipt with 6 lines (header, 4 files, count) and its SHA-256"
Expect ([bool]($a.Output -match "^cleanup evidence: account path=.*erp-demo-.* exists=False$")) "evidence 2: the exact account path no longer exists"
Expect ([bool]($a.Output -match "^cleanup evidence: port=$Port listening=False$")) "evidence 3: the port is free after the run"
Expect ((Get-Content (Join-Path $a.Dir "cleanup-evidence.txt")) -contains "port=$Port listening=False") "cleanup-evidence.txt was left next to the receipt"
Expect (-not ($a.Output -match "demo-account removed")) "no legacy 'demo-account removed' marker: the proof is the helper's result and exit code"

"== B: port owner changes after the 12 seed-trade writes (the runner's non-zero exit comes from the Assert-Owner exception; the helper line shows only that the helper sees the held port, and exit-code propagation is proven by case G)"
$b = Invoke-Runner "B-owner-steal" @{ STUB_STEAL_AFTER = "12"; STUB_HOLDER_STAYS = "1" }
$requests = $b.Requests
$stolenAt = ($requests | Where-Object { $_.write } | Select-Object -Index 11).n
$afterSteal = @($requests | Where-Object { $_.n -gt $stolenAt -and $_.write -and -not $_.holder })
$holderRequests = @($requests | Where-Object holder)
Expect ($b.Code -ne 0) "runner exit non-zero (got $($b.Code))"
$holderPid = [int](Get-Content "$(Join-Path $b.Dir 'stub-requests.jsonl').holder")
Expect ([bool]($b.Output -match "port owner mismatch before documents seed listeners=$holderPid\b")) "exit step is 'port owner mismatch before documents seed' and the listener seen in that same check is the holder pid $holderPid"
Expect (Test-Path "$(Join-Path $b.Dir 'stub-requests.jsonl').ready") "the holder reported it was listening"
Expect ($afterSteal.Count -eq 0) "0 write requests logged by the stub after the steal (got $($afterSteal.Count))"
Expect ($holderRequests.Count -eq 0) "0 requests reached the holder (got $($holderRequests.Count))"
Expect (-not ($b.Output -match "documents seed failed")) "seed-docs never started"
Expect (Test-Path $b.Receipt) "account receipt still written on failure"
Expect ([bool]($b.Output -match "^cleanup FAILED: port $Port listening pids=")) "negative 2: the helper reports the held port (a port held open after the run) and the runner is non-zero"
$holderFile = "$(Join-Path $b.Dir 'stub-requests.jsonl').holder"
if (Test-Path $holderFile) { Stop-Process -Id ([int](Get-Content $holderFile)) -ErrorAction SilentlyContinue }
Start-Sleep 1
Expect (-not (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)) "port $Port free after cleanup"

"== F: nobody listens after the 12 seed-trade writes (fail closed, reported as listeners=none)"
$f = Invoke-Runner "F-no-listener" @{ STUB_EXIT_AFTER = "12" }
Expect ($f.Code -ne 0) "runner exit non-zero (got $($f.Code))"
Expect ([bool]($f.Output -match "port owner mismatch before documents seed listeners=none")) "exit step names an empty port (listeners=none), not a takeover"
Expect (-not (Test-Path "$(Join-Path $f.Dir 'stub-requests.jsonl').holder")) "no holder process was involved"
Expect (-not ($f.Output -match "documents seed failed")) "seed-docs never started"
Expect ((Test-Path $f.Receipt) -and @(Get-ChildItem $isolatedTemp -Directory -Filter "erp-demo-*").Count -eq 0) "receipt written and account removed"

"== E: the receipt cannot be written -> the account is kept and the runner fails"
$e = Invoke-Runner "E-receipt-failure" @{} @("-ReceiptFile", (Join-Path $OutDir "no-such-dir\receipt.txt"))
Expect ($e.Code -ne 0) "runner exit non-zero (got $($e.Code))"
Expect ([bool]($e.Output -match "account receipt FAILED, account kept at")) "failure line names the kept account"
Expect ($e.Code -eq 1) "negative 3: a receipt write failure gives runner exit 1 (got $($e.Code))"
Expect (@($e.Output -like "account kept without a confirmed receipt:*").Count -eq 1 -and $e.Output -contains "cleanup ok" -and [bool]($e.Output -match "^cleanup evidence: receipt missing ")) "the helper was not given -Demo (it only proved the port free) and the runner names the kept account"
$kept = @(Get-ChildItem $isolatedTemp -Directory -Filter "erp-demo-*")
Expect ($kept.Count -eq 1) "the temporary account was not deleted"
$kept | Remove-Item -Recurse -Force

"== G: a file handle (FileAccess.Read + FileShare.Read) keeps the account -> helper exit 3, runner non-zero (negative 1)"
$holdScript = {
  param($temp, $stopFile)
  $deadline = (Get-Date).AddSeconds(120)
  while ((Get-Date) -lt $deadline) {
    $db = Get-ChildItem $temp -Directory -Filter "erp-demo-*" -ErrorAction SilentlyContinue | ForEach-Object { Join-Path $_.FullName "demo.sqlite" } | Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($db) {
      try { $fs = [IO.File]::Open($db, 'Open', 'Read', 'Read'); Set-Content (Join-Path $temp "G-held") $db; break } catch { Start-Sleep -Milliseconds 100 }
    } else { Start-Sleep -Milliseconds 100 }
  }
  while (-not (Test-Path $stopFile) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 200 }
  if ($fs) { $fs.Dispose() }
}
$gStop = Join-Path $OutDir "G-stop"; Remove-Item $gStop -ErrorAction SilentlyContinue
$holder = Start-Job -ScriptBlock $holdScript -ArgumentList $isolatedTemp, $gStop
$g = Invoke-Runner "G-held-handle" @{}
$gHeld = Test-Path (Join-Path $isolatedTemp "G-held")
New-Item $gStop -ItemType File | Out-Null; Wait-Job $holder -Timeout 30 | Out-Null; Remove-Job $holder -Force
Expect $gHeld "the handle was really held on demo.sqlite during the run"
Expect ($g.Code -eq 3) "runner exit 3 from the helper (got $($g.Code))"
Expect ([bool]($g.Output -match "^cleanup FAILED: account kept ")) "the helper's result line says the account was kept"
Expect (Test-Path $g.Receipt) "the receipt was confirmed (the read-share handle does not block hashing)"
Expect ([bool]($g.Output -match "^cleanup evidence: account path=.* exists=True$")) "evidence 2 records the kept account as exists=True"
Get-ChildItem $isolatedTemp -Directory -Filter "erp-demo-*" | Remove-Item -Recurse -Force
Remove-Item (Join-Path $isolatedTemp "G-held") -ErrorAction SilentlyContinue

"== C: the stub validates the seeds' writes (TEMPLATE 11): positive and negative requests"
$c = Invoke-Runner "C-domain-rule" @{}
$env:ERP_PORT = "$Port"; $env:STUB_LOG = Join-Path $OutDir "C-direct.jsonl"
$direct = Start-Process node -ArgumentList $stub -PassThru -WindowStyle Hidden
try {
  foreach ($attempt in 1..20) { try { Invoke-WebRequest "http://127.0.0.1:$Port/" -UseBasicParsing | Out-Null; break } catch { Start-Sleep 1 } }
  $post = { param($path, $body) try { (Invoke-WebRequest "http://127.0.0.1:$Port$path" -Method Post -ContentType "application/json" -Body ($body | ConvertTo-Json -Depth 8) -UseBasicParsing).StatusCode } catch { [int]$_.Exception.Response.StatusCode } }
  $with = { param($base, $changes) $copy = $base.Clone(); foreach ($key in $changes.Keys) { $copy[$key] = $changes[$key] }; $copy }
  $master = { param($kind, $code, $data) & $post "/api/v1/trade/$kind" @{ code = $code; data = $data } }
  $line = @{ lineId = "L1"; product = "EXPENSE"; taxCode = "VAT"; quantity = "1"; unitPrice = "10" }
  $quote = @{ quoteId = "Q1"; party = "P1"; quoteDate = "2026-12-07"; validUntil = "2027-01-06"; lines = @(& $with $line @{ product = "SERVICE" }) }
  $order = @{ orderId = "O1"; side = "AP"; party = "P1"; orderDate = "2026-12-07"; lines = @($line) }
  Expect ((& $master "taxCode" "VAT" @{}) -eq 200) "a tax code is accepted"
  Expect ((& $master "tradeParty" "P1" @{}) -eq 200) "a partner is accepted"
  Expect ((& $master "tradeProduct" "EXPENSE" @{ type = "expense"; expenseAccount = "5000" }) -eq 200) "an expense product is accepted"
  Expect ((& $master "tradeProduct" "SERVICE" @{ type = "service"; revenueAccount = "4000" }) -eq 200) "a service product is accepted"
  Expect ((& $master "tradeProduct" "STOCK" @{ type = "stock"; revenueAccount = "4000"; inventoryAccount = "1310"; cogsAccount = "5000"; shrinkageAccount = "5000"; overageAccount = "4000" }) -eq 200) "a stock product with the five accounts is accepted"
  Expect ((& $post "/api/v1/trade/orders" $order) -eq 200) "a valid order is accepted"
  Expect ((& $post "/api/v1/trade/quotes" $quote) -eq 200) "a valid quote is accepted"
  $status = & $post "/api/v1/trade/invoices/preview" @{ documentId = "D1"; side = "AR"; party = "P1"; accountingDate = "2026-12-07"; externalInvoice = "X"; lines = @($line) }
  Expect ($status -eq 400) "AR invoice on EXPENSE answers 400 (got $status)"
  Expect ((& $master "tradeProduct" "STOCK2" @{ type = "stock"; revenueAccount = "4000"; inventoryAccount = "1310"; cogsAccount = "5000" }) -eq 400) "a stock product without shrinkage/overage accounts answers 400"
  Expect ((& $post "/api/v1/trade/quotes" (& $with $quote @{ lines = @($line) })) -eq 400) "a quote line on an expense product answers 400"
  Expect ((& $post "/api/v1/trade/quotes" (& $with $quote @{ party = "NOBODY" })) -eq 400) "a quote for an unknown partner answers 400"
  Expect ((& $post "/api/v1/trade/quotes" (& $with $quote @{ validUntil = "2026-12-01" })) -eq 400) "a quote valid until before its date answers 400"
  Expect ((& $post "/api/v1/trade/orders" (& $with $order @{ lines = @(& $with $line @{ taxCode = "NOPE" }) })) -eq 400) "an order line with an unknown tax code answers 400"
  Expect ((& $post "/api/v1/trade/orders" (& $with $order @{ orderId = "PO-demo35" })) -eq 400) "an order id with lowercase letters answers 400 (the real API takes company-code ids; the first v0.36.0 window attempt failed on PO-demo35)"
  Expect ((& $post "/api/v1/trade/orders" @{ side = "AP"; party = "P1"; orderDate = "2026-12-07"; lines = @($line) }) -eq 400) "an order without its id answers 400"
  Expect ((& $post "/api/v1/trade/invoices" @{ command = @{ documentId = "D1" }; fingerprint = ("f" * 64); confirmation = "POST" }) -eq 400) "posting an invoice that was never previewed answers 400"
  # v0.39.0 seeds: services, posting rules, events, currencies, rates (contracts in core/contracts/business-events.ts and fx.ts).
  $rest = { param($path, $body) Invoke-RestMethod "http://127.0.0.1:$Port$path" -Method Post -ContentType "application/json" -Body ($body | ConvertTo-Json -Depth 8) }
  $service = @{ code = "SVC-DEMO"; name = "demo"; group = "G"; active = $true; revision = 0; dimensions = @{} }
  $rule = { param($code, $meaning, $account) @{ company = "DEFAULT"; value = @{ code = $code; revision = 0; active = $true; direction = "receive"; meaning = $meaning; objectScope = "all"; objectCode = "*"; partyScope = "all"; partyCode = "*"; account = $account; dimensions = @{}; from = "2026-01-01"; to = "2026-12-31" } } }
  $event = @{ id = "7b0f3f0e-6a1f-4d2a-9d3e-0c1a2b3c4d5e"; date = "2026-01-15"; sourceRef = "AI26-DEMO"; memo = "demo"; operation = "cash_service"; direction = "receive"; service = "SVC-DEMO"; party = $null; currency = "CNY"; amount = "1000.00"; dimensions = @{} }
  Expect ((& $post "/api/v1/services" @{ company = "DEFAULT"; value = (& $with $service @{ name = "" }) }) -eq 400) "a service without a name answers 400"
  Expect ((& $post "/api/v1/services" @{ company = "DEFAULT"; value = $service }) -eq 200) "a service is accepted"
  Expect ((& $post "/api/v1/events/preview" @{ company = "DEFAULT"; event = $event }) -eq 400) "an event before any posting rule answers 400 (rules.cash missing)"
  Expect ((& $post "/api/v1/posting-rules" (& $rule "R-CASH" "cash" "100")) -eq 400) "a posting rule with a 3-digit account answers 400"
  Expect ((& $post "/api/v1/posting-rules" (& $rule "R-CASH" "cash" "1000")) -eq 200) "the cash posting rule is accepted"
  Expect ((& $post "/api/v1/events/preview" @{ company = "DEFAULT"; event = $event }) -eq 400) "an event with only the cash rule still answers 400 (rules.offset missing)"
  Expect ((& $post "/api/v1/posting-rules" (& $rule "R-OFFSET" "offset" "4000")) -eq 200) "the offset posting rule is accepted"
  Expect ((& $post "/api/v1/events/preview" @{ company = "DEFAULT"; event = (& $with $event @{ service = "NOSVC" }) }) -eq 404) "an event on an unknown service answers 404"
  Expect ((& $post "/api/v1/events/preview" @{ company = "DEFAULT"; event = (& $with $event @{ amount = "" }) }) -eq 400) "an event without an amount answers 400"
  $previewed = & $rest "/api/v1/events/preview" @{ company = "DEFAULT"; event = $event }
  Expect ($previewed.fingerprint -match "^[a-f0-9]{64}$") "an event with both rules is previewed with a fingerprint"
  $key = "11111111-2222-4333-8444-555555555555"
  Expect ((& $post "/api/v1/events/confirm" @{ company = "DEFAULT"; event = $event; fingerprint = ("a" * 64); idempotencyKey = $key; confirmation = "POST" }) -eq 409) "confirming with another fingerprint answers 409"
  Expect ((& $post "/api/v1/events/confirm" @{ company = "DEFAULT"; event = $event; fingerprint = $previewed.fingerprint; idempotencyKey = $key; confirmation = "NO" }) -eq 400) "confirming without the POST word answers 400"
  $confirm = { param($changes) & $post "/api/v1/events/confirm" (& $with @{ company = "DEFAULT"; event = $event; fingerprint = $previewed.fingerprint; idempotencyKey = $key; confirmation = "POST" } $changes) }
  $posted = { @(Get-Content $env:STUB_LOG | ForEach-Object { $_ | ConvertFrom-Json } | Where-Object { $_.path -eq "/api/v1/events/confirm" -and $_.code -eq 200 }).Count }
  Expect ((& $confirm @{ event = (& $with $event @{ amount = "2000.00" }) }) -eq 409) "confirming a changed amount with the old fingerprint answers 409"
  Expect ((& $confirm @{ event = (& $with $event @{ memo = "changed" }) }) -eq 409) "confirming a changed memo with the old fingerprint answers 409"
  Expect ((& $confirm @{ event = (& $with $event @{ date = "2026-01-16" }) }) -eq 409) "confirming a changed date with the old fingerprint answers 409"
  Expect ((& $confirm @{ company = "OTHER" }) -eq 409) "confirming under another company with the old fingerprint answers 409"
  Expect ((& $posted) -eq 0) "none of the rejected confirmations posted (no 200 on /events/confirm in the request log)"
  $reordered = [ordered]@{}
  foreach ($name in ($event.Keys | Sort-Object -Descending)) { $reordered[$name] = $event[$name] }
  Expect ((& $confirm @{ event = $reordered }) -eq 200) "the previewed event is confirmed with its fields in another order (equal object, same fingerprint)"
  Expect ((& $posted) -eq 1) "exactly one confirmation posted"
  $rate = @{ type = "spot"; currency = "JPY"; validFrom = "2026-03-10"; rate = "5.00"; factor = 100; note = "" }
  Expect ((& $post "/api/v1/companies/DEFAULT/fx-rates" $rate) -eq 400) "a rate for an unregistered currency answers 400 (currencyUnknown)"
  Expect ((& $post "/api/v1/companies/DEFAULT/currencies" @{ code = "JPY"; scale = 9 }) -eq 400) "a currency with scale 9 answers 400"
  Expect ((& $post "/api/v1/companies/DEFAULT/currencies" @{ code = "JPY"; scale = 0 }) -eq 201) "a currency is registered (201)"
  Expect ((& $post "/api/v1/companies/DEFAULT/fx-rates" (& $with $rate @{ factor = 7 })) -eq 400) "a rate with factor 7 answers 400"
  Expect ((& $post "/api/v1/companies/DEFAULT/fx-rates" $rate) -eq 201) "the first rate version is accepted (201)"
  $second = & $rest "/api/v1/companies/DEFAULT/fx-rates" (& $with $rate @{ rate = "5.10" })
  Expect ($second.version -eq 2 -and $second.rate -eq "5.10000000") "the correction of the same day becomes version 2 with 8 decimals"
  Expect ((& $post "/api/v1/trade/unknownThing" @{}) -eq 404) "a write route the seeds do not use answers 404"
} finally { Stop-Process -Id $direct.Id -ErrorAction SilentlyContinue; Remove-Item Env:ERP_PORT, Env:STUB_LOG -ErrorAction SilentlyContinue }
Expect ($c.Code -eq 0) "the seeds use only allowed product roles (runner exit $($c.Code))"

"== D: snapshot-loop wrapper keeps the exit code and the receipt"
$snap = Join-Path $OutDir "D-snapshots.tsv"; $stop = Join-Path $OutDir "D-stop"
Remove-Item $snap, "$snap.exit", $stop -ErrorAction SilentlyContinue
$loop = Start-Process pwsh -ArgumentList "-NoProfile", "-File", (Join-Path $scripts "snapshot-loop.ps1"), "-OutFile", $snap, "-Ports", "$Port", "-StopFile", $stop, "-IntervalSeconds", "1" -PassThru -WindowStyle Hidden
Start-Sleep 4; New-Item $stop -ItemType File | Out-Null
$loop.WaitForExit(30000) | Out-Null
$receipt = if (Test-Path "$snap.exit") { Get-Content "$snap.exit" } else { "" }
Expect ($loop.ExitCode -eq 0) "wrapper exit 0 (got $($loop.ExitCode))"
Expect ($receipt -match "^exit=0 rows=\d+") "receipt records exit=0 and the row count: $receipt"
Expect ((Test-Path $snap) -and $receipt -match (Get-FileSha256 $snap)) "receipt SHA-256 matches the TSV"

"== guarded files unchanged"
$guardedAfter = Get-ChildItem $scripts -File | Sort-Object Name | ForEach-Object { "$($_.Name) $(Get-FileSha256 $_.FullName)" }
Expect (($guarded -join "`n") -eq ($guardedAfter -join "`n")) "the v0.48.0 scripts have the same SHA-256 before and after"
Expect (@(Get-ChildItem ([IO.Path]::GetTempPath()) -Directory -Filter "erp-demo-*" -ErrorAction SilentlyContinue | Where-Object { $_.CreationTime -gt (Get-Date).AddMinutes(-30) }).Count -eq 0) "no erp-demo-* directory in the real TEMP"

if ($failures.Count) { "REHEARSAL FAILED: $($failures.Count) check(s)"; exit 1 }
"REHEARSAL PASSED"
