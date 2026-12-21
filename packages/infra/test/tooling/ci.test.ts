import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  AFFECTED_SHARD_THRESHOLD,
  balanceShards,
  collectTestSpecs,
  DEMO_SELFTEST_EXCLUDED,
  fileWeights,
  guiStartupSummary,
  listedFiles,
  runDemoSelftests,
  selectDemoSelftests,
  selectPrTests,
  selectShardFiles,
  shardCoverageProblems,
  shardWeightProblems,
  shouldRun,
  testSummary,
  VERIFY_SHARD_COUNT,
  verifyProblems,
  vitestTimings,
  type TestTiming,
  type VerifyState,
} from "../../../../scripts/ci.ts";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
// One Vitest discovery shared by the tests that need the real collected files.
let collected: ReturnType<typeof collectTestSpecs> | undefined;
const testSpecs = () => (collected ??= collectTestSpecs(root));

describe("CI selection and reporting", () => {
  it("keeps component-only and documentation changes incremental", () => {
    expect(selectPrTests(["packages/web/src/App.tsx", "README.md"])).toEqual({
      all: false,
    });
  });

  it("falls back on workspace/config changes", () => {
    for (const file of [
      "package.json",
      "package-lock.json",
      "packages/web/package.json",
      "vitest.config.ts",
      "tsconfig.base.json",
      "packages/web/tsconfig.json",
      "scripts/ci.ts",
      "scripts/test-shard-weights.json",
      ".github/workflows/ci.yml",
      ".github/workflows/full.yml",
    ]) {
      expect(selectPrTests([file]), file).toEqual({ all: true });
      expect(selectPrTests([file], 0), file).toEqual({ all: true });
    }
  });

  it("shards a component-only change once its affected tests exceed the threshold", () => {
    const files = ["packages/web/src/App.tsx"];
    expect(selectPrTests(files, 380)).toEqual({ all: false });
    expect(selectPrTests(files, 381)).toEqual({ all: true });
  });

  it("derives the affected-test threshold from the checks job limit (D1306)", () => {
    const workflow = readFileSync(join(root, ".github/workflows/ci.yml"), "utf8");
    const limit = /\n {2}checks:\n(?: {4}.*\n)*? {4}timeout-minutes: (\d+)\n/.exec(workflow);
    const nonTestSeconds = 60;
    const margin = 0.7;
    const slowestSecondsPerFile = 0.98;
    const budget = (Number(limit?.[1]) * 60 - nonTestSeconds) * margin;
    expect(AFFECTED_SHARD_THRESHOLD).toBe(Math.floor(budget / slowestSecondsPerFile / 10) * 10);
  });

  it("skips inactive nights but not a push/manual run", () => {
    const now = Date.UTC(2026, 10, 18);
    const cutoff = (now - 24 * 60 * 60 * 1000) / 1000;
    expect(shouldRun("schedule", cutoff - 1, now)).toBe(false);
    expect(shouldRun("schedule", cutoff, now)).toBe(true);
    expect(shouldRun("push", cutoff - 1, now)).toBe(true);
    expect(shouldRun("workflow_dispatch", cutoff - 1, now)).toBe(true);
  });

  it("sorts Vitest timings top ten and escapes table cells", () => {
    const timings: TestTiming[] = Array.from({ length: 11 }, (_, index) => ({
      name: `case ${index}`,
      file: "packages/core/test/example.test.ts",
      durationMs: index,
    }));
    timings.push({
      name: "slow|test\ncase",
      file: "packages/core/test/slow.test.ts",
      durationMs: 99,
    });
    const markdown = testSummary(timings);
    expect(markdown).toContain("Executed tests with timings: 12");
    expect(markdown).toContain("slow\\|test case");
    expect(markdown.indexOf("99.00")).toBeLessThan(markdown.indexOf("10.00"));
    expect(markdown).not.toContain("| case 0 |");
    expect(markdown).not.toContain("| case 1 |");
  });

  it("reports failed tests and rejects malformed reports instead of masking them", () => {
    expect(
      vitestTimings({
        testResults: [
          {
            name: "test.ts",
            assertionResults: [
              { fullName: "failure", duration: 12, status: "failed" },
              { fullName: "skipped", status: "pending" },
            ],
          },
        ],
      }),
    ).toEqual([{ name: "failure", file: "test.ts", durationMs: 12 }]);
    expect(() => vitestTimings({})).toThrow("Invalid Vitest JSON report");
  });

  it("splits shards by recorded weight, assigning every file exactly once", () => {
    const weights = {
      "a.test.ts": 9,
      "b.test.ts": 5,
      "c.test.ts": 4,
      "d.test.ts": 3,
      "e.test.ts": 3,
    };
    const files = ["e.test.ts", "d.test.ts", "c.test.ts", "b.test.ts", "a.test.ts", "new.test.ts"];
    const shards = balanceShards(files, weights, 2);
    expect(shards).toEqual([
      ["a.test.ts", "new.test.ts"],
      ["b.test.ts", "c.test.ts", "d.test.ts", "e.test.ts"],
    ]);
    expect(shards.flat().sort()).toEqual([...files].sort());
    expect(balanceShards([...files].reverse(), weights, 2)).toEqual(shards);
    expect(() => balanceShards(files, weights, 0)).toThrow("Invalid shard count");
  });

  it("averages per-file run time across shard reports", () => {
    const suite = (name: string, ms: number) => ({ name, startTime: 100, endTime: 100 + ms });
    expect(
      fileWeights(
        [
          { testResults: [suite("/repo/b.test.ts", 30), suite("/repo/a.test.ts", 10)] },
          { testResults: [suite("/repo/a.test.ts", 20)] },
        ],
        "/repo",
      ),
    ).toEqual({ "a.test.ts": 15, "b.test.ts": 30 });
    expect(() => fileWeights([{ testResults: [{ name: "x" }] }])).toThrow("Invalid Vitest suite");
  });

  it("balances project worker time instead of adding a serial project tail", () => {
    const weights = { heavy: 18, medium: 12, web: 8, small: 6, core: 4 };
    const projects = {
      heavy: "infra",
      medium: "infra",
      small: "infra",
      web: "web",
      core: "core",
    };
    const files = Object.keys(weights);
    const options = { workers: 2, projects };
    expect(balanceShards(files, weights, 2, options)).toEqual([
      ["heavy", "small", "core"],
      ["medium", "web"],
    ]);
    expect(balanceShards([...files].reverse(), weights, 2, options)).toEqual(
      balanceShards(files, weights, 2, options),
    );
    expect(() => balanceShards(files, weights, 2, { workers: 0 })).toThrow("Invalid worker count");
  });

  it("partitions every file exactly once when jobs execute with different worker counts", () => {
    const weights = { a: 9, b: 8, c: 7, d: 6, e: 5, f: 4, g: 3 };
    const files = Object.keys(weights);
    const projects = Object.fromEntries(files.map((file) => [file, "infra"]));
    for (const workerCounts of [
      [1, 1],
      [2, 2],
      [3, 3],
      [2, 3],
      [3, 2],
      [1, 8],
      [2, 3, 2, 2, 2, 2],
      [1, 2, 3, 4, 5, 8],
    ]) {
      const shards = workerCounts.map((maxWorkers, index) => {
        const config = { maxWorkers, shard: { index: index + 1, count: workerCounts.length } };
        return selectShardFiles(files, weights, config, projects);
      });
      expect(shards.flat().sort(), `workers=${workerCounts}`).toEqual(files);
      for (const [index, shard] of shards.entries()) {
        for (const other of shards.slice(index + 1)) {
          expect(shard.filter((file) => other.includes(file))).toEqual([]);
        }
      }
    }
  });

  it("isolates the storage CLI without losing files under mixed execution workers", () => {
    const isolated = "packages/infra/test/storage-admin-cli.test.ts";
    const files = [isolated, "a", "b", "c", "d", "e"];
    const weights = Object.fromEntries(files.map((file, index) => [file, index + 1]));
    const projects = Object.fromEntries(files.map((file) => [file, "infra"]));
    for (const workers of [
      [1, 1, 1, 1, 1, 1],
      [2, 3, 1, 8, 3, 2],
    ]) {
      const shards = workers.map((maxWorkers, index) => {
        const config = { maxWorkers, shard: { index: index + 1, count: workers.length } };
        return selectShardFiles([...files].reverse(), weights, config, projects);
      });
      expect(shards[5]).toEqual([isolated]);
      expect(shards.flat().sort()).toEqual([...files].sort());
      expect(new Set(shards.flat()).size).toBe(files.length);
    }
    expect(
      selectShardFiles(files, weights, { shard: { index: 1, count: 1 } }, projects).sort(),
    ).toEqual([...files].sort());
    const browserFiles = ["gui-a", "gui-b"];
    expect(
      [1, 2]
        .flatMap((index) => selectShardFiles(browserFiles, {}, { shard: { index, count: 2 } }, {}))
        .sort(),
    ).toEqual(browserFiles);
  });

  it("preserves GUI phases and only warns above ten seconds of startup", () => {
    const phase = (name: string, ms: number) =>
      JSON.stringify({ event: "trade-gui-phase", scenario: "migration", phase: name, ms });
    const phases = [phase("browser", 8000), phase("page", 1000), phase("page", 1000)];
    expect(guiStartupSummary(phases.join("\n")).markdown).not.toContain("Warning");
    phases.push(phase("interaction", 20_000));
    expect(guiStartupSummary(phases.join("\n")).markdown).not.toContain("Warning");
    phases.push(phase("page", 1));
    const report = guiStartupSummary(["Vitest unrelated output", ...phases].join("\n"));
    expect(report.phases).toHaveLength(5);
    expect(report.markdown).toContain("total: 10001ms");
    expect(report.markdown).toContain("Warning");
    expect(report.markdown).toContain("diagnostic only");
    expect(() => guiStartupSummary(phase("page", -1))).toThrow("Invalid GUI phase timing");
    expect(guiStartupSummary("No browser in this ordinary shard").phases).toEqual([]);
  });

  it("reports test files without a shard weight and weights without a test file", () => {
    const weights = { "a.test.ts": 1, "b.test.ts": 2 };
    expect(shardWeightProblems(["b.test.ts", "a.test.ts"], weights)).toEqual([]);

    const missing = shardWeightProblems(["a.test.ts", "b.test.ts", "new.test.ts"], weights);
    expect(missing).toContain("  missing: new.test.ts");
    expect(missing.join("\n")).toContain("node scripts/ci.ts weights REPORT.json");
    expect(missing.join("\n")).not.toContain("stale");

    const stale = shardWeightProblems(["a.test.ts"], weights);
    expect(stale).toContain("  stale: b.test.ts");
    expect(stale.join("\n")).not.toContain("missing");

    const both = shardWeightProblems(["a.test.ts", "c.test.ts"], weights);
    expect(both.filter((line) => /^ {2}(missing|stale):/u.test(line))).toEqual([
      "  missing: c.test.ts",
      "  stale: b.test.ts",
    ]);

    const invalidWeights = {
      ...weights,
      "c.test.ts": null,
      "d.test.ts": 0,
      "e.test.ts": "5",
      "f.test.ts": -1,
      "g.test.ts": Number.POSITIVE_INFINITY,
    };
    const invalid = shardWeightProblems(Object.keys(invalidWeights), invalidWeights);
    expect(invalid.filter((line) => /^ {2}\w+:/u.test(line))).toEqual([
      "  invalid: c.test.ts (null)",
      "  invalid: d.test.ts (0)",
      '  invalid: e.test.ts ("5")',
      "  invalid: f.test.ts (-1)",
      "  invalid: g.test.ts (Infinity)",
    ]);
    expect(invalid.join("\n")).toContain("node scripts/ci.ts weights REPORT.json");
  });

  it("has a shard weight for exactly the test files Vitest collects", async () => {
    const files = (await testSpecs()).map((spec) => spec.file);
    expect(files).toContain("packages/infra/test/tooling/ci.test.ts");
    expect(files.some((file) => file.endsWith(".slow.test.ts"))).toBe(true);
    const weights = JSON.parse(
      readFileSync(join(root, "scripts/test-shard-weights.json"), "utf8"),
    ) as Record<string, number>;
    expect(shardWeightProblems(files, weights).join("\n")).toBe("");
  });

  it("partitions the PR-layer selection into the verify shards exactly once each", async () => {
    const weights = JSON.parse(
      readFileSync(join(root, "scripts/test-shard-weights.json"), "utf8"),
    ) as Record<string, number>;
    const specs = (await testSpecs()).filter((spec) => !/\.slow\.test\./u.test(spec.file));
    const projects = Object.fromEntries(specs.map((spec) => [spec.file, spec.project]));
    const key = (file: string) => `${projects[file]} ${file}`;
    const shards = Array.from({ length: VERIFY_SHARD_COUNT }, (_, index) =>
      selectShardFiles(
        specs.map((spec) => spec.file),
        weights,
        { shard: { index: index + 1, count: VERIFY_SHARD_COUNT } },
        projects,
      ).map(key),
    );
    expect(VERIFY_SHARD_COUNT).toBeGreaterThanOrEqual(2);
    expect(shards.every((shard) => shard.length > 0)).toBe(true);
    expect(
      shardCoverageProblems(
        specs.map((spec) => key(spec.file)),
        shards,
      ),
    ).toEqual([]);
    expect(shards.flat()).toHaveLength(specs.length);
  });

  it("compares shard file lists with the unsharded selection as a multiset", () => {
    expect(
      listedFiles([{ file: "/repo/packages/a.test.ts", projectName: "core" }], "/repo"),
    ).toEqual(["core packages/a.test.ts"]);
    expect(() => listedFiles([{ file: "a.test.ts" }])).toThrow("Invalid Vitest file list entry");
    const expected = ["core a", "infra b", "infra c"];
    expect(shardCoverageProblems(expected, [["infra c", "core a"], ["infra b"]])).toEqual([]);
    expect(shardCoverageProblems(expected, [["core a"], ["infra b"]])).toEqual([
      "  missing: infra c",
    ]);
    expect(
      shardCoverageProblems(expected, [
        ["core a", "infra b"],
        ["infra b", "infra c", "web d"],
      ]),
    ).toEqual(["  duplicate (2x): infra b", "  extra: web d"]);
    expect(shardCoverageProblems(expected, [["core a", "core b", "infra c"]])).toEqual([
      "  extra: core b",
      "  missing: infra b",
    ]);
    expect(shardCoverageProblems(["core a", "core a", "infra b"], [["core a", "infra b"]])).toEqual(
      ["  duplicate in unsharded selection (2x): core a"],
    );
    expect(shardCoverageProblems(["core a", "core a"], [["core a"], ["core a"]])).toEqual([
      "  duplicate in unsharded selection (2x): core a",
      "  duplicate (2x): core a",
    ]);
  });

  it("fails the aggregate verify check unless every required job and shard succeeded", () => {
    const expected = ["core a", "infra b", "web c"];
    const passing: VerifyState = {
      all: "true",
      results: { plan: "success", checks: "success", shards: "success", demoSelftest: "success" },
      expected,
      shardLists: [["core a"], ["infra b", "web c"]],
    };
    const problems = (
      change: Partial<VerifyState>,
      results: Partial<VerifyState["results"]> = {},
    ) => verifyProblems({ ...passing, ...change, results: { ...passing.results, ...results } }, 2);

    expect(problems({})).toEqual([]);
    // A shard timeout concludes as failure or cancelled; a missing shard leaves "" or skipped.
    for (const shards of ["failure", "cancelled", "skipped", ""]) {
      expect(problems({}, { shards }), shards).toContain(
        `shards job: ${shards || "missing"} (expected success)`,
      );
    }
    expect(problems({ shardLists: [["core a"]] })).toEqual([
      "shard 2/2: file list missing",
      "Shard file lists differ from the unsharded selection:",
      "  missing: infra b",
      "  missing: web c",
    ]);
    expect(problems({ expected: undefined })).toEqual(["unsharded file list missing"]);
    expect(problems({}, { checks: "failure" })).toEqual(["checks job: failure (expected success)"]);
    expect(problems({}, { checks: "cancelled", plan: "cancelled" })).toEqual([
      "plan job: cancelled (expected success)",
      "checks job: cancelled (expected success)",
    ]);
    expect(problems({ all: "" }, { plan: "failure", shards: "skipped" })).toEqual([
      "plan job: failure (expected success)",
      "plan output all=(none)",
    ]);

    const incremental = { all: "false", expected: undefined, shardLists: [] };
    expect(problems(incremental, { shards: "skipped" })).toEqual([]);
    expect(problems(incremental, { shards: "skipped", checks: "failure" })).toEqual([
      "checks job: failure (expected success)",
    ]);
    expect(problems(incremental, { shards: "success" })).toEqual([
      "shards job: success (expected skipped)",
    ]);
    // demo-selftest has no `needs`, so skipped means cancelled or misconfigured: also a failure.
    for (const demoSelftest of ["failure", "cancelled", "skipped", ""]) {
      const message = `demo-selftest job: ${demoSelftest || "missing"} (expected success)`;
      expect(problems({}, { demoSelftest }), demoSelftest).toEqual([message]);
      expect(problems(incremental, { shards: "skipped", demoSelftest }), demoSelftest).toEqual([
        message,
      ]);
    }
  });

  it("picks the newest Demo version that has self-tests, by number", () => {
    const tests = (...names: string[]) => names.map((name) => `${name}.selftest.mjs`);
    expect(
      selectDemoSelftests({
        "v0.9.0": tests("a"),
        "v0.48.0": tests("b", "a"),
        "v0.10.0": tests("c"),
      }),
    ).toEqual({ version: "v0.48.0", parts: [0, 48, 0], files: tests("a", "b") });
    expect(
      selectDemoSelftests({
        "v0.49.0": [],
        "v0.48.0": tests("a"),
        "v1.0": tests("x"),
        "TEMPLATE.md": tests("y"),
      })?.version,
    ).toBe("v0.48.0");
    expect(
      selectDemoSelftests({ "v1.0": tests("x"), "TEMPLATE.md": [], "v0.1.0": [] }),
    ).toBeUndefined();
  });

  it("runs the current Demo self-tests once and passes the exit code on", () => {
    const lines: string[] = [];
    const run: string[][] = [];
    const code = runDemoSelftests(
      root,
      (files) => {
        run.push(files);
        return 3;
      },
      (line) => lines.push(line),
    );
    expect(code).toBe(3);
    expect(run).toHaveLength(1);
    expect(lines[0]).toMatch(/^demo selftests: v\d+\.\d+\.\d+ \(\d+ files\)$/);
    expect(lines.slice(1, -1)).toEqual(run[0]);
    expect(lines.at(-1)).toMatch(/^excluded: capture\.selftest\.mjs \(/);

    withDemoRoot({ "v0.1.0": [] }, (emptyRoot) => {
      lines.length = 0;
      expect(
        runDemoSelftests(
          emptyRoot,
          () => 0,
          (line) => lines.push(line),
        ),
      ).toBe(1);
      expect(lines).toEqual(["No docs/demo/vX.Y.Z/scripts directory has a *.selftest.mjs file."]);
    });
  });

  it("leaves capture.selftest.mjs out of the run (D1282 ⑧)", () => {
    expect(DEMO_SELFTEST_EXCLUDED).toEqual(["capture.selftest.mjs"]);
    const names = ["capture", "screen", "shoot-guard", "window-commands"];
    withDemoRoot({ "v0.48.0": names.map((name) => `${name}.selftest.mjs`) }, (demoRoot) => {
      const run: string[][] = [];
      const lines: string[] = [];
      const code = runDemoSelftests(demoRoot, recordRun(run), (line) => lines.push(line));
      const base = "docs/demo/v0.48.0/scripts";
      expect(code).toBe(0);
      expect(run).toEqual([
        [
          `${base}/screen.selftest.mjs`,
          `${base}/shoot-guard.selftest.mjs`,
          `${base}/window-commands.selftest.mjs`,
        ],
      ]);
      expect(lines[0]).toBe("demo selftests: v0.48.0 (3 files)");
    });
    withDemoRoot({ "v0.48.0": ["capture.selftest.mjs"] }, (demoRoot) => {
      const run: string[][] = [];
      const code = runDemoSelftests(demoRoot, recordRun(run), () => {});
      expect(code).toBe(1);
      expect(run).toEqual([]);
    });
  });
});

function recordRun(run: string[][]) {
  return (files: string[]) => {
    run.push(files);
    return 0;
  };
}

function withDemoRoot(demos: Record<string, string[]>, body: (demoRoot: string) => void) {
  const demoRoot = mkdtempSync(join(tmpdir(), "demo-root-"));
  try {
    for (const [version, files] of Object.entries(demos)) {
      const scripts = join(demoRoot, "docs", "demo", version, "scripts");
      mkdirSync(scripts, { recursive: true });
      for (const file of files) writeFileSync(join(scripts, file), "");
    }
    body(demoRoot);
  } finally {
    rmSync(demoRoot, { recursive: true, force: true });
  }
}
