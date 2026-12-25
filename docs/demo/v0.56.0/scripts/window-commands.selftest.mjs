// Stub test of window-commands.ps1 (D1036 ②): no browser, no app, no server, no port is opened; the stub trees live in %TEMP%.
//   node --test docs/demo/v0.56.0/scripts/window-commands.selftest.mjs   (not collected by Vitest)
// It proves the exit evidence (each step's code in its own raw log and a timed .exit) and that a snapshot loop which exits
// early, never samples, exits non-zero or leaves no receipt fails the window instead of reporting failed=none.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const here = import.meta.dirname;
const SNAPSHOT_STUB = `param([string]$OutFile, [string]$Ports, [string]$StopFile, [int]$IntervalSeconds, [string]$Tool)
$mode = $env:STUB_SNAP
if ($mode -eq "early") { exit 3 }
$header = "snapshot\`ttakenAt\`tkind\`tpid\`tppid\`tdepth\`tname\`tcreated\`tcpuSeconds\`texe\`tcwd\`tcmdline\`tport\`tlocalAddress\`tnote"
if ($mode -eq "tsvdir") { New-Item -ItemType Directory -Path $OutFile | Out-Null }
elseif ($mode -eq "lockfirst") {
  $fs = [IO.File]::Open($OutFile, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
  $b = [Text.Encoding]::UTF8.GetBytes("$header\`n"); $fs.Write($b, 0, $b.Length); Start-Sleep -Seconds 3; $fs.Dispose()
}
elseif ($mode -ne "nofirst") { [IO.File]::WriteAllText($OutFile, "$header\`n") }
if ($mode -eq "late" -or $mode -eq "toolate") { Start-Sleep -Seconds 5 }
if ($mode -ne "nofirst" -and $mode -ne "headeronly" -and $mode -ne "tsvdir") {
  $kind = if ($mode -eq "errorrow") { "error" } else { "listen" }
  $row = { param($port) "1\`tnow\`t$kind\`t1\`t\`t\`t\`t\`t\`t\`t\`t\`t$port\`t\`t" }
  [IO.File]::AppendAllText($OutFile, ((& $row 6798) + "\`n" + (& $row 4173) + "\`n"))
}
if ($mode -eq "dieslate") { Start-Sleep -Seconds 3; exit 2 }
while (-not (Test-Path -LiteralPath $StopFile)) { Start-Sleep -Milliseconds 200 }
if ($mode -eq "norecept") { exit 0 }
$code = if ($mode -eq "bad") { 1 } else { 0 }
[IO.File]::WriteAllText("$OutFile.exit", "exit=$code rows=2 sha256=x started=s ended=e\`n")
exit $code
`;

// The stub runners write a complete account receipt and the runner's own cleanup-evidence.txt beside it, as the real runner does.
// STUB_CLEAN names the fault (keep: account directory left behind; norecept: no receipt; thin: first line only; unbound: no runner evidence file) and STUB_PHASE the phase (dry or slot) it applies to; empty means both.
const RECEIPT_STUB = `$dir = Split-Path $Shots -Parent; New-Item -ItemType Directory -Force $dir | Out-Null
$fault = if (-not $env:STUB_PHASE -or $env:STUB_PHASE -eq $Phase) { $env:STUB_CLEAN } else { "" }
if ($fault -ne 'norecept') {
  $leaf = "erp-demo-" + [guid]::NewGuid()
  if ($fault -eq 'keep') { New-Item -ItemType Directory (Join-Path ([IO.Path]::GetTempPath()) $leaf) | Out-Null }
  $receipt = Join-Path $dir "account-receipt.txt"
  $body = if ($fault -eq 'thin') { "account=$leaf recordedAt=x\`n" } else { "account=$leaf recordedAt=x\`ndemo.sqlite\`t5\`tabc\`nfiles=1\`n" }
  [IO.File]::WriteAllText($receipt, $body)
  if ($fault -ne 'unbound') {
    $sha = (Get-FileHash $receipt -Algorithm SHA256).Hash.ToLowerInvariant()
    $n = @([IO.File]::ReadAllLines($receipt)).Count
    [IO.File]::WriteAllLines((Join-Path $dir "cleanup-evidence.txt"), [string[]]@("helper exit=0", "receipt path=$receipt lines=$n sha256=$sha", "account path=$(Join-Path ([IO.Path]::GetTempPath()) $leaf) exists=$(Test-Path (Join-Path ([IO.Path]::GetTempPath()) $leaf))", "port=0 listening=False"))
  }
}`;
function setup() {
  const root = mkdtempSync(join(tmpdir(), "window-selftest-"));
  const app = join(root, "app");
  const tool = join(root, "tool");
  const scripts = join(tool, "docs", "demo", "v0.56.0", "scripts");
  mkdirSync(app);
  mkdirSync(scripts, { recursive: true });
  mkdirSync(join(tool, "scripts", "slot"), { recursive: true });
  writeFileSync(join(app, "package.json"), JSON.stringify({ name: "stub", version: "0.0.0", scripts: { build: "node -e 0" } }));
  for (const name of ["window-commands.ps1", "run-lib.ps1"]) cpSync(join(here, name), join(scripts, name));
  writeFileSync(join(scripts, "snapshot-loop.ps1"), SNAPSHOT_STUB.replaceAll("\\`", "`"));
  writeFileSync(join(scripts, "run-v0.56.0.ps1"), `param([string]$Shots, [int]$Port)\n$Phase = "dry"\nif ($env:STUB_SNAP -eq 'dieslate') { Start-Sleep -Seconds 6 }\n${RECEIPT_STUB}\nexit 0\n`);
  writeFileSync(join(scripts, "steps-v0.56.0.ps1"), "\n");
  writeFileSync(join(tool, "scripts", "slot", "slot-run.ps1"), `param([string]$OutDir, [string]$StepsFile, [string]$Ports, [string]$BaseRoot)\n$Phase = "slot"; $Shots = Join-Path $OutDir "shots"\n${RECEIPT_STUB}\nexit 0\n`);
  return { root, app, tool, out: join(root, "out") };
}

// The first-sample deadline. A mode that ends the start phase at once (early exit, error row, bad read) or that must see a sample keeps a generous deadline, so a loaded machine (pwsh start-up, another session's Node) cannot fail a good run;
// only the modes that prove "no sample before the deadline" keep the short one (ERP_SELFTEST_SCALE multiplies it). Semantics are unchanged: the deadline is the window-commands.ps1 parameter, not its logic.
const DEADLINE_SCALE = Number(process.env.ERP_SELFTEST_SCALE ?? 1) || 1;
function startSeconds(mode) {
  if (mode === "nofirst" || mode === "headeronly" || mode === "toolate") return Math.round(3 * DEADLINE_SCALE);
  return mode === "lockfirst" || mode === "late" ? 30 : 45;
}

function enter(mode, clean = "", phase = "") {
  const { root, app, tool, out } = setup();
  mkdirSync(join(root, "temp"));
  const result = spawnSync(
    "pwsh",
    ["-NoProfile", "-File", join(tool, "docs", "demo", "v0.56.0", "scripts", "window-commands.ps1"), "-AppRoot", app, "-ToolRoot", tool, "-OutDir", out, "-Port", "6798", "-SnapshotSeconds", "1", "-SnapshotStartSeconds", String(startSeconds(mode))],
    { encoding: "utf8", env: { ...process.env, STUB_SNAP: mode, STUB_CLEAN: clean, STUB_PHASE: phase, TEMP: join(root, "temp"), TMP: join(root, "temp") } },
  );
  return { result, out, root, log: existsSync(join(out, "window.log")) ? readFileSync(join(out, "window.log"), "utf8") : "" };
}

test("a good run records each step's exit in its raw log and a timed .exit", () => {
  const { result, out, root, log } = enter("ok");
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout + log);
    assert.match(log, /failed=none/u);
    assert.match(readFileSync(join(out, "build.log"), "utf8"), /step=build exit=0 at=\d{4}-\d\d-\d\dT[\d:.]+[+-]\d\d:\d\d/u);
    assert.match(readFileSync(join(out, "browser-dry.log"), "utf8"), /step=browser-dry exit=0/u);
    assert.match(readFileSync(join(out, "slot-run.log"), "utf8"), /step=slot-run exit=0/u);
    assert.match(readFileSync(join(out, "slot-run.exit"), "utf8"), /^exit=0 at=\S+\n$/u);
    assert.match(readFileSync(join(out, "evidence-index.txt"), "utf8"), /slot-run\.exit\tmtime=.*\tsha256=[0-9a-f]{64}/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// D1366: Windows PowerShell 5.1 (the host the window may be started from) turns a native command's stderr line into a terminating error under $ErrorActionPreference = "Stop"; the build step is judged by its exit code only.
for (const [name, buildCode, expectedExit, expectedLog] of [
  ["a build that only writes to stderr still passes (exit 0)", "console.error('[PLUGIN_TIMINGS] notice')", 0, /failed=none/u],
  ["a build that writes to stderr and exits 3 fails the window with exit=3", "console.error('boom');process.exit(3)", 3, /failed=build/u],
]) {
  test(name, () => {
    const { root, app, tool, out } = setup();
    mkdirSync(join(root, "temp"));
    try {
      writeFileSync(join(app, "package.json"), JSON.stringify({ name: "stub", version: "0.0.0", scripts: { build: `node -e "${buildCode.replaceAll('"', '\\"')}"` } }));
      const result = spawnSync(
        "powershell",
        ["-NoProfile", "-File", join(tool, "docs", "demo", "v0.56.0", "scripts", "window-commands.ps1"), "-AppRoot", app, "-ToolRoot", tool, "-OutDir", out, "-Port", "6798", "-SnapshotSeconds", "1", "-SnapshotStartSeconds", "45"],
        { encoding: "utf8", env: { ...process.env, STUB_SNAP: "ok", TEMP: join(root, "temp"), TMP: join(root, "temp") } },
      );
      const log = readFileSync(join(out, "window.log"), "utf8");
      assert.match(log, expectedLog, result.stderr + result.stdout + log);
      assert.match(readFileSync(join(out, "build.log"), "utf8"), new RegExp(`step=build exit=${expectedExit} at=`, "u"));
      assert.equal(result.status === 0, expectedExit === 0, result.stderr + result.stdout + log);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
test("a failed CIM node enumeration is recorded as unavailable, not as zero processes", () => {
  const { root, app, tool, out } = setup();
  mkdirSync(join(root, "temp"));
  try {
    const result = spawnSync(
      "pwsh",
      ["-NoProfile", "-File", join(tool, "docs", "demo", "v0.56.0", "scripts", "window-commands.ps1"), "-AppRoot", app, "-ToolRoot", tool, "-OutDir", out, "-Port", "6798", "-SnapshotSeconds", "1", "-SnapshotStartSeconds", "45"],
      { encoding: "utf8", env: { ...process.env, STUB_SNAP: "ok", ERP_SELFTEST_CIM_FAIL: "1", TEMP: join(root, "temp"), TMP: join(root, "temp") } },
    );
    const log = readFileSync(join(out, "window.log"), "utf8");
    assert.equal(result.status, 0, result.stderr + result.stdout + log);
    assert.match(readFileSync(join(out, "node-processes-before.tsv"), "utf8"), /^enumeration=failed selftest: simulated CIM failure\r?\npid\tppid\tstartUtc\r?\n$/u);
    assert.match(readFileSync(join(out, "node-processes-before.exit"), "utf8"), /^exit=1 at=\S+\n$/u);
    assert.match(log, /node processes before step 1: UNAVAILABLE/u);
    assert.doesNotMatch(log, /^node processes before step 1: 0 /mu);
    assert.match(log, /nodeSnapshotBefore=unavailable/u);
    assert.match(readFileSync(join(out, "evidence-index.txt"), "utf8"), /node-processes-before\.exit\tmtime=/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a good CIM node enumeration is marked enumeration=ok", () => {
  const { result, out, root, log } = enter("ok");
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout + log);
    assert.match(readFileSync(join(out, "node-processes-before.tsv"), "utf8"), /^enumeration=ok\r?\npid\tppid\tstartUtc\r?\n/u);
    assert.equal(existsSync(join(out, "node-processes-before.exit")), false);
    assert.match(log, /nodeSnapshotBefore=ok/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

for (const [mode, expected] of [
  ["early", /snapshot did not start: exited=True/u],
  ["nofirst", /snapshot did not start: exited=False firstSample=False/u],
  ["headeronly", /snapshot did not start: exited=False firstSample=False/u],
  ["errorrow", /snapshot did not start: exited=False firstSample=False errorRow=True/u],
  ["toolate", /snapshot did not start: exited=False firstSample=False/u],
  ["bad", /snapshot failed: exit=1/u],
  ["norecept", /snapshot failed: exit=0 receipt=\[\]/u],
]) {
  test(`a snapshot loop failing as "${mode}" fails the window`, () => {
    const { result, out, root, log } = enter(mode);
    try {
      assert.notEqual(result.status, 0, result.stdout + log);
      assert.match(log, expected);
      assert.match(log, /failed=snapshot/u);
      assert.doesNotMatch(log, /failed=none/u);
      if (mode === "headeronly" || mode === "errorrow" || mode === "early" || mode === "nofirst") assert.equal(existsSync(join(out, "browser-dry.log")), false, "the dry run must not start");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}

test("a snapshot loop that ends during the dry run stops the window before the formal run", () => {
  const { result, out, root, log } = enter("dieslate");
  try {
    assert.notEqual(result.status, 0, result.stdout + log);
    assert.match(log, /snapshot loop ended before the formal run: exit=2/u);
    assert.match(log, /failed=snapshot/u);
    assert.equal(existsSync(join(out, "slot-run.log")), false, "the formal run must not start");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a first sample appended after a slow collection but before the deadline passes", () => {
  const { result, root, log } = enter("late");
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout + log);
    assert.match(log, /failed=none/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a first read that hits the exclusive header write is retried, not fatal", () => {
  const { result, out, root, log } = enter("lockfirst");
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout + log);
    assert.match(log, /snapshot\.tsv is locked by the header write; polling again/u);
    assert.match(log, /failed=none/u);
    assert.equal(existsSync(join(out, "browser-dry.log")), true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a read error other than a sharing violation is not retried and is attributed to the snapshot", () => {
  const { result, out, root, log } = enter("tsvdir");
  try {
    assert.notEqual(result.status, 0, result.stdout + log);
    assert.match(log, /snapshot first-sample read failed: UnauthorizedAccessException/u);
    assert.match(log, /failed=snapshot/u);
    assert.equal(existsSync(join(out, "browser-dry.log")), false);
    assert.match(readFileSync(join(out, "snapshot-start.exit"), "utf8"), /^exit=1 at=/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the window re-checks both receipts, the exact accounts and the port, and indexes the evidence", () => {
  const { result, out, root, log } = enter("ok");
  try {
    assert.equal(result.status, 0, result.stderr + result.stdout + log);
    const evidence = readFileSync(join(out, "cleanup-evidence.txt"), "utf8");
    assert.equal((evidence.match(/^(dry|slot) receipt path=.* lines=3 sha256=[0-9a-f]{64}$/gmu) ?? []).length, 2);
    assert.equal((evidence.match(/^(dry|slot) account path=.*erp-demo-.* exists=False$/gmu) ?? []).length, 2);
    assert.equal((evidence.match(/^(dry|slot) runner evidence bound=True /gmu) ?? []).length, 2);
    assert.match(evidence, /^port=6798 listening=False$/mu);
    assert.match(readFileSync(join(out, "evidence-index.txt"), "utf8"), /cleanup-evidence\.txt\tmtime=.*\tsha256=[0-9a-f]{64}/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("an account directory that still exists fails the window even though the runner exited 0", () => {
  const { result, out, root, log } = enter("ok", "keep");
  try {
    assert.notEqual(result.status, 0, result.stdout + log);
    assert.match(readFileSync(join(out, "cleanup-evidence.txt"), "utf8"), /exists=True/u);
    assert.match(log, /failed=cleanup/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a run without its receipts fails the window", () => {
  const { result, out, root, log } = enter("ok", "norecept");
  try {
    assert.notEqual(result.status, 0, result.stdout + log);
    assert.match(readFileSync(join(out, "cleanup-evidence.txt"), "utf8"), /^dry receipt missing /mu);
    assert.match(readFileSync(join(out, "cleanup-evidence.txt"), "utf8"), /^slot receipt missing /mu);
    assert.match(log, /failed=cleanup/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a listener left on the approved port fails the window", async () => {
  const holder = spawn(process.execPath, ["-e", "require('node:http').createServer().listen(6798,()=>console.log('ready'))"], { stdio: ["ignore", "pipe", "ignore"] });
  try {
    await new Promise((resolve) => holder.stdout.once("data", resolve));
    const { result, out, root, log } = enter("ok");
    try {
      assert.notEqual(result.status, 0, result.stdout + log);
      assert.match(readFileSync(join(out, "cleanup-evidence.txt"), "utf8"), /^port=6798 listening=True$/mu);
      assert.match(log, /failed=cleanup/u);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  } finally {
    holder.kill();
  }
});
for (const [name, clean, phase, expected] of [
  ["only the slot receipt is missing", "norecept", "slot", /^slot receipt missing /mu],
  ["only the dry receipt is missing", "norecept", "dry", /^dry receipt missing /mu],
  ["a receipt with only its first line", "thin", "", /^dry receipt incomplete /mu],
  ["a slot receipt whose runner evidence file is missing", "unbound", "slot", /^slot runner evidence bound=False /mu],
]) {
  test(`${name} fails the window`, () => {
    const { result, out, root, log } = enter("ok", clean, phase);
    try {
      assert.notEqual(result.status, 0, result.stdout + log);
      assert.match(readFileSync(join(out, "cleanup-evidence.txt"), "utf8"), expected);
      assert.match(log, /failed=cleanup/u);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}