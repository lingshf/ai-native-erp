// PERF-AGE AC7 (D871 ⑤, D874): write overhead of the month-end cache triggers, base build first,
// then head, in the same run. Gate: head ≤ base × 1.1 + 50 ms for invoice posting over HTTP
// (`trade-http.ts`, median of its three repetitions' p95, read from each root's own
// `artifacts/ci/trade.json`), settlement confirmation (`trade-settlement.ts`) and action
// confirmation (`trade-adjustments.ts`), both at the service layer and run here, each root in its
// own child process. Action confirmations are judged on the mean of all samples, checkpoint stalls
// included, because a 24-sample p95 depends on where WAL checkpoints land (D874 ⑤); their p95 is
// still recorded. AI-13 AC9 (D906) adds the settlement preview (`previewSettlement`, p95) to the
// same gate. Without `ERP_BENCH_BASE_ROOT` the comparison is recorded as skipped.
//   ERP_BENCH_BASE_ROOT=DIR node packages/infra/bench/trade-write-overhead.ts OUTPUT.json
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

type Statistic = "p95" | "mean";
type Sample = { name: string; statistic: Statistic; valueMs: number; p95Ms: number };
type Scenario = { side: string; kind: string; p95Ms: number; rawMs: number[] };

const headRoot = fileURLToPath(new URL("../../../", import.meta.url));
const invoiceScenarios = ["ap-invoice-confirm-100", "ar-invoice-confirm-100"];
const serviceBenches: { script: string; kinds: string[]; statistic: Statistic }[] = [
  { script: "trade-settlement.ts", kinds: ["preview", "confirm"], statistic: "p95" },
  { script: "trade-adjustments.ts", kinds: ["advance", "cancel"], statistic: "mean" },
];

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

async function invoicePosting(root: string): Promise<Sample[]> {
  const summary = JSON.parse(await readFile(join(root, "artifacts", "ci", "trade.json"), "utf8"));
  const runs = summary.runs as { scenarios: Sample[] }[];
  assert.ok(runs.length > 0, `No trade-http runs under ${root}`);
  return invoiceScenarios.map((name) => {
    const p95s = runs.map((run) => run.scenarios.find((scenario) => scenario.name === name)?.p95Ms);
    assert.ok(
      p95s.every((value) => value !== undefined),
      `Missing ${name} under ${root}`,
    );
    const p95Ms = median(p95s as number[]);
    return { name, statistic: "p95" as const, valueMs: p95Ms, p95Ms };
  });
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

function serviceWrites(root: string): Sample[] {
  return serviceBenches.flatMap(({ script, kinds, statistic }) => {
    const stdout = execFileSync(process.execPath, [join("packages", "infra", "bench", script)], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    });
    const line = stdout.trim().split("\n").at(-1) ?? "";
    const scenarios = JSON.parse(line).scenarios as Scenario[];
    return scenarios
      .filter((scenario) => kinds.includes(scenario.kind))
      .map((scenario) => ({
        name: `${script.replace(".ts", "")}-${scenario.side}-${scenario.kind}`.toLowerCase(),
        statistic,
        valueMs: statistic === "mean" ? mean(scenario.rawMs) : scenario.p95Ms,
        p95Ms: scenario.p95Ms,
      }));
  });
}

async function measure(root: string) {
  return [...(await invoicePosting(root)), ...serviceWrites(root)];
}

const revision = (root: string) =>
  execFileSync("git", ["-C", root, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();

export async function tradeWriteOverhead(baseRoot: string) {
  const base = await measure(baseRoot);
  const head = await measure(headRoot);
  const checks = head.map(({ name, statistic, valueMs, p95Ms }) => {
    const baseSample = base.find((sample) => sample.name === name);
    assert.ok(baseSample, `No base sample for ${name}`);
    const limitMs = baseSample.valueMs * 1.1 + 50;
    return {
      name,
      statistic,
      baseMs: Number(baseSample.valueMs.toFixed(2)),
      headMs: Number(valueMs.toFixed(2)),
      limitMs: Number(limitMs.toFixed(2)),
      baseP95Ms: baseSample.p95Ms,
      headP95Ms: p95Ms,
      pass: valueMs <= limitMs,
    };
  });
  return {
    kind: "perf-age-write-overhead-relative",
    revisions: { head: revision(headRoot), base: revision(baseRoot) },
    checks,
    pass: checks.every((check) => check.pass),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const output = process.argv[2];
  if (!output)
    throw new Error("Usage: node packages/infra/bench/trade-write-overhead.ts OUTPUT.json");
  const baseRoot = process.env.ERP_BENCH_BASE_ROOT;
  const result = baseRoot
    ? await tradeWriteOverhead(resolve(baseRoot))
    : { kind: "perf-age-write-overhead-relative", skipped: "no base build given", pass: true };
  const expectedBase = process.env.ERP_BENCH_BASELINE_SHA;
  if (expectedBase && "revisions" in result)
    assert.equal(result.revisions.base, expectedBase, "base build revision");
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result));
  if (!result.pass) throw new Error("PERF-AGE write overhead gate failed");
}
