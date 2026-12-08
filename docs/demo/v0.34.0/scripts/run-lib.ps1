# Shared helpers of the v0.34.0 Demo runner (release docs, not product or CI code). Dot-source it; it holds no state of its own.

# Throws "port owner mismatch <when>" unless $Process is alive and the only listener on $Port. A port with no listener counts as a mismatch too.
function Assert-Owner([int]$Port, $Process, [string]$When) {
  $owners = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | ForEach-Object OwningProcess)
  if ($Process.HasExited -or $owners.Count -ne 1 -or $owners[0] -ne $Process.Id) { throw "port owner mismatch $When" }
}

function Get-FileSha256([string]$Path) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try {
    $stream = [IO.File]::OpenRead($Path)
    try { return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace("-", "").ToLowerInvariant() } finally { $stream.Dispose() }
  } finally { $sha.Dispose() }
}

# D1019: writes the receipt of the temporary account (every file: relative path, bytes, SHA-256) before the account is deleted.
# The receipt lives outside the account, next to the shots, so it survives the removal.
function Write-AccountReceipt([string]$Account, [string]$ReceiptFile) {
  $lines = [Collections.Generic.List[string]]::new()
  $lines.Add("account=$(Split-Path $Account -Leaf) recordedAt=$([DateTime]::UtcNow.ToString('o'))")
  $files = @(Get-ChildItem -LiteralPath $Account -Recurse -File -ErrorAction SilentlyContinue | Sort-Object FullName)
  foreach ($file in $files) {
    $relative = $file.FullName.Substring($Account.Length).TrimStart("\")
    $lines.Add("$relative`t$($file.Length)`t$(Get-FileSha256 $file.FullName)")
  }
  $lines.Add("files=$($files.Count)")
  [IO.File]::WriteAllText($ReceiptFile, ($lines -join "`n") + "`n", (New-Object Text.UTF8Encoding $false))
  "account receipt: $($files.Count) files -> $ReceiptFile"
}
