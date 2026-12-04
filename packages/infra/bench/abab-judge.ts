// PERF-AGE write-overhead ABAB judgement (D873 ③, D874 ⑤, D882). Reads every `pair-N/` written by
// `abab-pair.ts` and takes the first six valid pairs in pair order, as a sequential run would stop.
// Per pair, invoice posting and settlement use the median of the three p95s per side; the four
// action confirmations use the mean of all samples from the three runs (p95 recorded, not gated).
// A scenario passes when at least 5 of 6 pairs meet head ≤ base × 1.1 + 50 ms and the median of
// head ÷ (base × 1.1 + 50) over the six pairs is ≤ 1. The absolute 2 s p95 ceiling applies to
// invoice posting over HTTP only (AC7). Comparisons and ratios use unrounded values; rounding is
// for display.
//   node packages/infra/bench/abab-judge.ts DIR [judgement.md]
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Segment } from "./abab-pair.ts";

type Pair = { pair: number; valid: boolean; segments: Segment[] };
type Statistic = "p95 中位" | "全样本均值";
type Measure = { p95s: number[]; value: number };
type Scenario = {
  name: string;
  statistic: Statistic;
  ceiling: boolean;
  read: (dir: string, label: string) => Measure;
};
type Verdict = { pair: number; ratio: number; pass: boolean };

const requiredPairs = 6;
const ceilingMs = 2000;
const gate = (baseMs: number) => baseMs * 1.1 + 50;
const show = (value: number, digits = 1) => value.toFixed(digits);

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

function jsonLines(file: string) {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => line.startsWith("{"))
    .map((line) => JSON.parse(line));
}

function httpScenario(name: string): Scenario {
  return {
    name: name.replace("-confirm-100", ""),
    statistic: "p95 中位",
    ceiling: true,
    read: (dir, label) => {
      const p95s = jsonLines(join(dir, `${label}-stdout.txt`))
        .filter((line) => line.name === name)
        .map((line) => line.p95Ms as number);
      return { p95s, value: median(p95s) };
    },
  };
}

function serviceScenario(
  bench: string,
  side: string,
  kind: string,
  statistic: Statistic,
): Scenario {
  return {
    name: `${side.toLowerCase()}-${kind === "confirm" ? "settle" : kind}`,
    statistic,
    ceiling: false,
    read: (dir, label) => {
      const runs = jsonLines(join(dir, `${label}-${bench}.txt`))
        .flatMap((line) => line.scenarios ?? [])
        .filter((scenario) => scenario.side === side && scenario.kind === kind);
      const p95s: number[] = runs.map((scenario) => scenario.p95Ms);
      const raw: number[] = runs.flatMap((scenario) => scenario.rawMs);
      const mean = raw.reduce((sum, value) => sum + value, 0) / raw.length;
      return { p95s, value: statistic === "全样本均值" ? mean : median(p95s) };
    },
  };
}

const scenarios: Scenario[] = [
  httpScenario("ap-invoice-confirm-100"),
  httpScenario("ar-invoice-confirm-100"),
  serviceScenario("settlement", "AP", "confirm", "p95 中位"),
  serviceScenario("settlement", "AR", "confirm", "p95 中位"),
  ...["advance", "cancel"].flatMap((kind) =>
    ["AP", "AR"].map((side) => serviceScenario("adjustments", side, kind, "全样本均值")),
  ),
];

function loadPairs(root: string) {
  return readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith("segments.json"))
    .map((path) => ({
      dir: join(root, path, ".."),
      ...(JSON.parse(readFileSync(join(root, path), "utf8")) as Pair),
    }))
    .sort((a, b) => a.pair - b.pair);
}

function pairRows(pair: Pair & { dir: string }, verdicts: Map<string, Verdict[]>) {
  const cpu = pair.segments
    .map((s) => `${s.label.split("-")[1]} ${s.otherMeanPct}/${s.otherMaxPct}%`)
    .join("，");
  const rows = [
    `| **${pair.pair}** | CPU 其他（均值/峰值）${cpu} | | | | | | ${pair.valid ? "有效" : "**作废**"} |`,
  ];
  for (const scenario of scenarios) {
    const base = scenario.read(pair.dir, `${pair.pair}-base`);
    const head = scenario.read(pair.dir, `${pair.pair}-head`);
    assert.ok(
      base.p95s.length === 3 && head.p95s.length === 3,
      `Pair ${pair.pair} ${scenario.name}: expected 3 runs`,
    );
    const limit = gate(base.value);
    const underCeiling = !scenario.ceiling || head.p95s.every((value) => value <= ceilingMs);
    const pass = head.value <= limit && underCeiling;
    if (pair.valid)
      verdicts.get(scenario.name)?.push({ pair: pair.pair, ratio: head.value / limit, pass });
    const digits = scenario.statistic === "全样本均值" ? 2 : 1;
    const cells = [
      scenario.name,
      scenario.statistic,
      base.p95s.map((value) => show(value)).join(" / "),
      head.p95s.map((value) => show(value)).join(" / "),
      `${show(base.value, digits)} → ${show(head.value, digits)}`,
      show(limit, digits),
    ];
    rows.push(`| ${pair.pair} | ${cells.join(" | ")} | ${pass ? "过" : "**未过**"} |`);
  }
  return rows;
}

function summary(verdicts: Map<string, Verdict[]>) {
  let allPass = true;
  const lines = scenarios.map(({ name }) => {
    const taken = (verdicts.get(name) ?? []).slice(0, requiredPairs);
    const passed = taken.filter((verdict) => verdict.pass).length;
    const middle =
      taken.length === requiredPairs ? median(taken.map((verdict) => verdict.ratio)) : Number.NaN;
    const ok = taken.length === requiredPairs && passed >= requiredPairs - 1 && middle <= 1;
    allPass &&= ok;
    const ratios = taken.map((verdict) => `${verdict.pair}:${verdict.ratio.toFixed(3)}`).join(", ");
    return `- ${name}：有效对 ${taken.length}，通过 ${passed}/${requiredPairs}，比值 ${ratios}，中位 ${middle.toFixed(3)} → ${ok ? "通过" : "**不通过**"}`;
  });
  return { allPass, lines };
}

function main() {
  const [dirArgument, outputArgument] = process.argv.slice(2);
  assert.ok(dirArgument, "Usage: abab-judge.ts DIR [judgement.md]");
  const pairs = loadPairs(resolve(dirArgument));
  assert.ok(pairs.length > 0, `No segments.json under ${dirArgument}`);
  const verdicts = new Map(scenarios.map((scenario) => [scenario.name, [] as Verdict[]]));
  const header = [
    `# PERF-AGE 写开销 ABAB 判定（D873、D874 ⑤、D882）`,
    "",
    `head ${process.env.ERP_ABAB_HEAD_SHA ?? "?"}，base ${process.env.ERP_ABAB_BASE_SHA ?? "?"}，${process.env.ERP_ABAB_RUN ?? ""}`,
    "门槛 head ≤ base × 1.1 + 50 ms；按对号取前 6 个有效对；每对 base、head 在同一 runner 上先后运行。",
    "",
    "| 对 | 场景 | 判定量 | base p95 ×3 | head p95 ×3 | base→head | 门槛 | 结果 |",
    "|---|---|---|---|---|---|---|---|",
  ];
  const rows = pairs.flatMap((pair) => pairRows(pair, verdicts));
  const { allPass, lines } = summary(verdicts);
  const validPairs = pairs.filter((pair) => pair.valid).map((pair) => pair.pair);
  const footer = [
    "",
    `有效对：${validPairs.join("、") || "无"}（共 ${pairs.length} 对）`,
    ...lines,
    "",
    `总判定：${allPass ? "通过" : "不通过"}`,
  ];
  const text = [...header, ...rows, ...footer].join("\n");
  writeFileSync(resolve(outputArgument ?? join(dirArgument, "judgement.md")), `${text}\n`);
  console.log(text);
  if (!allPass) process.exitCode = 1;
}

main();
