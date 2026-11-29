#Requires -Version 7
# Demo locked-dependency bundle, Demo-machine side (CI-05, D681). Takes the archive and manifest
# that .github/workflows/demo-deps-windows.yml built for this worktree's HEAD, checks them, unpacks
# node_modules and packages/web/dist, rebuilds the workspace links and loads the native module.
# Run it from the tool worktree; -Worktree is the clean target worktree (the app worktree).
#   pwsh -NoProfile -File scripts\demo\fetch-deps.ps1 -Worktree <app> -Run <workflow run id>
#   pwsh -NoProfile -File scripts\demo\fetch-deps.ps1 -Worktree <app> -ArtifactDir <dir with the two files>
# Every failure prints "fetch-deps: FAIL exit=<code> <reason>" first. Exit codes:
#   0 pass
#   2 arguments or preconditions (target not clean, node_modules / dist / staging already present)
#   3 download failed
#   4 manifest does not match (commit, lock hash, platform, arch, ABI, archive hash)
#   5 archive member refused, nothing unpacked; or a reparse point found after unpacking
#   6 workspace link outside node_modules/<name> or pointing outside packages/ (checked before
#     anything is written), or link rebuild / final target assertion failed
#   7 worktree changed (git status not empty, or HEAD moved)
#   8 native module failed to load
param(
  [Parameter(Mandatory)][string]$Worktree,
  [string]$Run,
  [string]$ArtifactDir,
  [string]$Repo = 'lingshf/ai-native-erp'
)
$ErrorActionPreference = 'Stop'

$ExitOk = 0
$ExitPrecondition = 2
$ExitDownload = 3
$ExitManifest = 4
$ExitMember = 5
$ExitLinks = 6
$ExitWorktreeChanged = 7
$ExitNative = 8

$ArchiveName = 'demo-deps.tar.gz'
$ManifestName = 'demo-deps-manifest.json'
$Roots = @('node_modules', 'packages/web/dist')
$AllowedPrefixes = $Roots | ForEach-Object { "$_/" }
# First letter of a `tar -tv` line: "-" regular file, "d" directory. Links, devices and FIFOs
# are refused before anything is written, so unpacking can never write through a link.
$AllowedTypes = @('-', 'd')
$StagingPrefix = '.demo-deps-staging-'
$ManifestChecks = @('commit', 'lockSha256', 'platform', 'arch', 'abi', 'archiveSha256')
# The system bsdtar, not a GNU tar that may come first on PATH.
$Tar = Join-Path $env:SystemRoot 'System32\tar.exe'

$script:StagingDir = $null
$script:DownloadDir = $null

function Write-Step([string]$Line) { Write-Host "fetch-deps: $Line" }

function Stop-Fetch([int]$Code, [string]$Reason) {
  Write-Host "fetch-deps: FAIL exit=$Code $Reason"
  exit $Code
}

function Get-Sha256([string]$Path) {
  $stream = [IO.File]::OpenRead($Path)
  try { [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($stream)).ToLowerInvariant() }
  finally { $stream.Dispose() }
}

function Resolve-Worktree {
  if ([bool]$Run -eq [bool]$ArtifactDir) { Stop-Fetch $ExitPrecondition 'give exactly one of -Run or -ArtifactDir' }
  if ($Run -and $Run -notmatch '^\d+$') { Stop-Fetch $ExitPrecondition "-Run must be a workflow run number: $Run" }
  if ($ArtifactDir -and -not (Test-Path -LiteralPath $ArtifactDir -PathType Container)) {
    Stop-Fetch $ExitPrecondition "-ArtifactDir does not exist: $ArtifactDir"
  }
  if (-not (Test-Path -LiteralPath $Worktree -PathType Container)) { Stop-Fetch $ExitPrecondition "-Worktree does not exist: $Worktree" }
  $path = (Resolve-Path -LiteralPath $Worktree).Path.TrimEnd('\')
  $top = git -C $path rev-parse --show-toplevel 2>$null
  if ($LASTEXITCODE -or -not $top -or [IO.Path]::GetFullPath($top) -ne $path) {
    Stop-Fetch $ExitPrecondition "-Worktree is not the root of a git worktree: $path"
  }
  $path
}

# Refuses to overwrite anything, so a failed or repeated run never mixes two bundles.
function Assert-CleanTarget([string]$Wt) {
  foreach ($root in $Roots) {
    if (Test-Path -LiteralPath (Join-Path $Wt $root)) { Stop-Fetch $ExitPrecondition "$root already exists in $Wt" }
  }
  if (Get-ChildItem -LiteralPath $Wt -Force -Filter "$StagingPrefix*") { Stop-Fetch $ExitPrecondition "leftover $StagingPrefix* in $Wt" }
  $status = git -C $Wt status --porcelain
  if ($LASTEXITCODE -or $status) { Stop-Fetch $ExitPrecondition "worktree is not clean: $($status -join '; ')" }
  $head = git -C $Wt rev-parse HEAD
  Write-Step "worktree=$Wt head=$head"
  $head
}

# Workspace links and their scope directories come from this worktree's lock file, the same
# rule pack-deps.mjs applies to the target lock file.
function Read-LockFile([string]$Wt) {
  $lockPath = Join-Path $Wt 'package-lock.json'
  $packages = (Get-Content -LiteralPath $lockPath -Raw | ConvertFrom-Json -AsHashtable).packages
  $links = @($packages.Keys | Where-Object { $packages[$_].link } | Sort-Object | ForEach-Object {
      [pscustomobject]@{ Path = $_; Resolved = $packages[$_].resolved }
    })
  $scopes = @($links | ForEach-Object { Split-Path $_.Path -Parent } | Where-Object { (Split-Path $_ -Leaf) -like '@*' } |
      ForEach-Object { $_.Replace('\', '/') } | Sort-Object -Unique)
  [pscustomobject]@{ Sha256 = Get-Sha256 $lockPath; Links = $links; Forbidden = @($scopes) + @($links.Path) }
}

function Get-NodeRuntime {
  $json = node -p "JSON.stringify({ platform: process.platform, arch: process.arch, abi: process.versions.modules })"
  if ($LASTEXITCODE) { Stop-Fetch $ExitPrecondition 'node is not available on PATH' }
  $json | ConvertFrom-Json
}

function Get-ArtifactSource([string]$Head) {
  if ($ArtifactDir) { return (Resolve-Path -LiteralPath $ArtifactDir).Path }
  $script:DownloadDir = Join-Path ([IO.Path]::GetTempPath()) "demo-deps-download-$([guid]::NewGuid())"
  gh run download $Run --repo $Repo --name "demo-deps-$Head" --dir $script:DownloadDir
  if ($LASTEXITCODE) { Stop-Fetch $ExitDownload "gh run download $Run (artifact demo-deps-$Head) exited $LASTEXITCODE" }
  $script:DownloadDir
}

function Assert-Manifest([string]$Dir, [string]$Head, $Lock, $Runtime) {
  $archive = Join-Path $Dir $ArchiveName
  $manifestPath = Join-Path $Dir $ManifestName
  foreach ($file in $archive, $manifestPath) {
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) {
      Stop-Fetch ($Run ? $ExitDownload : $ExitPrecondition) "missing $file"
    }
  }
  $manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
  $expected = @{
    commit = $Head; lockSha256 = $Lock.Sha256; platform = $Runtime.platform
    arch = $Runtime.arch; abi = $Runtime.abi; archiveSha256 = Get-Sha256 $archive
  }
  $mismatches = @($ManifestChecks | Where-Object { "$($manifest.$_)" -cne "$($expected[$_])" } |
      ForEach-Object { "$_ manifest=$($manifest.$_) local=$($expected[$_])" })
  if ($mismatches) { Stop-Fetch $ExitManifest "manifest does not match: $($mismatches -join '; ')" }
  Write-Step "manifest ok: $(($ManifestChecks | ForEach-Object { "$_=$($expected[$_])" }) -join ' ')"
  Write-Step "manifest run=$($manifest.workflowRunId) event=$($manifest.event) toolCommit=$($manifest.toolCommit) files=$($manifest.files) bytes=$($manifest.bytes)"
  # D682: paths Windows tar cannot pack (libarchive#3695) are left out at pack time; list them.
  $nonAscii = @($manifest.excludedNonAscii | Where-Object { $_ })
  Write-Step "excluded non-ASCII paths (D682): $($nonAscii.Count)"
  foreach ($path in $nonAscii) { Write-Step "  $path" }
  $archive
}

# Names come from `tar -t` (exact), types from the same line of `tar -tv`.
function Get-ArchiveMember([string]$Archive) {
  $names = @(& $Tar -tzf $Archive)
  if ($LASTEXITCODE) { Stop-Fetch $ExitMember "tar -tzf exited $LASTEXITCODE" }
  $verbose = @(& $Tar -tvzf $Archive)
  if ($LASTEXITCODE) { Stop-Fetch $ExitMember "tar -tvzf exited $LASTEXITCODE" }
  if ($names.Count -ne $verbose.Count) { Stop-Fetch $ExitMember "tar -t listed $($names.Count) members, tar -tv $($verbose.Count)" }
  for ($i = 0; $i -lt $names.Count; $i++) { [pscustomobject]@{ Name = $names[$i]; Type = $verbose[$i].Substring(0, 1) } }
}

function Get-MemberProblem($Member, [string[]]$Forbidden) {
  $name = $Member.Name
  if ($Member.Type -cnotin $AllowedTypes) { return "type '$($Member.Type)' is not a regular file or directory" }
  if ($name -match '^[\\/]') { return 'absolute path' }
  if ($name.Contains(':')) { return 'drive letter or alternate data stream' }
  if (($name -split '[\\/]') -contains '..') { return "'..' segment" }
  if (-not ($AllowedPrefixes | Where-Object { $name.StartsWith($_, [StringComparison]::Ordinal) })) {
    return "outside $($AllowedPrefixes -join ' and ')"
  }
  $path = $name.TrimEnd('/')
  if ($Forbidden | Where-Object { $path -eq $_ -or $path.StartsWith("$_/", [StringComparison]::OrdinalIgnoreCase) }) {
    return 'inside a workspace link'
  }
}

function Assert-ArchiveMember([string]$Archive, [string[]]$Forbidden) {
  $members = @(Get-ArchiveMember $Archive)
  $problems = @($members | ForEach-Object {
      $problem = Get-MemberProblem $_ $Forbidden
      if ($problem) { "$($_.Name): $problem" }
    })
  if ($problems) { Stop-Fetch $ExitMember "archive members refused, nothing unpacked: $($problems -join '; ')" }
  Write-Step "members ok: $($members.Count)"
}

# Unpacks inside the worktree but beside the real paths, so nothing lands in place until the
# unpacked tree has been scanned.
function Expand-ToStaging([string]$Wt, [string]$Archive) {
  $script:StagingDir = Join-Path $Wt "$StagingPrefix$([guid]::NewGuid())"
  New-Item -ItemType Directory -Path $script:StagingDir | Out-Null
  & $Tar -xzf $Archive -C $script:StagingDir
  if ($LASTEXITCODE) { Stop-Fetch $ExitMember "tar -xzf exited $LASTEXITCODE" }
  $reparse = @(Get-ChildItem -LiteralPath $script:StagingDir -Recurse -Force -Attributes ReparsePoint)
  if ($reparse) { Stop-Fetch $ExitMember "reparse points after unpacking: $(($reparse.FullName | Select-Object -First 5) -join '; ')" }
  foreach ($root in $Roots) {
    if (-not (Test-Path -LiteralPath (Join-Path $script:StagingDir $root) -PathType Container)) { Stop-Fetch $ExitMember "archive has no $root" }
  }
}

function Move-FromStaging([string]$Wt) {
  foreach ($root in $Roots) { Move-Item -LiteralPath (Join-Path $script:StagingDir $root) -Destination (Join-Path $Wt $root) }
  Write-Step "moved $($Roots -join ' and ') into $Wt"
}

# npm creates junctions on Windows. Every directory from the worktree down to $Path must be a
# real directory, so a link can neither sit in nor point through a redirected parent.
function Assert-NoReparsePoint([string]$Wt, [string]$Path, [string]$What) {
  for ($dir = $Path; $dir.Length -gt $Wt.Length; $dir = Split-Path $dir -Parent) {
    $item = Get-Item -LiteralPath $dir -Force -ErrorAction SilentlyContinue
    if ($item -and $item.Attributes.HasFlag([IO.FileAttributes]::ReparsePoint)) {
      Stop-Fetch $ExitLinks "$What passes through a reparse point: $dir"
    }
  }
}

# Each lock-file link must sit at node_modules/<name> or node_modules/@scope/<name> of this
# worktree and point to an existing directory under its packages/ (acceptance 4b). Checked
# before anything is written.
function Resolve-WorkspaceLink([string]$Wt, $Links) {
  $packages = Join-Path $Wt 'packages'
  foreach ($link in $Links) {
    $relative = $link.Path.Replace('/', '\')
    $path = [IO.Path]::GetFullPath((Join-Path $Wt $relative))
    if ($link.Path -cnotmatch '^node_modules/(@[^/\\:]+/)?[^/\\:]+$' -or $path -ne (Join-Path $Wt $relative)) {
      Stop-Fetch $ExitLinks "link location is not node_modules/<name> in this worktree: $($link.Path)"
    }
    $target = [IO.Path]::GetFullPath((Join-Path $Wt "$($link.Resolved)"))
    if (-not $target.StartsWith("$packages\", [StringComparison]::OrdinalIgnoreCase)) {
      Stop-Fetch $ExitLinks "link $($link.Path) points outside $packages`: '$($link.Resolved)'"
    }
    if (-not (Test-Path -LiteralPath $target -PathType Container)) { Stop-Fetch $ExitLinks "link target missing: $target" }
    Assert-NoReparsePoint $Wt $target "link target of $($link.Path)"
    [pscustomobject]@{ Path = $link.Path; FullPath = $path; Target = $target }
  }
}

# Creates the checked links, then asserts each junction's final target once more.
function Restore-WorkspaceLink([string]$Wt, $Links) {
  foreach ($link in $Links) {
    $parent = Split-Path $link.FullPath -Parent
    try {
      New-Item -ItemType Directory -Force -Path $parent | Out-Null
      Assert-NoReparsePoint $Wt $parent "location of $($link.Path)"
      New-Item -ItemType Junction -Path $link.FullPath -Target $link.Target | Out-Null
      $actual = (Get-Item -LiteralPath $link.FullPath -Force).ResolveLinkTarget($true).FullName
    } catch { Stop-Fetch $ExitLinks "cannot link $($link.Path): $($_.Exception.Message)" }
    if ($actual -ne $link.Target) { Stop-Fetch $ExitLinks "$($link.Path) resolves to $actual, expected $($link.Target)" }
    Write-Step "link $($link.Path) -> $actual"
  }
}

function Assert-WorktreeUnchanged([string]$Wt, [string]$Head) {
  $status = git -C $Wt status --porcelain
  if ($LASTEXITCODE -or $status) { Stop-Fetch $ExitWorktreeChanged "git status not empty: $($status -join '; ')" }
  $now = git -C $Wt rev-parse HEAD
  if ($now -ne $Head) { Stop-Fetch $ExitWorktreeChanged "HEAD moved from $Head to $now" }
  Write-Step 'git status --porcelain empty, HEAD unchanged'
}

function Test-NativeModule([string]$Wt) {
  $probe = "const p = require.resolve('better-sqlite3'); const D = require('better-sqlite3'); const db = new D(':memory:');" +
    " console.log(JSON.stringify({ path: p, sqlite: db.prepare('select sqlite_version() v').get().v })); db.close();"
  Push-Location -LiteralPath $Wt
  try { $out = node -e $probe 2>&1; $code = $LASTEXITCODE } finally { Pop-Location }
  if ($code) { Stop-Fetch $ExitNative "better-sqlite3 failed to load (node exit $code): $($out -join ' ')" }
  $loaded = $out | ConvertFrom-Json
  if (-not $loaded.path.StartsWith("$Wt\", [StringComparison]::OrdinalIgnoreCase)) {
    Stop-Fetch $ExitNative "better-sqlite3 resolved outside the worktree: $($loaded.path)"
  }
  Write-Step "better-sqlite3 loaded from $($loaded.path), in-memory sqlite $($loaded.sqlite)"
}

function Remove-TempDir {
  foreach ($dir in $script:StagingDir, $script:DownloadDir) {
    if ($dir -and (Test-Path -LiteralPath $dir)) { Remove-Item -LiteralPath $dir -Recurse -Force }
  }
}

try {
  $wt = Resolve-Worktree
  $head = Assert-CleanTarget $wt
  $lock = Read-LockFile $wt
  $links = @(Resolve-WorkspaceLink $wt $lock.Links)
  $runtime = Get-NodeRuntime
  $archive = Assert-Manifest (Get-ArtifactSource $head) $head $lock $runtime
  Assert-ArchiveMember $archive $lock.Forbidden
  Expand-ToStaging $wt $archive
  Move-FromStaging $wt
  Restore-WorkspaceLink $wt $links
  Assert-WorktreeUnchanged $wt $head
  Test-NativeModule $wt
  Write-Step "PASS exit=$ExitOk"
  exit $ExitOk
} finally {
  Remove-TempDir
}
