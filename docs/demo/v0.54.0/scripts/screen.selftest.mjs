// Self-test for screen.mjs; run: node --test docs/demo/v0.54.0/scripts/screen.selftest.mjs (not collected by Vitest).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { captureEntry, captureModules } from "./capture-source.mjs";
import { mustBeOnScreen, revealBottom, revealTop } from "./capture/placement.mjs";
import { REVEAL_MARGIN, bottomRevealMargin, placementProblem, tableRevealPlan } from "./screen.mjs";

const viewport = { width: 1440, height: 900 };

test("rejects the order line table that failed the v0.36.0 dry-run (y 995 in a 900 px viewport)", () => {
  const box = { x: 301, y: 995, width: 1040, height: 172 };
  assert.match(placementProblem("order line table", box, viewport), /order line table is not inside the viewport/u);
});

test("accepts the same table once its bottom sits REVEAL_MARGIN above the viewport bottom", () => {
  const box = { x: 301, y: viewport.height - REVEAL_MARGIN - 172, width: 1040, height: 172 };
  assert.equal(placementProblem("order line table", box, viewport), null);
});

test("says so when the element is taller than the viewport (D1305 ③)", () => {
  const box = { x: 0, y: 0, width: 1040, height: 1200 };
  assert.match(placementProblem("catalogue", box, viewport), /taller than the viewport.*title or first item/u);
});

test("plans a fitting table with margin min(REVEAL_MARGIN, viewport - height) and a taller one with the header-and-first-row fallback (v0.51.0 gate 2)", () => {
  assert.deepEqual(tableRevealPlan({ x: 280, y: 168, width: 1128, height: 808 }, viewport), { kind: "fit", margin: 92 });
  assert.deepEqual(tableRevealPlan({ x: 280, y: 400, width: 1128, height: 600 }, viewport), { kind: "fit", margin: REVEAL_MARGIN });
  assert.deepEqual(tableRevealPlan({ x: 0, y: -40, width: 1040, height: 300 }, viewport), { kind: "fit", margin: REVEAL_MARGIN });
  assert.deepEqual(tableRevealPlan({ x: 0, y: 0, width: 1040, height: 1200 }, viewport), { kind: "tall", margin: REVEAL_MARGIN });
  assert.equal(tableRevealPlan({ x: 280, y: 100, width: 1128, height: 700 }, viewport), null);
  assert.equal(tableRevealPlan(null, viewport), null);
});

/** A page and a table (or, with `tag`, another element) locator just detailed enough to drive mustBeOnScreen's table branch: scrolling moves `top` unless `stuck`; `coveredRows` / `covered` make the elementFromPoint probe hit another element. */
function tableStub({ height, top, stuck = false, covered = false, coveredRows = [], offset = 0, tag = "TABLE", topCovered = false }) {
  const state = { top, margins: [], bottomMargins: [], scrolled: [] };
  const answer = (isCovered) => (source) => (source.includes("table-probe") ? false : source.includes("elementFromPoint") ? (isCovered ? 'div "overlay"' : "") : undefined);
  const row = (index, isCovered) => ({
    first: () => row(index, isCovered),
    waitFor: async () => undefined,
    boundingBox: async () => ({ x: 280, y: state.top + 40 * index, width: 1128, height: 40 }),
    evaluate: async (fn) => answer(isCovered)(String(fn)),
    count: async () => 1,
  });
  const table = {
    first: () => table,
    last: () => table,
    waitFor: async () => undefined,
    boundingBox: async () => ({ x: 280, y: state.top, width: 1128, height }),
    evaluate: async (fn, margin) => {
      const source = String(fn);
      if (source.includes("elementFromPoint") && margin === true && topCovered) return 'div "top bar"';
      if (source.includes("table-probe")) return tag === "TABLE";
      if (source.includes("scrollMarginBottom")) {
        state.bottomMargins.push(margin);
        if (!stuck) state.top = viewport.height - margin - height;
        return undefined;
      }
      if (source.includes("scrollIntoView")) {
        state.margins.push(margin);
        if (!stuck) state.top = margin + offset;
        return undefined;
      }
      return answer(covered)(source);
    },
    locator: (selector) => (selector === "tr" || selector === ":scope > *" ? row(0, coveredRows.includes(0)) : row(2, coveredRows.includes(2))),
  };
  const page = {
    viewportSize: () => viewport,
    waitForTimeout: async () => undefined,
    evaluate: async (fn, delta) => {
      if (String(fn).includes("scrollPaddingTop")) return 48;
      if (!String(fn).includes("scrollBy")) throw new Error("unsupported page.evaluate");
      state.scrolled.push(delta);
      if (!stuck) state.top -= delta;
    },
  };
  return { page, table, state };
}

test("a table that fits but is cut below is scrolled with margin viewport - height, then passes the full check", async () => {
  const { page, table, state } = tableStub({ height: 808, top: 168 });
  await mustBeOnScreen(page, table, "MA-33 result table");
  assert.deepEqual(state.margins, [92]);
});

test("a fitting DIV (the real MA-33 anchor, .pp-results-body) that revealTop would land 48 px below the margin is settled to the margin and passes (v0.51.0 run 2)", async () => {
  const { page, table, state } = tableStub({ height: 808, top: 52, offset: 48, tag: "DIV" });
  await revealTop(page, table);
  await mustBeOnScreen(page, table, "MA-33 result table");
  assert.deepEqual(state.margins, [92]);
  assert.deepEqual(state.scrolled, [48]);
  assert.equal(state.top, 92);
});

test("bottomRevealMargin keeps REVEAL_MARGIN while the element stays below the top bar, shrinks to the free room, and leaves a taller element alone", () => {
  assert.equal(bottomRevealMargin(400, 900, 48), REVEAL_MARGIN);
  assert.equal(bottomRevealMargin(732, 900, 48), 120);
  assert.equal(bottomRevealMargin(772, 900, 48), 80);
  assert.equal(bottomRevealMargin(852, 900, 48), 0);
  assert.equal(bottomRevealMargin(853, 900, 48), REVEAL_MARGIN);
});

test("the quote region of v0.51.0 run 3 (772 px high with the ✦ panel open): revealBottom keeps its top below the 48 px top bar and the placement passes", async () => {
  const { page, table, state } = tableStub({ height: 772, top: 1018, tag: "DIV" });
  await revealBottom(page, table);
  assert.deepEqual(state.bottomMargins, [80]);
  assert.equal(state.top, 48);
  await mustBeOnScreen(page, table, "quote region");
});

test("the same region revealed with the old fixed margin sits at y 8 and its top edge is covered by the top bar", async () => {
  const { page, table } = tableStub({ height: 772, top: 8, tag: "DIV", topCovered: true });
  await assert.rejects(mustBeOnScreen(page, table, "quote region"), /quote region is covered by another element \(div "top bar"\)/u);
});

test("a result block taller than the viewport that is not a table (FA-38, 1082 px, v0.51.0 run 3) is scrolled to the margin and passes on its title", async () => {
  const { page, table, state } = tableStub({ height: 1082, top: 168, tag: "DIV" });
  await mustBeOnScreen(page, table, "FA-38 result");
  assert.deepEqual(state.margins, [REVEAL_MARGIN]);
});

test("FA-40 of v0.53.0 run 5 (a 856 px DIV at y 44 in a 900 px viewport under the 48 px bar) cannot fit below the bar: it is scrolled to REVEAL_MARGIN, not settled under the bar, and passes on its title", async () => {
  assert.deepEqual(tableRevealPlan({ x: 280, y: 44, width: 708, height: 856 }, viewport, 48), { kind: "tall", margin: REVEAL_MARGIN });
  assert.deepEqual(tableRevealPlan({ x: 280, y: 48, width: 708, height: 852 }, viewport, 48), null);
  const { page, table, state } = tableStub({ height: 856, top: 44, offset: 48, tag: "DIV" });
  await revealTop(page, table);
  await mustBeOnScreen(page, table, "FA-40 result");
  assert.deepEqual(state.margins, [REVEAL_MARGIN, REVEAL_MARGIN]);
  assert.deepEqual(state.scrolled, []);
  assert.equal(state.top, REVEAL_MARGIN + 48);
});

test("a result block taller than the viewport fails when its title is covered", async () => {
  const { page, table } = tableStub({ height: 1082, top: 168, tag: "DIV", coveredRows: [0] });
  await assert.rejects(mustBeOnScreen(page, table, "FA-38 result"), /FA-38 result title is covered by another element/u);
});

test("a fitting DIV that the page cannot scroll far enough still fails", async () => {
  const { page, table } = tableStub({ height: 808, top: 140, stuck: true, tag: "DIV" });
  await assert.rejects(mustBeOnScreen(page, table, "MA-33 result table"), /MA-33 result table is not inside the viewport/u);
});

test("a settled element whose top edge sits under the fixed top bar fails", async () => {
  const { page, table } = tableStub({ height: 808, top: 52, offset: 48, tag: "DIV", topCovered: true });
  await revealTop(page, table);
  await assert.rejects(mustBeOnScreen(page, table, "MA-33 result table"), /MA-33 result table is covered by another element \(div "top bar"\)/u);
});

test("a fitting table that stays cut below after the scroll still fails (no header-only fallback)", async () => {
  const { page, table } = tableStub({ height: 808, top: 168, stuck: true });
  await assert.rejects(mustBeOnScreen(page, table, "MA-33 result table"), /MA-33 result table is not inside the viewport/u);
});

test("a fitting table covered by another element still fails", async () => {
  const { page, table } = tableStub({ height: 808, top: 168, covered: true });
  await assert.rejects(mustBeOnScreen(page, table, "MA-33 result table"), /MA-33 result table is covered by another element/u);
});

test("a table taller than the viewport passes on a good header row and first data row", async () => {
  const { page, table, state } = tableStub({ height: 1200, top: 400 });
  await mustBeOnScreen(page, table, "catalogue");
  assert.deepEqual(state.margins, [REVEAL_MARGIN]);
});

test("a table taller than the viewport fails when its first data row is covered", async () => {
  const { page, table } = tableStub({ height: 1200, top: 400, coveredRows: [2] });
  await assert.rejects(mustBeOnScreen(page, table, "catalogue"), /catalogue first data row is covered by another element/u);
});
test("rejects a box cut at any edge or without a box", () => {
  assert.ok(placementProblem("t", { x: 0, y: -1, width: 10, height: 10 }, viewport));
  assert.ok(placementProblem("t", { x: 1435, y: 0, width: 10, height: 10 }, viewport));
  assert.ok(placementProblem("t", { x: 0, y: 895, width: 10, height: 10 }, viewport));
  assert.ok(placementProblem("t", null, viewport));
});

test("rejects a box cut off by its scroll container, or a container that could not be measured", () => {
  const box = { x: 10, y: 10, width: 100, height: 100 };
  assert.match(placementProblem("cell", box, viewport, { x: 10, y: 10, width: 100, height: 50 }), /cut off by its container/u);
  assert.match(placementProblem("cell", box, viewport, null), /cut off by its container/u);
  assert.equal(placementProblem("cell", box, viewport, { x: 0, y: 0, width: 200, height: 200 }), null);
});

test("a sub-pixel overshoot is not a cut, a whole pixel is", () => {
  const frame = { x: 16, y: 0, width: 358, height: 100 };
  assert.equal(placementProblem("cell", { x: 210.16, y: 10, width: 164, height: 40 }, viewport, frame), null);
  assert.match(placementProblem("cell", { x: 211, y: 10, width: 164, height: 40 }, viewport, frame), /cut off by its container/u);
});

test("only the entry runs the scenes, after every module of capture/ has been evaluated (TDZ guard)", () => {
  const lines = readFileSync(captureEntry, "utf8").trimEnd().split("\n");
  assert.equal(lines.at(-1), "await main();", "the entry must end with the top-level await main();");
  const running = captureModules().filter((file) => /^await main\(/mu.test(readFileSync(file, "utf8")));
  assert.deepEqual(running, []);
});
