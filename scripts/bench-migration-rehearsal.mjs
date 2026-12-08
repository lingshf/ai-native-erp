// M2-05a migration-chain Bench (D417: fictional ledgers only). Each step runs in a fresh child
// process (`--step NAME WORK_DIR`) so its peak RSS is its own, not the fixture build's.
// Snapshot timing stays in the Windows nightly `bench-legacy-snapshot.mjs` (≤ 60s).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { MILLION_GL_LINES } from "../packages/infra/test/support/legacy-million-fixture.mjs";
import { OPENING_ITEMS, prepareFixture } from "./migration-rehearsal-fixture.mjs";
import { importStep } from "./migration-rehearsal-import.mjs";
import {
  fixedHeapSizeLimit,
  maxRssMiB,
  processFacts,
  revisionFacts,
  storageAdminWorker,
} from "./migration-rehearsal-probe.mjs";
import { storageAdminLaunch } from "./storage-admin-heap.mjs";
import { runStorageAdmin } from "./storage-admin-main.mjs";

const DRY_RUN_BUDGET_SECONDS = 120;
const IMPORT_BUDGET_SECONDS = 600;
const CONFIRM_BUDGET_SECONDS = 120;
const PEAK_RSS_BUDGET_MIB = 512;
/**
 * Known gaps (D434): budgets still reported with their limit but not failing the job.
 * Delete an entry when its gap closes to restore the hard gate.
 */
const KNOWN_GAPS = {};
const STEP_TIMEOUT_MS = 30 * 60 * 1000;
const STEP_OUTPUT_BYTES = 64 * 1024 * 1024;
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = join(root, "artifacts", "ci", "migration-rehearsal.json");
const decisionC = [
  ["--drafts", "import-as-draft"],
  ["--receipts", "archive-only"],
  ["--source-events", "archive-only"],
  ["--transfer-queue", "archive-only"],
  ["--seals", "archive-only"],
  ["--audit", "archive-only"],
].flat();

/** `hard` budgets fail the job unless listed in KNOWN_GAPS; anything else is record-only. */
const steps = [
  {
    name: "dry-run",
    hard: { seconds: DRY_RUN_BUDGET_SECONDS, peakRssMiB: PEAK_RSS_BUDGET_MIB },
    run: dryRunStep,
  },
  {
    name: "import",
    hard: { seconds: IMPORT_BUDGET_SECONDS, peakRssMiB: PEAK_RSS_BUDGET_MIB },
    run: (work) => importStep(paths(work), decisionC),
  },
  { name: "confirm", hard: { seconds: CONFIRM_BUDGET_SECONDS }, run: confirmStep },
  { name: "backup-verify", hard: {}, run: backupVerifyStep },
];

const paths = (work) => ({
  snapshot: join(work, "snapshot"),
  openingItems: join(work, "opening-items.json"),
  target: join(work, "target.sqlite"),
  confirmation: join(work, "confirmation.json"),
  backup: join(work, "target-backup.sqlite"),
});

/** Same CLI code path as `node scripts/storage-admin.mjs`, kept in-process for RSS. */
async function storageAdmin(...args) {
  const lines = { stdout: [], stderr: [] };
  const exitCode = await runStorageAdmin(args, {
    stdout: (line) => lines.stdout.push(line),
    stderr: (line) => lines.stderr.push(line),
  });
  assert.equal(exitCode, 0, lines.stderr.join("\n"));
  return JSON.parse(lines.stdout.join("\n"));
}

async function dryRunStep(work) {
  const plan = await storageAdmin(
    "legacy-import",
    "--snapshot-dir",
    paths(work).snapshot,
    "--dry-run",
    ...decisionC,
  );
  assert.equal(plan.executable, true);
  assert.equal(plan.counts["teaching.lines"].mapped, MILLION_GL_LINES + 2);
  return {};
}

async function confirmStep(work) {
  const { snapshot, target, confirmation } = paths(work);
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(target, { readOnly: true });
  try {
    const report = JSON.parse(db.prepare("SELECT report FROM legacy_reconciliations").get().report);
    writeFileSync(
      confirmation,
      JSON.stringify({ knownDifferencesSha256: report.knownDifferencesSha256 }),
    );
  } finally {
    db.close();
  }
  const confirmed = await storageAdmin(
    "legacy-reconcile",
    "--snapshot-dir",
    snapshot,
    "--target",
    target,
    "--confirm",
    confirmation,
  );
  assert.equal(confirmed.verdict, "pass");
  return {};
}

async function backupVerifyStep(work) {
  const { target, backup } = paths(work);
  await storageAdmin("backup", target, backup);
  await storageAdmin("verify", "--provider", "sqlite", "--file", backup);
  return { recorded: { backupBytes: statSync(backup).size } };
}

async function runStep(name, work) {
  const step = steps.find((candidate) => candidate.name === name);
  const host = processFacts();
  const start = performance.now();
  const { diagnostics = {}, ...result } = await step.run(work);
  const seconds = (performance.now() - start) / 1000;
  const peakRssMiB = maxRssMiB();
  console.log(
    JSON.stringify({
      seconds,
      peakRssMiB,
      ...result,
      diagnostics: { process: host, ...diagnostics },
    }),
  );
}

function spawnStep(step, work) {
  const { execArgv, env } = storageAdminLaunch();
  const child = spawnSync(
    process.execPath,
    [...execArgv, fileURLToPath(import.meta.url), "--step", step.name, work],
    { cwd: root, env, encoding: "utf8", timeout: STEP_TIMEOUT_MS, maxBuffer: STEP_OUTPUT_BYTES },
  );
  assert.ifError(child.error);
  assert.equal(child.status, 0, `${step.name} failed:\n${child.stderr}`);
  const {
    recorded = {},
    diagnostics,
    ...measured
  } = JSON.parse(child.stdout.trim().split("\n").pop());
  console.error(
    `${step.name}: ${measured.seconds.toFixed(1)}s ${measured.peakRssMiB.toFixed(0)} MiB`,
  );
  return {
    step: step.name,
    metrics: labelMetrics(step, { ...measured, ...recorded }),
    diagnostics,
  };
}

function labelMetrics(step, values) {
  const label = (metric, value) => {
    if (!(metric in step.hard)) return { value, gate: "record-only" };
    const limit = step.hard[metric];
    const knownGap = KNOWN_GAPS[`${step.name}.${metric}`];
    if (knownGap) return { value, gate: "known-gap", limit, overBudget: value > limit, knownGap };
    return { value, gate: "hard", limit, exceeded: value > limit };
  };
  return Object.fromEntries(
    Object.entries(values).map(([metric, value]) => [metric, label(metric, value)]),
  );
}

async function main() {
  const work = mkdtempSync(join(tmpdir(), "erp-migration-rehearsal-bench-"));
  const cleanups = [() => rmSync(work, { recursive: true, force: true })];
  try {
    await prepareFixture(paths(work), cleanups);
    const results = steps.map((step) => spawnStep(step, work));
    // D1004: the storage-admin entry gets the fixed limit, and every measured step starts with
    // the same Node flags, NODE_OPTIONS and heap limit as the entry.
    const entryWorker = storageAdminWorker(root);
    assert.equal(entryWorker.heapSizeLimit, fixedHeapSizeLimit());
    for (const { step, diagnostics } of results) {
      const { execArgv, nodeOptions, heapSizeLimit } = diagnostics.process;
      assert.deepEqual({ execArgv, nodeOptions, heapSizeLimit }, entryWorker, step);
    }
    const report = {
      fictional: true,
      glLines: MILLION_GL_LINES,
      openingItems: OPENING_ITEMS,
      environment: { node: process.version, platform: process.platform, arch: process.arch },
      revision: revisionFacts(root),
      launcher: { ...processFacts(), storageAdminWorker: entryWorker },
      steps: results,
    };
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`);
    console.log(JSON.stringify(report));
    const failed = results.filter((result) =>
      Object.values(result.metrics).some((metric) => metric.exceeded),
    );
    if (failed.length)
      throw new Error(`Migration rehearsal exceeded hard budgets: ${JSON.stringify(failed)}`);
  } finally {
    for (const cleanup of cleanups.reverse()) cleanup();
  }
}

const stepIndex = process.argv.indexOf("--step");
if (stepIndex > 0) await runStep(process.argv[stepIndex + 1], process.argv[stepIndex + 2]);
else await main();
