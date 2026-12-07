import { afterAll, afterEach, beforeAll, describe, test } from "vitest";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { chromium, type Browser, type Page } from "playwright";
import {
  DEFAULT_DIALOG_SETTLE_MS,
  DEFAULT_DIALOG_TIMEOUT_MS,
  watchDialogs,
} from "../../../../scripts/r3/dialogs.mjs";

// A short `timeoutMs` for the never-opens case, and the bound on how long that failure may
// take: the limit plus headroom, well below the 5000 ms default (PROC-10 decision 5).
const SHORT_TIMEOUT_MS = 1000;
const SHORT_TIMEOUT_BOUND_MS = 2000;

const confirmStep = (respond: "accept" | "dismiss") => [
  { type: "confirm", respond, message: "leave?" },
];

test("exports the watcher and its defaults", () => {
  assert.equal(typeof watchDialogs, "function");
  assert.equal(DEFAULT_DIALOG_TIMEOUT_MS, 5000);
  assert.equal(DEFAULT_DIALOG_SETTLE_MS, 500);
});

test("rejects invalid expectations before acting", async () => {
  const page = new EventEmitter();
  let acted = false;
  const act = async () => {
    acted = true;
  };
  const dialogs = watchDialogs(page);
  const invalid: [unknown, object, RegExp][] = [
    [[{ type: "toast", respond: "accept" }], {}, /^step "bad": expected\[0\]\.type "toast"/],
    [[{ type: "confirm", respond: "ok" }], {}, /^step "bad": expected\[0\]\.respond "ok"/],
    [[], { timeoutMs: 0 }, /^step "bad": timeoutMs must be a positive integer/],
    [[], { settleMs: 1.5 }, /^step "bad": settleMs must be a positive integer/],
  ];
  for (const [expected, options, message] of invalid) {
    const isExpected = (error: unknown) =>
      error instanceof TypeError && message.test(error.message);
    await assert.rejects(async () => dialogs.step("bad", act, expected, options), isExpected);
  }
  assert.equal(acted, false);
  assert.throws(() => watchDialogs(page), /already has a dialog listener/);
  assert.throws(() => watchDialogs(new EventEmitter(), { settleMs: -1 }), TypeError);
  dialogs.close();
});

test("fails when the dialog response is rejected", async () => {
  const page = new EventEmitter();
  const dialogs = watchDialogs(page, { settleMs: 1 });
  const closedPage = async () => {
    throw new Error("Target page closed");
  };
  const dialog = { type: () => "confirm", message: () => "leave?", accept: closedPage };
  const opensDialog = async () => {
    page.emit("dialog", dialog);
  };
  await assert.rejects(dialogs.step("answer", opensDialog, confirmStep("accept")), {
    message:
      'step "answer": 期待 1、实际 1 (confirm accept failed: Target page closed); ' +
      'dialogs: confirm "leave?" -> accept',
  });
  dialogs.close();
});

describe("in Chrome", () => {
  let browser: Browser;
  let page: Page | undefined;

  beforeAll(async () => {
    browser = await chromium.launch({ channel: "chrome", headless: true });
  });
  afterEach(async () => {
    await page?.close();
    page = undefined;
  });
  afterAll(async () => {
    await browser?.close();
  });

  /** Opens a page whose focused button runs `onPress`; `step` presses Enter as one step. */
  async function openPressPage(onPress: string) {
    page = await browser.newPage();
    await page.setContent(`<button id="go">go</button><output id="result"></output>
      <script>document.getElementById("go").onclick = () => { ${onPress} };</script>`);
    await page.focus("#go");
    const dialogs = watchDialogs(page);
    const target = page;
    return {
      step: (expected: object[], options?: object) =>
        dialogs.step("press go", () => target.keyboard.press("Enter"), expected, options),
      result: () => target.textContent("#result"),
    };
  }

  async function pressStep(onPress: string, expected: object[], options?: object) {
    const run = await openPressPage(onPress);
    return { step: run.step(expected, options), result: run.result };
  }

  const writeConfirm = 'document.getElementById("result").textContent = String(confirm("leave?"));';

  test("accepts an expected confirm", async () => {
    const run = await pressStep(writeConfirm, confirmStep("accept"));
    assert.deepEqual(await run.step, [{ type: "confirm", message: "leave?", response: "accept" }]);
    assert.equal(await run.result(), "true");
  });

  test("dismisses an expected confirm", async () => {
    const run = await pressStep(writeConfirm, confirmStep("dismiss"));
    assert.deepEqual(await run.step, [{ type: "confirm", message: "leave?", response: "dismiss" }]);
    assert.equal(await run.result(), "false");
  });

  /** The step's error text: dialog counts, the reason, then every dialog seen. */
  const stepFailure = (counts: string, reason: string, dialogs: string) => ({
    message: `step "press go": ${counts} (${reason}); dialogs: ${dialogs}`,
  });

  test("matches RegExp expectations from the start, keeping the caller's lastIndex", async () => {
    const run = await openPressPage(writeConfirm);
    const leave = /leave/g;
    const expected = [{ type: "confirm", respond: "accept", message: leave }];
    const accepted = [{ type: "confirm", message: "leave?", response: "accept" }];
    assert.deepEqual(await run.step(expected), accepted);
    assert.deepEqual(await run.step(expected), accepted);
    assert.equal(leave.lastIndex, 0);
    // Sticky still anchors at 0: /eave/y must not match "leave?", even from the caller's index 1.
    const eave = /eave/y;
    eave.lastIndex = 1;
    const sticky = [{ type: "confirm", respond: "accept", message: eave }];
    const dismissed = 'confirm "leave?" -> dismiss';
    const mismatch = "confirm message does not match /eave/y";
    await assert.rejects(run.step(sticky), stepFailure("期待 1、实际 1", mismatch, dismissed));
    assert.equal(eave.lastIndex, 1);
  });

  test("fails on an unexpected dialog", async () => {
    const run = await pressStep('alert("unexpected-alert");', []);
    const alert = 'alert "unexpected-alert" -> dismiss';
    await assert.rejects(run.step, stepFailure("期待 0、实际 1", "unexpected alert", alert));
  });

  test("fails when a step asks twice", async () => {
    const run = await pressStep('confirm("leave?"); confirm("leave?");', confirmStep("accept"));
    const both = 'confirm "leave?" -> accept; confirm "leave?" -> dismiss';
    await assert.rejects(run.step, stepFailure("期待 1、实际 2", "unexpected confirm", both));
  });

  test("times out when an expected dialog never opens", async () => {
    // The bound covers the step alone; opening the page is setup, not part of the wait.
    const run = await openPressPage("");
    const started = Date.now();
    const step = run.step(confirmStep("accept"), { timeoutMs: SHORT_TIMEOUT_MS });
    const reason = `timed out within ${SHORT_TIMEOUT_MS} ms`;
    await assert.rejects(step, stepFailure("期待 1、实际 0", reason, "none"));
    const elapsed = Date.now() - started;
    assert.ok(elapsed < SHORT_TIMEOUT_BOUND_MS, `took ${elapsed} ms`);
  });
});
