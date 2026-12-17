// Self-test for screen.mjs; run: node --test docs/demo/v0.47.0/scripts/screen.selftest.mjs (not collected by Vitest).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { REVEAL_MARGIN, placementProblem } from "./screen.mjs";

const viewport = { width: 1440, height: 900 };

test("rejects the order line table that failed the v0.36.0 dry-run (y 995 in a 900 px viewport)", () => {
  const box = { x: 301, y: 995, width: 1040, height: 172 };
  assert.match(placementProblem("order line table", box, viewport), /order line table is not inside the viewport/u);
});

test("accepts the same table once its bottom sits REVEAL_MARGIN above the viewport bottom", () => {
  const box = { x: 301, y: viewport.height - REVEAL_MARGIN - 172, width: 1040, height: 172 };
  assert.equal(placementProblem("order line table", box, viewport), null);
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

test("capture script declares every top-level const/let/var before the scenes start (TDZ guard)", () => {
  const lines = readFileSync(new URL("./capture-v0.47.0.mjs", import.meta.url), "utf8").split("\n");
  const start = lines.findIndex((line) => line.startsWith("await main();"));
  assert.ok(start > 0, "top-level await main(); that runs the scenes not found");
  const late = lines
    .map((line, index) => ({ line, index }))
    .filter(({ line, index }) => index > start && /^(const|let|var) /u.test(line));
  assert.deepEqual(late.map(({ line, index }) => `${index + 1}: ${line.slice(0, 60)}`), []);
});