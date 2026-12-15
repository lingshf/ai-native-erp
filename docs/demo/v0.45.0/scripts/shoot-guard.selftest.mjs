// Self-test for shoot-guard.mjs; run: node --test docs/demo/v0.29.0/scripts/shoot-guard.selftest.mjs (not collected by Vitest).
import assert from "node:assert/strict";
import { test } from "node:test";
import { guardedShot } from "./shoot-guard.mjs";

function harness({ presentAtCapture }) {
  const events = [];
  let present = true;
  return {
    events,
    run: () =>
      guardedShot({
        settle: async () => events.push("settle"),
        check: async (when) => {
          events.push(`check:${when}:${present}`);
          if (!present) throw new Error(`assertion failed: ratio tables missing ${when}`);
        },
        capture: async () => {
          events.push("capture");
          present = presentAtCapture;
        },
        record: () => events.push("record"),
      }),
  };
}

test("records only after settle, check, capture and re-check all pass", async () => {
  const h = harness({ presentAtCapture: true });
  await h.run();
  assert.deepEqual(h.events, ["settle", "check:before the shot:true", "capture", "check:after the shot:true", "record"]);
});

test("ratio tables missing at the capture moment: fails and records nothing", async () => {
  const h = harness({ presentAtCapture: false });
  await assert.rejects(h.run, /missing after the shot/u);
  assert.ok(!h.events.includes("record"));
});

test("a failing check before the shot stops before the capture", async () => {
  const events = [];
  await assert.rejects(
    () =>
      guardedShot({
        settle: async () => {},
        check: async () => {
          throw new Error("missing before the shot");
        },
        capture: async () => events.push("capture"),
        record: () => events.push("record"),
      }),
    /missing before the shot/u,
  );
  assert.deepEqual(events, []);
});
