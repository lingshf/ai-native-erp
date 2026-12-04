// PERF-AGE write-overhead ABAB pair on one Linux runner (D873 ①②, D874 ⑤, D882): base segment,
// then head segment, each `trade-http.ts` followed by three rounds of `trade-settlement.ts` and
// `trade-adjustments.ts` in one process tree. Whole-machine CPU is sampled every second from
// `/proc/stat`; the segment's own process tree (read from `/proc/<pid>/stat`, reaped children
// included through `cutime`/`cstime`) is subtracted. A segment is valid when the remaining CPU
// averages ≤ 30% with no sample above 60%; one invalid segment voids the pair.
//   ERP_ABAB_BASE_ROOT=DIR ERP_ABAB_HEAD_ROOT=DIR node packages/infra/bench/abab-pair.ts PAIR OUTDIR
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { appendFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

export type Segment = {
  label: string;
  root: string;
  start: string;
  durationSec: number;
  exitCode: number | null;
  samples: number;
  otherMeanPct: number;
  otherMaxPct: number;
  valid: boolean;
};

const otherMeanLimitPct = 30;
const otherMaxLimitPct = 60;

function machineTicks() {
  const fields = readFileSync("/proc/stat", "utf8").split("\n")[0].trim().split(/\s+/).slice(1, 9);
  const [user, nice, system, idle, iowait, irq, softirq, steal] = fields.map(Number);
  const total = user + nice + system + idle + iowait + irq + softirq + steal;
  return { total, busy: total - idle - iowait };
}

function processTable() {
  const table: { pid: number; ppid: number; ticks: number }[] = [];
  for (const entry of readdirSync("/proc")) {
    if (!/^\d+$/.test(entry)) continue;
    try {
      const stat = readFileSync(`/proc/${entry}/stat`, "utf8");
      const rest = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
      const ticks = Number(rest[11]) + Number(rest[12]) + Number(rest[13]) + Number(rest[14]);
      table.push({ pid: Number(entry), ppid: Number(rest[1]), ticks });
    } catch {
      // The process exited between listing and reading; its time is in its parent's cutime.
    }
  }
  return table;
}

function treeTicks(rootPid: number) {
  const table = processTable();
  const members = new Set([rootPid]);
  for (let grown = true; grown; ) {
    grown = false;
    for (const row of table) {
      if (!members.has(row.pid) && members.has(row.ppid)) {
        members.add(row.pid);
        grown = true;
      }
    }
  }
  return table.filter((row) => members.has(row.pid)).reduce((sum, row) => sum + row.ticks, 0);
}

function segmentCommand(out: string, label: string) {
  const file = (suffix: string) => `"${join(out, `${label}-${suffix}.txt`)}"`;
  const bench = (script: string) => `node packages/infra/bench/${script}`;
  const rounds = [1, 2, 3].map(
    () =>
      `${bench("trade-settlement.ts")} >> ${file("settlement")} 2>> ${file("stderr")}; ` +
      `${bench("trade-adjustments.ts")} >> ${file("adjustments")} 2>> ${file("stderr")}`,
  );
  return [`${bench("trade-http.ts")} > ${file("stdout")} 2> ${file("stderr")}`, ...rounds].join(
    "; ",
  );
}

async function runSegment(out: string, label: string, root: string): Promise<Segment> {
  const csv = join(out, "cpu-samples.csv");
  const start = new Date();
  const child = spawn("sh", ["-c", segmentCommand(out, label)], { cwd: root, stdio: "inherit" });
  let exitCode: number | null | undefined;
  child.on("exit", (code) => {
    exitCode = code;
  });
  assert.ok(child.pid, `Could not start the ${label} segment`);
  const others: number[] = [];
  let machine = machineTicks();
  let tree = treeTicks(child.pid);
  while (exitCode === undefined) {
    await sleep(1000);
    if (exitCode !== undefined) break;
    const nextMachine = machineTicks();
    const nextTree = treeTicks(child.pid);
    const elapsed = nextMachine.total - machine.total;
    const totalPct = (100 * (nextMachine.busy - machine.busy)) / elapsed;
    const benchPct = Math.min(totalPct, Math.max(0, (100 * (nextTree - tree)) / elapsed));
    const otherPct = Math.max(0, totalPct - benchPct);
    others.push(otherPct);
    const row = [label, new Date().toISOString(), totalPct, benchPct, otherPct];
    appendFileSync(
      csv,
      `${row.map((value) => (typeof value === "number" ? value.toFixed(1) : value)).join(",")}\n`,
    );
    machine = nextMachine;
    tree = nextTree;
  }
  const otherMeanPct = others.reduce((sum, value) => sum + value, 0) / Math.max(1, others.length);
  const otherMaxPct = Math.max(0, ...others);
  return {
    label,
    root,
    start: start.toISOString(),
    durationSec: Math.round((Date.now() - start.getTime()) / 1000),
    exitCode: exitCode ?? null,
    samples: others.length,
    otherMeanPct: Number(otherMeanPct.toFixed(1)),
    otherMaxPct: Number(otherMaxPct.toFixed(1)),
    valid:
      others.length > 0 && otherMeanPct <= otherMeanLimitPct && otherMaxPct <= otherMaxLimitPct,
  };
}

async function main() {
  const [pair, outArgument] = process.argv.slice(2);
  assert.match(pair ?? "", /^\d+$/, "Usage: abab-pair.ts PAIR OUTDIR");
  const { ERP_ABAB_BASE_ROOT: base, ERP_ABAB_HEAD_ROOT: head } = process.env;
  assert.ok(base && head, "ERP_ABAB_BASE_ROOT and ERP_ABAB_HEAD_ROOT are required");
  const roots = { base, head };
  const out = resolve(outArgument ?? `artifacts/ci/abab/pair-${pair}`);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "cpu-samples.csv"), "segment,time,totalPct,benchTreePct,otherPct\n");
  const segments: Segment[] = [];
  for (const side of ["base", "head"] as const) {
    segments.push(await runSegment(out, `${pair}-${side}`, resolve(roots[side])));
  }
  const result = {
    pair: Number(pair),
    valid: segments.every((segment) => segment.valid),
    segments,
  };
  writeFileSync(join(out, "segments.json"), `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result));
  if (segments.some((segment) => segment.exitCode !== 0)) process.exitCode = 1;
}

await main();
