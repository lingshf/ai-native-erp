// IMPORT-RSS-01 (D1002): record-only diagnostics for `bench-migration-rehearsal.mjs`.
// Nothing here is gated; the hard budgets and the peak RSS metric stay in the Bench script.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { availableParallelism, cpus, totalmem } from "node:os";
import { getHeapStatistics } from "node:v8";

const MIB = 1024 ** 2;
const PROC_STATUS = "/proc/self/status";
const SAMPLE_INTERVAL_MS = 50;
const MEMORY_FIELDS = ["rss", "heapTotal", "heapUsed", "external", "arrayBuffers"];

export const maxRssMiB = () => process.resourceUsage().maxRSS / 1024;

const inMiB = (usage) =>
  Object.fromEntries(MEMORY_FIELDS.map((field) => [`${field}MiB`, usage[field] / MIB]));

const RSS_KINDS = ["RssAnon", "RssFile", "RssShmem"];

/** Linux split of the current RSS into anonymous (malloc/V8), file-mapped and shared pages. */
function rssKinds() {
  if (!existsSync(PROC_STATUS)) return {};
  const status = readFileSync(PROC_STATUS, "utf8");
  return Object.fromEntries(
    RSS_KINDS.map((kind) => [
      `${kind}MiB`,
      Number(new RegExp(`^${kind}:\\s+(\\d+) kB`, "m").exec(status)?.[1] ?? Number.NaN) / 1024,
    ]),
  );
}

/** Host and V8 facts that can change heap sizing or GC timing (H1); heap limit is raw bytes. */
export function processFacts() {
  return {
    totalMemoryMiB: totalmem() / MIB,
    availableParallelism: availableParallelism(),
    cpuModel: cpus()[0]?.model ?? null,
    heapSizeLimit: getHeapStatistics().heap_size_limit,
    execArgv: process.execArgv,
    nodeOptions: process.env.NODE_OPTIONS ?? null,
  };
}

/** Which workflow ran and which checkout it measured (they differ when `inputs.ref` is set). */
export function revisionFacts(root) {
  const env = process.env;
  return {
    workflowSha: env.GITHUB_SHA ?? null,
    checkoutSha: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
    runId: env.GITHUB_RUN_ID ?? null,
    runAttempt: env.GITHUB_RUN_ATTEMPT ?? null,
    rehearsalAttempt: env.ERP_REHEARSAL_ATTEMPT ?? null,
  };
}

/**
 * Peaks of `process.memoryUsage()` sampled on a timer and whenever `sample()` is called (H2).
 * `phase(label)` also records the current usage and the process peak RSS so far, which shows
 * in which part of the import the peak was reached.
 */
export function memoryProbe() {
  const peaks = Object.fromEntries(MEMORY_FIELDS.map((field) => [field, 0]));
  const phases = [];
  let samples = 0;
  const sample = () => {
    const usage = process.memoryUsage();
    samples++;
    for (const field of MEMORY_FIELDS) peaks[field] = Math.max(peaks[field], usage[field]);
    return usage;
  };
  const timer = setInterval(sample, SAMPLE_INTERVAL_MS);
  timer.unref();
  return {
    sample,
    phase(label) {
      phases.push({ label, maxRssMiB: maxRssMiB(), ...inMiB(sample()), ...rssKinds() });
    },
    stop() {
      clearInterval(timer);
      sample();
      return { intervalMs: SAMPLE_INTERVAL_MS, samples, peaks: inMiB(peaks), phases };
    },
  };
}
