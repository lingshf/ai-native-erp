import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { basename, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export interface TestTiming {
  name: string;
  file: string;
  durationMs: number;
}

export function selectPrTests(files: string[], affected = 0) {
  return {
    all:
      affected > AFFECTED_SHARD_THRESHOLD ||
      files.some((file) => {
        const name = basename(file);
        return (
          [
            "scripts/ci.ts",
            "scripts/test-shard-weights.json",
            ".github/workflows/ci.yml",
            ".github/workflows/full.yml",
          ].includes(file) ||
          ["package.json", "package-lock.json", "vitest.config.ts"].includes(name) ||
          name.startsWith("tsconfig")
        );
      }),
  };
}

export function shouldRun(event: string, commitSeconds: number, now = Date.now()) {
  if (!Number.isFinite(commitSeconds)) throw new Error("Invalid main commit timestamp");
  return event !== "schedule" || commitSeconds * 1000 >= now - 24 * 60 * 60 * 1000;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function vitestTimings(report: unknown): TestTiming[] {
  if (!isRecord(report) || !Array.isArray(report.testResults)) {
    throw new Error("Invalid Vitest JSON report");
  }
  const timings: TestTiming[] = [];
  for (const suite of report.testResults) {
    if (
      !isRecord(suite) ||
      typeof suite.name !== "string" ||
      !Array.isArray(suite.assertionResults)
    ) {
      throw new Error("Invalid Vitest suite");
    }
    for (const test of suite.assertionResults) {
      if (!isRecord(test)) throw new Error("Invalid Vitest assertion");
      if (test.status !== "passed" && test.status !== "failed") continue;
      if (
        typeof test.fullName !== "string" ||
        typeof test.duration !== "number" ||
        !Number.isFinite(test.duration)
      ) {
        throw new Error("Missing Vitest test name/duration");
      }
      timings.push({
        name: test.fullName,
        file: suite.name,
        durationMs: test.duration,
      });
    }
  }
  return timings;
}

function repoPath(file: string, root: string) {
  return relative(root, file).replaceAll("\\", "/");
}

/** Mean per-file run time (ms) across Vitest JSON reports, keyed by repo-relative path. */
export function fileWeights(reports: unknown[], root = process.cwd()) {
  const samples = new Map<string, number[]>();
  for (const report of reports) {
    if (!isRecord(report) || !Array.isArray(report.testResults)) {
      throw new Error("Invalid Vitest JSON report");
    }
    for (const suite of report.testResults) {
      if (
        !isRecord(suite) ||
        typeof suite.name !== "string" ||
        typeof suite.startTime !== "number" ||
        typeof suite.endTime !== "number"
      ) {
        throw new Error("Invalid Vitest suite");
      }
      const path = repoPath(suite.name, root);
      samples.set(path, [...(samples.get(path) ?? []), suite.endTime - suite.startTime]);
    }
  }
  return Object.fromEntries(
    [...samples]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([path, values]) => [
        path,
        Math.max(1, Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)),
      ]),
  );
}

/**
 * Compares the test files Vitest collects (repo-relative, `/`-separated, as the shard
 * sequencer keys them) with the recorded shard weights. Returns one line per problem;
 * an empty list means every collected file has a finite positive weight and every weight
 * has a file. A key whose value is not a finite positive number (e.g. null) counts as
 * invalid: the sequencer would treat it like a missing weight.
 */
export function shardWeightProblems(files: string[], weights: Record<string, unknown>) {
  const collected = [...new Set(files)].sort();
  const missing = collected.filter((file) => !Object.hasOwn(weights, file));
  const invalid = collected.filter((file) => {
    const weight = weights[file];
    return (
      Object.hasOwn(weights, file) &&
      !(typeof weight === "number" && Number.isFinite(weight) && weight > 0)
    );
  });
  const stale = Object.keys(weights)
    .filter((key) => !collected.includes(key))
    .sort();
  const shown = (value: unknown) =>
    typeof value === "number" ? String(value) : JSON.stringify(value);
  return [
    ...(missing.length || invalid.length
      ? [
          `Test files without a valid weight in scripts/test-shard-weights.json (the sequencer runs them as longest and reorders projects):`,
          ...missing.map((file) => `  missing: ${file}`),
          ...invalid.map((file) => `  invalid: ${file} (${shown(weights[file])})`),
          "Fix: regenerate with `node scripts/ci.ts weights REPORT.json...` from Vitest JSON reports, or add an estimated weight (ms, finite and > 0) by hand and say so in the PR.",
        ]
      : []),
    ...(stale.length
      ? [
          "Weights in scripts/test-shard-weights.json without a collected test file (remove or rename them):",
          ...stale.map((key) => `  stale: ${key}`),
        ]
      : []),
  ];
}

/**
 * Every test file of every project in vitest.config.ts (slow and browser lanes included,
 * whatever CI_TEST_LAYER is), collected by Vitest itself and keyed like
 * WeightedShardSequencer.key(): the set the sequencer receives in a Full run.
 */
export async function collectTestSpecs(root = process.cwd()) {
  const { createVitest } = await import("vitest/node");
  const layer = process.env.CI_TEST_LAYER;
  process.env.CI_TEST_LAYER = "full";
  try {
    // The `native` loader imports the config with Node: when this file is the CLI entry, the
    // config's import of it reuses the loaded module instead of re-running a bundled copy.
    const vitest = await createVitest({
      config: join(root, "vitest.config.ts"),
      watch: false,
      configLoader: "native",
    });
    try {
      return (await vitest.globTestSpecifications()).map((spec) => ({
        file: repoPath(spec.moduleId, root),
        project: spec.project.name,
      }));
    } finally {
      await vitest.close();
    }
  } finally {
    if (layer === undefined) delete process.env.CI_TEST_LAYER;
    else process.env.CI_TEST_LAYER = layer;
  }
}

export async function collectTestFiles(root = process.cwd()) {
  return (await collectTestSpecs(root)).map((spec) => spec.file);
}

/**
 * Deterministic longest-first greedy split, minimizing estimated project/worker wall time.
 * Files without a recorded weight use the median weight; every file lands in exactly one shard.
 */
export function balanceShards(
  files: string[],
  weights: Record<string, number>,
  count: number,
  options: { workers?: number; projects?: Record<string, string> } = {},
) {
  if (!Number.isInteger(count) || count < 1) throw new Error("Invalid shard count");
  const workers = options.workers ?? 1;
  if (!Number.isInteger(workers) || workers < 1) throw new Error("Invalid worker count");
  const known = Object.values(weights).sort((a, b) => a - b);
  const fallback = known.length ? known[Math.floor(known.length / 2)] : 1;
  const weightOf = (file: string) => weights[file] ?? fallback;
  const shards = Array.from({ length: count }, () => ({
    files: [] as string[],
    total: 0,
    duration: 0,
    projects: new Map<string, number[]>(),
  }));
  const ordered = [...new Set(files)].sort(
    (a, b) => weightOf(b) - weightOf(a) || (a < b ? -1 : a > b ? 1 : 0),
  );
  for (const file of ordered) {
    const project = options.projects?.[file] ?? "";
    let target = shards[0];
    let targetDuration = Number.POSITIVE_INFINITY;
    let targetLanes: number[] = [];
    for (const shard of shards) {
      const lanes = [...(shard.projects.get(project) ?? Array<number>(workers).fill(0))];
      const previous = Math.max(...lanes);
      const lane = lanes.indexOf(Math.min(...lanes));
      lanes[lane] += weightOf(file);
      const duration = shard.duration - previous + Math.max(...lanes);
      if (
        duration < targetDuration ||
        (duration === targetDuration && shard.total < target.total)
      ) {
        target = shard;
        targetDuration = duration;
        targetLanes = lanes;
      }
    }
    target.files.push(file);
    target.total += weightOf(file);
    target.duration = targetDuration;
    target.projects.set(project, targetLanes);
  }
  return shards.map((shard) => shard.files);
}

export function selectShardFiles(
  files: string[],
  weights: Record<string, number>,
  config: { shard?: { index: number; count: number } },
  projects: Record<string, string>,
) {
  const { shard } = config;
  if (!shard) return files;
  const isolated = "packages/infra/test/storage-admin-cli.test.ts";
  if (shard.count > 1 && files.includes(isolated)) {
    if (shard.index === shard.count) return [isolated];
    files = files.filter((file) => file !== isolated);
    return balanceShards(files, weights, shard.count - 1, { workers: 2, projects })[
      shard.index - 1
    ];
  }
  // Every job must plan with the same model, regardless of its execution worker count.
  return balanceShards(files, weights, shard.count, { workers: 2, projects })[shard.index - 1];
}

/** Parallel test jobs of the PR `verify` check when every test runs (`all=true`, D1200). */
export const VERIFY_SHARD_COUNT = 5;

/**
 * A PR whose `--changed` selection exceeds this many test files runs as shards too
 * (D1306): `checks` allows 600 s, about 60 s of it before the tests; 540 s with a 30%
 * margin at the slowest measured 0.98 s/file (S76 ③ task book) ≈ 386, rounded to 380.
 */
export const AFFECTED_SHARD_THRESHOLD = 380;

/** Test files `vitest list` selects against `origin/<base>` as `checks` does; throws on failure. */
function affectedTestCount(base: string) {
  const report = "artifacts/ci/affected.json";
  execFileSync(
    "npx",
    [
      "vitest",
      "list",
      "--changed",
      `origin/${base}`,
      "--filesOnly",
      "--passWithNoTests",
      `--json=${report}`,
    ],
    { stdio: "inherit" },
  );
  return listedFiles(JSON.parse(readFileSync(report, "utf8"))).length;
}

/** `project path` keys of a `vitest list --filesOnly --json` report, paths repo-relative. */
export function listedFiles(list: unknown, root = process.cwd()) {
  if (!Array.isArray(list)) throw new Error("Invalid Vitest file list");
  return list.map((entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.file !== "string" ||
      typeof entry.projectName !== "string"
    ) {
      throw new Error("Invalid Vitest file list entry");
    }
    return `${entry.projectName} ${repoPath(entry.file, root)}`;
  });
}

function countKeys(keys: string[]) {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return counts;
}

/**
 * Compares the shards' file lists with the unsharded selection, where every key must appear
 * exactly once on both sides: one line per key that is missing, extra, or repeated on either
 * side; empty when the shards list each selected file exactly once.
 */
export function shardCoverageProblems(expected: string[], shards: string[][]) {
  const wanted = countKeys(expected);
  const listed = countKeys(shards.flat());
  const keys = [...new Set([...wanted.keys(), ...listed.keys()])].sort();
  return keys.flatMap((key) => {
    const want = wanted.get(key) ?? 0;
    const got = listed.get(key) ?? 0;
    return [
      ...(want === 0 ? [`  extra: ${key}`] : []),
      ...(got === 0 ? [`  missing: ${key}`] : []),
      ...(want > 1 ? [`  duplicate in unsharded selection (${want}x): ${key}`] : []),
      ...(got > 1 ? [`  duplicate (${got}x): ${key}`] : []),
    ];
  });
}

export interface VerifyState {
  /** The plan job's `all` output: "true", "false", or "" when the plan did not finish. */
  all: string;
  /** `needs.<job>.result`: success, failure, cancelled or skipped ("" if missing). */
  results: { plan: string; checks: string; shards: string; demoSelftest: string };
  /** Unsharded `project path` selection, from the checks job when all=true. */
  expected?: string[];
  /** File list per shard, index 0 = shard 1; undefined when its list is missing. */
  shardLists: (string[] | undefined)[];
}

function jobProblem(job: string, result: string, wanted: string) {
  return result === wanted ? [] : [`${job} job: ${result || "missing"} (expected ${wanted})`];
}

function shardListProblems(state: VerifyState, count: number) {
  const missing = Array.from({ length: count }, (_, index) => index)
    .filter((index) => !state.shardLists[index])
    .map((index) => `shard ${index + 1}/${count}: file list missing`);
  const unexpected =
    state.shardLists.length > count
      ? [`${state.shardLists.length} shard lists for ${count} shards`]
      : [];
  if (!state.expected) return [...missing, ...unexpected, "unsharded file list missing"];
  const coverage = shardCoverageProblems(
    state.expected,
    state.shardLists.filter((list) => list !== undefined),
  );
  return [
    ...missing,
    ...unexpected,
    ...(coverage.length
      ? ["Shard file lists differ from the unsharded selection:", ...coverage]
      : []),
  ];
}

/**
 * Why the aggregate `verify` check must fail; empty means it passes. All prerequisite checks
 * must succeed, including `demo-selftest`, which has no `needs` and so always runs (a skipped
 * result is a cancellation or a configuration error). With all=false the shard matrix is
 * skipped by design; with all=true every shard must succeed and their file lists must equal
 * the unsharded selection.
 */
export function verifyProblems(state: VerifyState, count = VERIFY_SHARD_COUNT) {
  const jobs = [
    ...jobProblem("plan", state.results.plan, "success"),
    ...jobProblem("checks", state.results.checks, "success"),
    ...jobProblem("demo-selftest", state.results.demoSelftest, "success"),
  ];
  if (state.all === "false")
    return [...jobs, ...jobProblem("shards", state.results.shards, "skipped")];
  if (state.all !== "true") return [...jobs, `plan output all=${state.all || "(none)"}`];
  return [
    ...jobs,
    ...jobProblem("shards", state.results.shards, "success"),
    ...shardListProblems(state, count),
  ];
}

const DEMO_VERSION_DIR = /^v(\d+)\.(\d+)\.(\d+)$/;
// Serial, so one slow file cannot starve the others; spec names the running subtest on a hang.
const DEMO_SELFTEST_FLAGS = ["--test", "--test-concurrency=1", "--test-reporter=spec"];
// Walks every scene with the fake browser (over 25 min); the release candidate runs it locally.
export const DEMO_SELFTEST_EXCLUDED = ["capture.selftest.mjs"];
const DEMO_SELFTEST_EXCLUDED_NOTE = "D1282 ⑧: run locally by release at RC";

/**
 * The newest `vX.Y.Z` Demo directory (by version number, not by name) that has self-tests.
 * Older directories are historical evidence and are not run.
 */
export function selectDemoSelftests(selftestsByDir: Record<string, string[]>) {
  const candidates = Object.entries(selftestsByDir).flatMap(([version, files]) => {
    const match = DEMO_VERSION_DIR.exec(version);
    return match && files.length
      ? [{ version, parts: match.slice(1).map(Number), files: [...files].sort() }]
      : [];
  });
  candidates.sort((a, b) => b.parts.reduce((diff, part, i) => diff || part - a.parts[i], 0));
  return candidates[0];
}

const isExcluded = (file: string) => DEMO_SELFTEST_EXCLUDED.includes(basename(file));

/** Runs the current version's Demo self-tests once; returns the exit code to pass on. */
export function runDemoSelftests(
  root: string,
  runTests: (files: string[]) => number,
  log: (line: string) => void = console.log,
) {
  const demoDir = join(root, "docs", "demo");
  const selftestsByDir: Record<string, string[]> = {};
  for (const entry of readdirSync(demoDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const scripts = join("docs", "demo", entry.name, "scripts");
    const dir = join(root, scripts);
    selftestsByDir[entry.name] = existsSync(dir)
      ? readdirSync(dir)
          .filter((name) => name.endsWith(".selftest.mjs"))
          .map((name) => `${scripts}/${name}`.replaceAll("\\", "/"))
      : [];
  }
  const selected = selectDemoSelftests(selftestsByDir);
  if (!selected) {
    log("No docs/demo/vX.Y.Z/scripts directory has a *.selftest.mjs file.");
    return 1;
  }
  const files = selected.files.filter((file) => !isExcluded(file));
  log(`demo selftests: ${selected.version} (${files.length} files)`);
  for (const file of files) log(file);
  log(`excluded: ${DEMO_SELFTEST_EXCLUDED.join(", ")} (${DEMO_SELFTEST_EXCLUDED_NOTE})`);
  if (!files.length) {
    log(`${selected.version} has no self-test left to run after the exclusion.`);
    return 1;
  }
  return runTests(files);
}

function cell(value: string) {
  return value.replaceAll("|", "\\|").replace(/[\r\n]/g, " ");
}

export function guiStartupSummary(log: string) {
  const phases: { scenario: string; phase: string; ms: number }[] = [];
  for (const line of log.split("\n")) {
    const start = line.indexOf('{"event":"trade-gui-phase"');
    if (start < 0) continue;
    const value: unknown = JSON.parse(line.slice(start, line.lastIndexOf("}") + 1));
    if (
      !isRecord(value) ||
      value.event !== "trade-gui-phase" ||
      typeof value.scenario !== "string" ||
      typeof value.phase !== "string" ||
      typeof value.ms !== "number" ||
      !Number.isFinite(value.ms) ||
      value.ms < 0
    ) {
      throw new Error("Invalid GUI phase timing");
    }
    phases.push({ scenario: value.scenario, phase: value.phase, ms: value.ms });
  }
  const launch = phases.filter((p) => p.phase === "browser").reduce((sum, p) => sum + p.ms, 0);
  const page = phases.filter((p) => p.phase === "page").reduce((sum, p) => sum + p.ms, 0);
  const startup = launch + page;
  return {
    phases,
    markdown: phases.length
      ? [
          "## Browser startup diagnostics",
          "",
          `Chrome launch: ${launch}ms; newPage: ${page}ms; total: ${startup}ms.`,
          ...(startup > 10_000
            ? ["", "> **Warning:** Chrome launch + newPage exceeded 10s (diagnostic only)."]
            : []),
          "",
        ].join("\n")
      : "",
  };
}

export function testSummary(timings: TestTiming[]) {
  const slowest = [...timings].sort((a, b) => b.durationMs - a.durationMs).slice(0, 10);
  return [
    "## Slowest 10 executed tests",
    "",
    `Executed tests with timings: ${timings.length}`,
    "",
    "| Test | File | Duration (ms) |",
    "| --- | --- | ---: |",
    ...slowest.map(
      (test) =>
        `| ${cell(test.name)} | ${cell(relative(process.cwd(), test.file))} | ${test.durationMs.toFixed(2)} |`,
    ),
    ...(slowest.length ? [] : ["| No affected tests | - | - |"]),
    "",
  ].join("\n");
}

function output(name: string, value: boolean | string) {
  const path = process.env.GITHUB_OUTPUT;
  if (!path) throw new Error("GITHUB_OUTPUT is required");
  appendFileSync(path, `${name}=${value}\n`);
}

function summary(text: string) {
  const path = process.env.GITHUB_STEP_SUMMARY;
  if (!path) throw new Error("GITHUB_STEP_SUMMARY is required");
  appendFileSync(path, `${text}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const command = process.argv[2];
  if (command === "plan") {
    const base = process.env.BASE_REF;
    if (!base) throw new Error("BASE_REF is required");
    const files = execFileSync(
      "git",
      ["diff", "--no-renames", "--name-only", "-z", `origin/${base}...HEAD`],
      { encoding: "utf8" },
    )
      .split("\0")
      .filter(Boolean);
    mkdirSync("artifacts/ci", { recursive: true });
    const affected = affectedTestCount(base);
    const scope = selectPrTests(files, affected);
    output("all", scope.all);
    output(
      "shards",
      JSON.stringify(Array.from({ length: VERIFY_SHARD_COUNT }, (_, index) => index + 1)),
    );
    summary(
      `## PR scope\n\nBase: ${cell(base)}; all tests: ${scope.all}; affected ${affected} test files (threshold ${AFFECTED_SHARD_THRESHOLD})`,
    );
    console.log(JSON.stringify({ base, ...scope, affected, files }));
  } else if (command === "gate") {
    const event = process.env.GITHUB_EVENT_NAME;
    if (!event) throw new Error("GITHUB_EVENT_NAME is required");
    const timestamp = execFileSync("git", ["log", "-1", "--format=%ct"], {
      encoding: "utf8",
    }).trim();
    if (!/^\d+$/.test(timestamp)) throw new Error("Invalid git commit timestamp");
    const run = shouldRun(event, Number(timestamp));
    mkdirSync("artifacts/ci", { recursive: true });
    output("run", run);
    summary(
      `## 24-hour gate\n\nEvent: ${event}; latest main commit: ${new Date(Number(timestamp) * 1000).toISOString()}.\n\n${run ? "Run requested." : "Skipped: no new main commit in the past 24 hours; no install, tests, build or benchmark."}`,
    );
  } else if (command === "summary") {
    const path = "artifacts/ci/vitest.json";
    if (
      !existsSync(path) &&
      (process.env.TEST_OUTCOME === "success" || process.env.TEST_OUTCOME === "failure")
    ) {
      summary(
        "Missing vitest.json; the test step did not produce its report. See the failed step.",
      );
      throw new Error("Missing vitest.json");
    }
    const timings = existsSync(path) ? vitestTimings(JSON.parse(readFileSync(path, "utf8"))) : [];
    summary(testSummary(timings));
    const log = "artifacts/ci/vitest.log";
    if (existsSync(log)) {
      const startup = guiStartupSummary(readFileSync(log, "utf8"));
      if (
        process.env.CI_TEST_LANE === "browser" &&
        process.env.TEST_OUTCOME === "success" &&
        (!startup.phases.some((p) => p.phase === "browser") ||
          !startup.phases.some((p) => p.phase === "page"))
      ) {
        throw new Error("Missing browser startup phase timings");
      }
      writeFileSync("artifacts/ci/gui-phases.json", `${JSON.stringify(startup.phases, null, 2)}\n`);
      if (startup.markdown) summary(startup.markdown);
    } else if (process.env.CI_TEST_LANE === "browser" && process.env.TEST_OUTCOME === "success") {
      throw new Error("Missing browser test log");
    }
  } else if (command === "weights") {
    const args = process.argv.slice(3);
    const rootArg = args.find((arg) => arg.startsWith("--root="));
    const reports = args.filter((arg) => arg !== rootArg);
    if (!reports.length) {
      throw new Error("Usage: node scripts/ci.ts weights [--root=REPORT_ROOT] REPORT.json...");
    }
    const weights = fileWeights(
      reports.map((path) => JSON.parse(readFileSync(path, "utf8"))),
      rootArg?.slice("--root=".length),
    );
    writeFileSync("scripts/test-shard-weights.json", `${JSON.stringify(weights, null, 2)}\n`);
  } else if (command === "weights-check") {
    const files = await collectTestFiles();
    const problems = shardWeightProblems(
      files,
      JSON.parse(readFileSync("scripts/test-shard-weights.json", "utf8")),
    );
    if (problems.length) {
      console.error(problems.join("\n"));
      process.exitCode = 1;
    } else {
      console.log(`Shard weights match all ${files.length} collected test files.`);
    }
  } else if (command === "demo-selftests") {
    process.exitCode = runDemoSelftests(
      process.cwd(),
      (files) =>
        spawnSync(process.execPath, [...DEMO_SELFTEST_FLAGS, ...files], { stdio: "inherit" })
          .status ?? 1,
    );
  } else if (command === "verify") {
    const dir = "artifacts/ci/verify";
    const read = (name: string) => {
      const path = join(dir, name, "files.json");
      return existsSync(path) ? listedFiles(JSON.parse(readFileSync(path, "utf8"))) : undefined;
    };
    const state: VerifyState = {
      all: process.env.ALL_TESTS ?? "",
      results: {
        plan: process.env.PLAN_RESULT ?? "",
        checks: process.env.CHECKS_RESULT ?? "",
        shards: process.env.SHARDS_RESULT ?? "",
        demoSelftest: process.env.DEMO_SELFTEST_RESULT ?? "",
      },
      expected: read("verify-files-all"),
      shardLists: Array.from({ length: VERIFY_SHARD_COUNT }, (_, index) =>
        read(`verify-files-shard-${index + 1}`),
      ),
    };
    const problems = verifyProblems(state);
    const counts = state.shardLists.map((list, index) => `${index + 1}: ${list?.length ?? "-"}`);
    const report = [
      "## verify",
      "",
      `all tests: ${state.all || "(none)"}; jobs: ${JSON.stringify(state.results)}`,
      ...(state.all === "true"
        ? [`Unsharded files: ${state.expected?.length ?? "-"}; per shard: ${counts.join(", ")}`]
        : []),
      "",
      ...(problems.length ? ["Failed:", "", "```", ...problems, "```"] : ["Passed."]),
    ].join("\n");
    console.log(report);
    summary(report);
    if (problems.length) process.exitCode = 1;
  } else {
    throw new Error(`Unknown CI command: ${command}`);
  }
}
