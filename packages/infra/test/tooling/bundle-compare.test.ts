import { test } from "vitest";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseBudgetInput } from "../../../../scripts/measure/bundle-budgets.mjs";
import {
  assetBytes,
  checkBudgets,
  compareDists,
  d454Verdict,
  EXIT_CODES,
  firstScreenClosure,
  loadBuild,
  MOVED_OFF_FLAG,
  MOVED_OFF_WHITELIST,
  parseBudgetArgs,
  routeAddedBytes,
  routeAddedKeys,
  routeTotalBytes,
} from "../../../../scripts/measure/bundle-compare.mjs";
import { parseMeasureArgs } from "../../../../scripts/measure/bundle-measure.mjs";

const BASE_HASH = "AAAAAAAA";
const HEAD_HASH = "BBBBBBBB";
const FULL_SHA = "0123456789abcdef0123456789abcdef01234567";
const NO_BUDGETS = parseBudgetArgs([]).budgets;

// A small Vite app: index.html → _shared → _deep on the first screen; two lazy routes share _common.
function chunkTexts(hash) {
  return {
    "index.html": `import"./shared-${hash}.js";const r=[()=>import("./A-${hash}.js"),()=>import("./B-${hash}.js")];`,
    "_shared.js": `import"./deep-${hash}.js";export const shared="shared";`,
    "_deep.js": `export const deep="deep";`,
    "src/A.tsx": `import"./common-${hash}.js";import"./index-${hash}.js";export const a="route A";`,
    "src/B.tsx": `import"./common-${hash}.js";import"./index-${hash}.js";export const b="route B";`,
    "_common.js": `export const common="${"shared by both routes ".repeat(8)}";`,
  };
}

function manifestFor(hash) {
  const chunk = (file, imports = [], extra = {}) => ({
    file: `assets/${file}-${hash}.js`,
    imports,
    ...extra,
  });
  return {
    "index.html": chunk("index", [`_shared-${hash}.js`], {
      dynamicImports: ["src/A.tsx", "src/B.tsx"],
      css: [`assets/index-${hash}.css`],
    }),
    [`_shared-${hash}.js`]: chunk("shared", [`_deep-${hash}.js`]),
    [`_deep-${hash}.js`]: chunk("deep"),
    "src/A.tsx": chunk("A", [`_common-${hash}.js`, "index.html"], { isDynamicEntry: true }),
    "src/B.tsx": chunk("B", [`_common-${hash}.js`, "index.html"], { isDynamicEntry: true }),
    [`_common-${hash}.js`]: chunk("common"),
  };
}

function writeDist(t, hash, overrides = {}) {
  const dir = mkdtempSync(join(tmpdir(), "erp-bundle-compare-"));
  t.onTestFinished(() => rmSync(dir, { recursive: true }));
  mkdirSync(join(dir, "assets"));
  mkdirSync(join(dir, ".vite"));
  const manifest = manifestFor(hash);
  const texts = { ...chunkTexts(hash), ...overrides };
  for (const [key, entry] of Object.entries(manifest)) {
    writeFileSync(join(dir, entry.file), texts[key.replace(`-${hash}`, "")]);
  }
  writeFileSync(join(dir, `assets/index-${hash}.css`), "body{margin:0}");
  writeFileSync(join(dir, ".vite/manifest.json"), JSON.stringify(manifest));
  const html = `<script type="module" src="/assets/index-${hash}.js"></script><link rel="modulepreload" href="/assets/shared-${hash}.js"><link rel="prefetch" href="/assets/A-${hash}.js">`;
  writeFileSync(join(dir, "index.html"), html);
  return dir;
}

test("M2: assets that differ only in their content hashes compare equal; a real change does not", (t) => {
  const base = assetBytes(Buffer.from(`import"./deep-${BASE_HASH}.js";`));
  const head = assetBytes(Buffer.from(`import"./deep-${HEAD_HASH}.js";`));
  assert.equal(head.gzip - base.gzip, 0);
  assert.notEqual(head.sha256, base.sha256);
  const changed = assetBytes(
    Buffer.from(`import"./deep-${HEAD_HASH}.js";import"./x-${HEAD_HASH}.js";`),
  );
  assert.notEqual(changed.gzip - base.gzip, 0);

  const result = compareDists(writeDist(t, BASE_HASH), writeDist(t, HEAD_HASH), NO_BUDGETS);
  assert.equal(result.exitCode, EXIT_CODES.pass);
  assert.ok(result.lines.includes("RESULT: PASS"));
});

test("M3: the first screen is the entry, modulepreloads and their static imports, never a prefetch or a dynamic import", (t) => {
  const build = loadBuild(writeDist(t, BASE_HASH));
  assert.deepEqual([...firstScreenClosure(build)].sort(), ["_deep.js", "_shared.js", "index.html"]);
});

test("M6: a chunk shared by two lazy routes counts for both; first-screen chunks count for neither", (t) => {
  const build = loadBuild(writeDist(t, BASE_HASH));
  const firstScreen = firstScreenClosure(build);
  assert.deepEqual(routeAddedKeys(build, "src/A.tsx", firstScreen), ["_common.js", "src/A.tsx"]);
  assert.deepEqual(routeAddedKeys(build, "src/B.tsx", firstScreen), ["_common.js", "src/B.tsx"]);
  const bytesOf = (key) => assetBytes(Buffer.from(chunkTexts(BASE_HASH)[key]));
  const keys = ["_common.js", "src/A.tsx"];
  assert.deepEqual(routeAddedBytes(build, "src/A.tsx", firstScreen), {
    raw: keys.reduce((total, key) => total + bytesOf(key).raw, 0),
    gzip: keys.reduce((total, key) => total + bytesOf(key).gzip, 0),
  });
});

test("M8: a route total is the first screen plus that route's added chunks, and the report lists it", (t) => {
  const build = loadBuild(writeDist(t, BASE_HASH));
  const firstScreen = firstScreenClosure(build);
  // The entry's static closure is the whole first screen here (its modulepreload is also imported).
  const screen = routeAddedBytes(build, "index.html", new Set());
  const added = routeAddedBytes(build, "src/A.tsx", firstScreen);
  assert.deepEqual(routeTotalBytes(build, "src/A.tsx", firstScreen), {
    raw: screen.raw + added.raw,
    gzip: screen.gzip + added.gzip,
  });

  const grownText = `${chunkTexts(HEAD_HASH)["src/A.tsx"]}export const more=1;`;
  const headDir = writeDist(t, HEAD_HASH, { "src/A.tsx": grownText });
  const { lines } = compareDists(writeDist(t, BASE_HASH), headDir, NO_BUDGETS);
  const head = loadBuild(headDir);
  const total = (b, route) => routeTotalBytes(b, route, firstScreenClosure(b)).gzip;
  const delta = total(head, "src/A.tsx") - total(build, "src/A.tsx");
  assert.ok(delta > 0);
  assert.ok(
    lines.some((line) => line.startsWith("| src/A.tsx |") && line.endsWith(`| +${delta} |`)),
  );
  assert.ok(lines.some((line) => line.startsWith("| src/B.tsx |") && line.endsWith("| 0 |")));
});

// An entry whose preload table m.f is used by two __vite__mapDeps calls, as Vite emits it.
function preloadEntry(hash, { table = ["A", "B"], calls = ["0,1", "1"], tail = "x=1" } = {}) {
  const files = JSON.stringify(table.map((name) => `assets/${name}-${hash}.js`));
  const mapDeps = calls.map((list) => `__vite__mapDeps([${list}])`).join(";");
  return `const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=${files})))=>i.map(i=>d[i]);${mapDeps};${tail};`;
}

function d454Rules(t, headEntry) {
  const base = loadBuild(writeDist(t, BASE_HASH, { "index.html": preloadEntry(BASE_HASH) }));
  const head = loadBuild(writeDist(t, HEAD_HASH, { "index.html": headEntry }));
  return d454Verdict(base, head).rules.map((rule) => rule.pass);
}

test("M4: D454 passes a first screen whose only difference is preload order", (t) => {
  const reordered = preloadEntry(HEAD_HASH, { table: ["B", "A"], calls: ["1,0", "0"] });
  assert.deepEqual(d454Rules(t, reordered), [true, true, true, true]);
});

test("M4: each D454 rule fails on its own counterexample", (t) => {
  const otherFile = preloadEntry(HEAD_HASH, { table: ["A", "C"] });
  assert.equal(d454Rules(t, otherFile)[0], false, "① preload set differs");
  const oneByteMore = preloadEntry(HEAD_HASH, { tail: "x=10" });
  assert.equal(d454Rules(t, oneByteMore)[1], false, "② raw bytes differ");
  const sameSizeEdit = preloadEntry(HEAD_HASH, { tail: "x=2" });
  assert.deepEqual(
    d454Rules(t, sameSizeEdit).slice(1, 3),
    [true, false],
    "③ text differs at equal size",
  );
  const repetitive = loadBuild(
    writeDist(t, BASE_HASH, { "index.html": `x="${"a".repeat(400)}";` }),
  );
  const noisy = Array.from({ length: 400 }, (_, i) =>
    String.fromCharCode(97 + ((i * 7919) % 26)),
  ).join("");
  const varied = loadBuild(writeDist(t, HEAD_HASH, { "index.html": `x="${noisy}";` }));
  assert.equal(d454Verdict(repetitive, varied).rules[3].pass, false, "④ masked gzip-9 |Δ| > 10 B");
});

test("M5: a budget passes within and at its limit, fails above it, and unlisted items stay ±0", () => {
  const items = [
    { kind: "chunk", key: "src/A.tsx", base: 100, head: 108 },
    { kind: "chunk", key: "_common.js", base: 50, head: 51 },
  ];
  const verdicts = (limit) => {
    const { budgets } = parseBudgetArgs(["--chunk", `src/A.tsx=${limit}`]);
    return checkBudgets(items, budgets).map((row) => row.pass);
  };
  assert.deepEqual(verdicts("+10"), [true, false]);
  assert.deepEqual(verdicts("+8"), [true, false]);
  assert.deepEqual(verdicts("+7"), [false, false]);
});

// The boundaries are covered by the lightweight test above; this one only checks the exit codes.
test("M5: the exit code is 0 at the limit and 1 above it", (t) => {
  const grownText = `${chunkTexts(HEAD_HASH)["src/A.tsx"]}export const more=1;`;
  const baseDir = writeDist(t, BASE_HASH);
  const headDir = writeDist(t, HEAD_HASH, { "src/A.tsx": grownText });
  const gzipOf = (text) => assetBytes(Buffer.from(text)).gzip;
  const grown = gzipOf(grownText) - gzipOf(chunkTexts(BASE_HASH)["src/A.tsx"]);
  assert.ok(grown > 0);
  // Route A grows by the same bytes: its other chunk, _common, is unchanged.
  const exitCodeAt = (limit) => {
    const flags = ["--chunk", `src/A.tsx=+${limit}`, "--route", `src/A.tsx=+${limit}`];
    return compareDists(baseDir, headDir, parseBudgetArgs(flags).budgets).exitCode;
  };
  assert.equal(exitCodeAt(grown), EXIT_CODES.pass);
  assert.equal(exitCodeAt(grown - 1), EXIT_CODES.budgetFail);
});

test("M7: bundle-measure refuses short SHAs, branch names, an existing --work and unknown flags", () => {
  const exitCodeOf = (argv, pathExists = () => false) => {
    try {
      parseMeasureArgs(argv, pathExists);
    } catch (error) {
      return { exitCode: error.exitCode, message: error.message };
    }
    return { exitCode: EXIT_CODES.pass, message: "" };
  };
  const args = (base, extra = []) => ["--base", base, "--head", FULL_SHA, "--work", "w", ...extra];
  const shortSha = exitCodeOf(args(FULL_SHA.slice(0, 7)));
  assert.equal(shortSha.exitCode, EXIT_CODES.provenance);
  assert.match(shortSha.message, /not a full 40-character lowercase SHA/);
  assert.equal(exitCodeOf(args("main")).exitCode, EXIT_CODES.provenance);
  const existing = exitCodeOf(args(FULL_SHA), () => true);
  assert.equal(existing.exitCode, EXIT_CODES.provenance);
  assert.match(existing.message, /already exists/);
  const unknown = exitCodeOf(args(FULL_SHA, ["--verbose", "1"]));
  assert.equal(unknown.exitCode, EXIT_CODES.usage);
  assert.match(unknown.message, /unknown argument "--verbose"/);
  const optionAsValue = ["--base", FULL_SHA, "--head", FULL_SHA, "--work", "--unknown"];
  const missingWork = exitCodeOf(optionAsValue);
  assert.equal(missingWork.exitCode, EXIT_CODES.usage);
  assert.match(missingWork.message, /--work needs a value/);
  assert.equal(exitCodeOf(args(FULL_SHA)).exitCode, EXIT_CODES.pass);
});

// D1239: budgets text with the M7 arguments; noPathCheck fails if a path is checked first.
const MEASURE_ARGS = ["--base", FULL_SHA, "--head", FULL_SHA, "--work", "w"];
const BUDGET_FLAGS = [
  ...["--first-screen", "+84", "--first-screen-raw", "600", "--route", "src/A.tsx=+201"],
  ...["--chunk", "_common.js=7", "--chunk", "assets/index.css=±3", "--d454"],
];
const noPathCheck = (): boolean => {
  throw new Error("a path was checked before the budget input was refused");
};
const budgetsOf = (argv: string[]) => parseMeasureArgs(argv, () => false).budgets;
const withBudgetInput = (text: string) => [...MEASURE_ARGS, "--budget-input", text];
function exitCodeOf(run: () => unknown) {
  try {
    run();
  } catch (error) {
    return error.exitCode;
  }
  return EXIT_CODES.pass;
}

test("B1: --budget-input gives the same budgets as the equivalent budget flags", () => {
  const text =
    "--first-screen +84 --first-screen-raw 600\t--route src/A.tsx=+201\n--chunk _common.js=7\r\n--chunk assets/index.css=±3 --d454";
  assert.deepEqual(parseBudgetInput(text), BUDGET_FLAGS);
  assert.deepEqual(parseBudgetArgs(parseBudgetInput(text)), parseBudgetArgs(BUDGET_FLAGS));
  assert.deepEqual(budgetsOf(withBudgetInput(text)), budgetsOf([...MEASURE_ARGS, ...BUDGET_FLAGS]));
});

test("B2: only space, tab, LF and CR are whitespace; U+FEFF and U+00A0 are refused tokens", () => {
  for (const blank of ["", " \t\n\r "]) {
    assert.deepEqual(parseBudgetInput(blank), []);
    assert.deepEqual(budgetsOf(withBudgetInput(blank)), NO_BUDGETS);
  }
  for (const notBlank of ["\uFEFF", " \u00A0 "]) {
    assert.equal(
      exitCodeOf(() => parseBudgetInput(notBlank)),
      EXIT_CODES.usage,
      notBlank,
    );
  }
});

test("B3: --budget-input refuses other flags, unsafe keys, bad limits and repeated items before any path check", () => {
  const refused = [
    ...["--verbose", `--base ${FULL_SHA}`, "--work /tmp/x", "--budget-input --d454"],
    ...["--route src/A;.tsx=+1", "--chunk $x=+1", "--chunk `x`=+1", "--route a|b=+1"],
    ...["--route -x.tsx=+1", "--route src/A.tsx", "--first-screen 1kb"],
    ...["--route src/A.tsx=+1;echo", "--d454 --d454", "--first-screen +1 --first-screen 2"],
    "--route src/A.tsx=+1 --route src/A.tsx=+2",
    "--first-screen-raw +600 --first-screen-raw +600",
  ];
  for (const text of refused) {
    const run = () => parseMeasureArgs(withBudgetInput(text), noPathCheck);
    assert.equal(exitCodeOf(run), EXIT_CODES.usage, text);
  }
});

test("B4: --budget-input and direct budget flags together are a usage error before any path check", () => {
  let pathChecks = 0;
  const countPathChecks = () => {
    pathChecks += 1;
    return false;
  };
  const both = [...withBudgetInput("--chunk _common.js=+1"), "--route", "src/A.tsx=+1"];
  assert.equal(
    exitCodeOf(() => parseMeasureArgs(both, countPathChecks)),
    EXIT_CODES.usage,
  );
  const twice = [...withBudgetInput(""), "--budget-input", ""];
  assert.equal(
    exitCodeOf(() => parseMeasureArgs(twice, countPathChecks)),
    EXIT_CODES.usage,
  );
  const rawBoth = [...withBudgetInput("--first-screen-raw +600"), "--first-screen-raw", "+600"];
  assert.equal(
    exitCodeOf(() => parseMeasureArgs(rawBoth, countPathChecks)),
    EXIT_CODES.usage,
  );
  assert.equal(pathChecks, 0);
});

// D1324: the first screen's raw bytes as an item of its own. `pad` adds that many raw bytes to the entry.
const padded = (hash: string, pad: number) => `${chunkTexts(hash)["index.html"]}${";".repeat(pad)}`;
const RAW_BUDGETS = parseBudgetArgs([
  "--first-screen",
  "+200",
  "--first-screen-raw",
  "+600",
]).budgets;
function rawBudgetReport(t, { basePad = 0, headPad = 0 }, budgets = RAW_BUDGETS) {
  const baseDir = writeDist(t, BASE_HASH, { "index.html": padded(BASE_HASH, basePad) });
  const headDir = writeDist(t, HEAD_HASH, { "index.html": padded(HEAD_HASH, headPad) });
  const { lines, exitCode } = compareDists(baseDir, headDir, budgets);
  const rawRow = lines.find((line) => line.startsWith("| first-screen-raw |"));
  return { lines, exitCode, rawRow };
}

test("R1: --first-screen-raw +600 passes a raw Δ of +600 or less, fails +601 and passes any shrink", (t) => {
  const atLimit = rawBudgetReport(t, { headPad: 600 });
  assert.equal(atLimit.exitCode, EXIT_CODES.pass);
  assert.match(atLimit.rawRow ?? "", /\| \+600 \| \+600 \| PASS \|$/);
  const overLimit = rawBudgetReport(t, { headPad: 601 });
  assert.equal(overLimit.exitCode, EXIT_CODES.budgetFail);
  assert.match(overLimit.rawRow ?? "", /\| \+601 \| \+600 \| FAIL \|$/);
  const shrunk = rawBudgetReport(t, { basePad: 2000 });
  assert.equal(shrunk.exitCode, EXIT_CODES.pass);
  assert.match(shrunk.rawRow ?? "", /\| -2000 \| \+600 \| PASS \|$/);
  assert.ok(atLimit.lines.some((line) => line.startsWith("first-screen-raw is decided on raw B")));
});

test("R2: without --first-screen-raw there is no first-screen-raw item, row or note", (t) => {
  const { lines } = rawBudgetReport(t, { headPad: 1 }, NO_BUDGETS);
  assert.ok(!lines.some((line) => line.includes("first-screen-raw")));
});

test("R3: a passing --d454 exempts the gzip first screen but not first-screen-raw", () => {
  const items = [
    {
      kind: "first-screen",
      key: "first-screen",
      base: 100,
      head: 120,
      rawBase: 1000,
      rawHead: 1601,
    },
    { kind: "first-screen-raw", key: "first-screen-raw", base: 1000, head: 1601 },
  ];
  const { budgets } = parseBudgetArgs(["--d454", "--first-screen-raw", "+600"]);
  assert.deepEqual(
    checkBudgets(items, budgets, true).map((row) => row.pass),
    [true, false],
  );
});

// D1276 ⑤: head moves `payload` off the first screen (out of _shared) into _shell, which both routes load
// and src/shell-contract-entry.ts re-exports. `runtimeOnFirstScreen` adds a split runtime to the entry.
const incompressible = (length, step) =>
  Array.from({ length }, (_, index) => ((index * step) % 997).toString(36)).join("");
const MOVED_PAYLOAD = incompressible(300, 7919);
// The first-screen code that used the moved payload, which head no longer ships.
const MOVED_USAGE = incompressible(60, 6007);
const SHELL_ENTRY = "src/shell-contract-entry.ts";
function writeMovedOffDists(
  t,
  { shellPayload = MOVED_PAYLOAD, entryText = `export{shell}from"./shell-${HEAD_HASH}.js";` } = {},
  runtimeOnFirstScreen = false,
) {
  const sharedWith = (payload) =>
    `import"./deep-${BASE_HASH}.js";export const shared="${payload}";`;
  const baseDir = writeDist(t, BASE_HASH, {
    "_shared.js": sharedWith(MOVED_PAYLOAD + MOVED_USAGE),
  });
  const headDir = writeDist(t, HEAD_HASH, { "_shared.js": sharedWith("") });
  const manifestPath = join(headDir, ".vite/manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const addChunk = (key, name, text, extra = {}) => {
    manifest[key] = { file: `assets/${name}-${HEAD_HASH}.js`, imports: [], ...extra };
    writeFileSync(join(headDir, manifest[key].file), text);
  };
  addChunk(`_shell-${HEAD_HASH}.js`, "shell", `export const shell="${shellPayload}";`);
  addChunk(SHELL_ENTRY, "shell-contract-entry", entryText, {
    imports: [`_shell-${HEAD_HASH}.js`],
    isDynamicEntry: true,
  });
  for (const route of ["src/A.tsx", "src/B.tsx"])
    manifest[route].imports.push(`_shell-${HEAD_HASH}.js`);
  if (runtimeOnFirstScreen) {
    addChunk(`_rolldown-runtime-${HEAD_HASH}.js`, "rolldown-runtime", "export const r=1;");
    manifest["index.html"].imports.push(`_rolldown-runtime-${HEAD_HASH}.js`);
  }
  writeFileSync(manifestPath, JSON.stringify(manifest));
  return [baseDir, headDir];
}
const movedOff = (...flags: string[]) =>
  parseBudgetArgs(["--first-screen", "+0", MOVED_OFF_FLAG, "_shell.js", ...flags]).budgets;

test("MO1: a moved-off chunk is judged by each route's first screen + route and the all-chunk sum, each ≤ +64 B", (t) => {
  const { lines, exitCode } = compareDists(...writeMovedOffDists(t), movedOff());
  assert.equal(exitCode, EXIT_CODES.pass);
  const kinds = lines
    .filter((line) => /^\| (route|chunk).*\| (PASS|FAIL) \|$/.test(line))
    .map((line) => line.split(" | ")[0]);
  assert.deepEqual([...new Set(kinds)], ["| route-total", "| chunk-total", "| chunk"]);
  assert.ok(lines.some((line) => /^\| chunk \| assets\/index\.css \|/.test(line)));
  assert.ok(
    lines.some((line) =>
      /^_shell\.js: raw \d+ B, masked gzip-9 \d+ B; static closure of 2 \/ 2 lazy routes$/.test(
        line,
      ),
    ),
  );

  const grown = compareDists(
    ...writeMovedOffDists(t, { shellPayload: MOVED_PAYLOAD + incompressible(120, 4001) }),
    movedOff(),
  );
  assert.equal(grown.exitCode, EXIT_CODES.budgetFail);
  assert.ok(
    grown.lines.some((line) =>
      /^\| chunk-total \| all JS chunks \|.*\| \+64 \| FAIL \|$/.test(line),
    ),
  );
  assert.ok(
    grown.lines.some((line) => /^\| route-total \| src\/A\.tsx \|.*\| \+64 \| FAIL \|$/.test(line)),
  );
});

test("MO2: only the whitelisted chunk may be moved off, and only when head moved it off the first screen", (t) => {
  assert.deepEqual(MOVED_OFF_WHITELIST, ["_shell.js"]);
  for (const key of ["_common.js", "src/A.tsx", "_shell", ""]) {
    assert.equal(
      exitCodeOf(() => parseBudgetArgs([MOVED_OFF_FLAG, key])),
      EXIT_CODES.usage,
      key,
    );
    const input = withBudgetInput(`${MOVED_OFF_FLAG} ${key}`);
    assert.equal(
      exitCodeOf(() => parseMeasureArgs(input, () => false)),
      EXIT_CODES.usage,
      key,
    );
  }
  assert.equal(budgetsOf(withBudgetInput(`${MOVED_OFF_FLAG} _shell.js`)).movedOff, "_shell.js");
  const [baseDir, headDir] = writeMovedOffDists(t);
  for (const [from, to] of [
    [baseDir, baseDir],
    [headDir, headDir],
  ]) {
    assert.equal(
      exitCodeOf(() => compareDists(from, to, movedOff())),
      EXIT_CODES.usage,
    );
  }
  const routeBudget = movedOff("--route", "src/A.tsx=+100");
  assert.equal(
    exitCodeOf(() => compareDists(baseDir, headDir, routeBudget)),
    EXIT_CODES.usage,
  );
});

test("MO3: the re-export entry carries no code of its own and the runtime stays in the entry chunk (TL ruling on D1276 ⑤ (a))", (t) => {
  const guardLines = (lines: string[]) => lines.filter((line) => line.startsWith("guard "));
  const good = compareDists(...writeMovedOffDists(t), movedOff());
  assert.deepEqual(guardLines(good.lines), [
    `guard ${SHELL_ENTRY} only re-exports _shell.js (≤ 128 B raw): PASS`,
    "guard no _rolldown-runtime chunk on the first screen: PASS",
  ]);
  const withCode = `${"export const copied=1;".repeat(8)}export{shell}from"./shell-${HEAD_HASH}.js";`;
  const fat = compareDists(...writeMovedOffDists(t, { entryText: withCode }), movedOff());
  assert.equal(fat.exitCode, EXIT_CODES.budgetFail);
  assert.ok(
    fat.lines.includes(`guard ${SHELL_ENTRY} only re-exports _shell.js (≤ 128 B raw): FAIL`),
  );
  const split = compareDists(...writeMovedOffDists(t, {}, true), movedOff());
  assert.equal(split.exitCode, EXIT_CODES.budgetFail);
  assert.ok(split.lines.includes("guard no _rolldown-runtime chunk on the first screen: FAIL"));
});
