# Shared helpers of the v0.40.0 Demo runner (release docs, not product or CI code). Dot-source it; it holds no state of its own.

# Throws "port owner mismatch <when> listeners=<pids>" unless $Process is alive and the only listener on $Port. The message names the listeners actually seen ("none" when nobody listens), so a takeover by another process can be told apart from an empty port.
function Assert-Owner([int]$Port, $Process, [string]$When) {
  $owners = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | ForEach-Object OwningProcess)
  if ($Process.HasExited -or $owners.Count -ne 1 -or $owners[0] -ne $Process.Id) { throw "port owner mismatch $When listeners=$(if ($owners.Count) { $owners -join "," } else { "none" })" }
}

function Get-FileSha256([string]$Path) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try {
    $stream = [IO.File]::OpenRead($Path)
    try { return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace("-", "").ToLowerInvariant() } finally { $stream.Dispose() }
  } finally { $sha.Dispose() }
}

# D1019: writes the receipt of the temporary account (every file: relative path, bytes, SHA-256) before the account is deleted.
# The receipt lives outside the account, next to the shots, so it survives the removal. Hidden files and directories are enumerated too (-Force), since the removal deletes them as well. Any enumeration, hashing or write error
# throws and the read-back must equal the recorded text, so an incomplete receipt is never accepted and the caller keeps the account.
function Write-AccountReceipt([string]$Account, [string]$ReceiptFile) {
  $lines = [Collections.Generic.List[string]]::new()
  $lines.Add("account=$(Split-Path $Account -Leaf) recordedAt=$([DateTime]::UtcNow.ToString('o'))")
  $files = @(Get-ChildItem -LiteralPath $Account -Recurse -File -Force -ErrorAction Stop | Sort-Object FullName)
  foreach ($file in $files) {
    $relative = $file.FullName.Substring($Account.Length).TrimStart("\")
    $lines.Add("$relative`t$($file.Length)`t$(Get-FileSha256 $file.FullName)")
  }
  $lines.Add("files=$($files.Count)")
  [IO.File]::WriteAllText($ReceiptFile, ($lines -join "`n") + "`n", (New-Object Text.UTF8Encoding $false))
  $expected = ($lines -join "`n") + "`n"
  if ([IO.File]::ReadAllText($ReceiptFile) -ne $expected) { throw "account receipt read-back does not match what was recorded" }
  # A second enumeration (hidden items included) must still see exactly the recorded files, so nothing slipped in or out meanwhile.
  if (@(Get-ChildItem -LiteralPath $Account -Recurse -File -Force -ErrorAction Stop).Count -ne $files.Count) { throw "account changed while the receipt was written" }
  "account receipt: $($files.Count) files -> $ReceiptFile"
}