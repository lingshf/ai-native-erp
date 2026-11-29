/**
 * R3 dialog handling (D678): every dialog an R3 script meets is declared per step.
 *
 *   import { watchDialogs } from "../../scripts/r3/dialogs.mjs";
 *
 *   const dialogs = watchDialogs(page); // before any other page action
 *   await dialogs.step("leave dirty order", () => page.keyboard.press("Enter"), [
 *     { type: "confirm", respond: "accept", message: /unsaved/ },
 *   ]);
 *   await dialogs.step("open list", () => page.click("#list"), []); // no dialog allowed
 *   dialogs.close();
 *
 * A step fails as soon as a dialog it did not declare opens (the dialog is dismissed, and
 * the step still fails), when the declared dialogs do not all open within `timeoutMs`, or
 * when an extra one opens within `settleMs` after them. Dialogs outside any step fail the
 * next `step()` or `close()`. A step succeeds only after every accept/dismiss it sent has
 * completed; a rejected response fails the step. The listener never awaits keyboard, mouse
 * or page actions, so a step whose action awaits the key press that opens the dialog cannot
 * deadlock (D669).
 */

export const DEFAULT_DIALOG_TIMEOUT_MS = 5000;
export const DEFAULT_DIALOG_SETTLE_MS = 500;

const DIALOG_TYPES = ["alert", "confirm", "prompt", "beforeunload"];
const RESPONSES = ["accept", "dismiss"];
const LIMIT_KEYS = ["timeoutMs", "settleMs"];

/**
 * @typedef {"alert" | "confirm" | "prompt" | "beforeunload"} DialogType
 * @typedef {"accept" | "dismiss"} DialogResponse
 * @typedef {{ type: DialogType, respond: DialogResponse, message?: string | RegExp }} Expected
 * @typedef {{ type: string, message: string, response: DialogResponse }} SeenDialog
 * @typedef {{ timeoutMs?: number, settleMs?: number }} DialogLimits
 */

/**
 * Registers the page's only `dialog` listener and returns the step runner.
 * @param {import("playwright").Page} page
 * @param {DialogLimits} [options]
 */
export function watchDialogs(page, options = {}) {
  if (page.listenerCount("dialog") > 0) {
    throw new Error("watchDialogs: the page already has a dialog listener; use one watcher");
  }
  const defaults = readLimits("watchDialogs", options, {
    timeoutMs: DEFAULT_DIALOG_TIMEOUT_MS,
    settleMs: DEFAULT_DIALOG_SETTLE_MS,
  });
  const state = { current: null, strays: [] };
  const listener = (dialog) => onDialog(state, dialog);
  page.on("dialog", listener);
  return {
    /**
     * @param {string} name
     * @param {() => Promise<unknown>} action
     * @param {Expected[]} expected
     * @param {DialogLimits} [stepOptions]
     * @returns {Promise<SeenDialog[]>}
     */
    step: (name, action, expected, stepOptions = {}) => {
      const limits = readLimits(`step "${name}"`, stepOptions, defaults);
      return runStep(state, { name, action, expected, limits });
    },
    close: () => {
      page.off("dialog", listener);
      throwStrays(state);
    },
  };
}

function onDialog(state, dialog) {
  const step = state.current;
  const seen = { type: dialog.type(), message: dialog.message() };
  const expectation = step?.expected[step.seen.length];
  const problem = step ? dialogProblem(expectation, seen) : "no step in progress";
  const response = problem ? "dismiss" : expectation.respond;
  // Not awaited: awaiting here would hold up the next dialog. The step tracks it instead.
  const responded = dialog[response]();
  if (!step) {
    responded.catch(() => {}); // already reported as a stray by the next step() or close()
    state.strays.push(describeDialog({ ...seen, response }));
    return;
  }
  step.seen.push({ ...seen, response });
  trackResponse(step, responded, `${seen.type} ${response}`);
  if (problem) fail(step, stepError(step, problem));
  else step.wake();
}

function trackResponse(step, responded, what) {
  step.responding += 1;
  responded.then(
    () => {
      step.responding -= 1;
      step.wake();
    },
    (error) => fail(step, stepError(step, `${what} failed: ${error?.message ?? error}`, error)),
  );
}

function dialogProblem(expectation, seen) {
  if (!expectation) return `unexpected ${seen.type}`;
  if (seen.type !== expectation.type) return `expected a ${expectation.type}, got a ${seen.type}`;
  if (!messageMatches(expectation.message, seen.message)) {
    return `${seen.type} message does not match ${String(expectation.message)}`;
  }
  return null;
}

function messageMatches(pattern, message) {
  if (pattern === undefined) return true;
  if (typeof pattern === "string") return message === pattern;
  // A copy with the same flags, matched from the start: the caller's lastIndex is never used.
  const copy = new RegExp(pattern);
  copy.lastIndex = 0;
  return copy.test(message);
}

async function runStep(state, { name, action, expected, limits }) {
  validateStep(name, action, expected);
  if (state.current) {
    throw new Error(`step "${name}": step "${state.current.name}" is still running`);
  }
  throwStrays(state);
  const step = createStep(name, expected);
  state.current = step;
  try {
    startAction(step, action);
    await waitForDialogs(step, limits);
    return step.seen;
  } finally {
    state.current = null;
  }
}

function createStep(name, expected) {
  return {
    name,
    expected,
    seen: [],
    responding: 0,
    actionDone: false,
    failure: null,
    wake: () => {},
  };
}

function startAction(step, action) {
  Promise.resolve()
    .then(action)
    .then(
      () => {
        step.actionDone = true;
        step.wake();
      },
      (error) => fail(step, stepError(step, `action failed: ${error?.message ?? error}`, error)),
    );
}

function fail(step, error) {
  step.failure ??= error;
  step.wake();
}

/** Waits until the action finished and every declared dialog opened, then settles. */
async function waitForDialogs(step, { timeoutMs, settleMs }) {
  const complete = () =>
    step.actionDone && step.responding === 0 && step.seen.length >= step.expected.length;
  const reached = await waitUntil(step, complete, Date.now() + timeoutMs);
  if (!reached) throw stepError(step, `${pendingReason(step)} within ${timeoutMs} ms`);
  await waitUntil(step, () => false, Date.now() + settleMs);
}

function pendingReason(step) {
  if (!step.actionDone) return "action did not finish";
  if (step.responding > 0) return "dialog response did not finish";
  return "timed out";
}

/** Resolves true once `done()` holds, false at `deadline`; throws the step's failure at once. */
async function waitUntil(step, done, deadline) {
  for (;;) {
    if (step.failure) throw step.failure;
    if (done()) return true;
    const remaining = deadline - Date.now();
    if (remaining <= 0) return false;
    await nextWake(step, remaining);
  }
}

function nextWake(step, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    step.wake = () => {
      clearTimeout(timer);
      resolve();
    };
  });
}

function throwStrays(state) {
  if (state.strays.length === 0) return;
  const strays = state.strays.splice(0);
  throw new Error(`dialog outside any step: ${strays.join("; ")}`);
}

function stepError(step, reason, cause) {
  const seen = step.seen.map(describeDialog).join("; ") || "none";
  const counts = `期待 ${step.expected.length}、实际 ${step.seen.length}`;
  const message = `step "${step.name}": ${counts} (${reason}); dialogs: ${seen}`;
  return cause === undefined ? new Error(message) : new Error(message, { cause });
}

function describeDialog({ type, message, response }) {
  return `${type} ${JSON.stringify(message)} -> ${response}`;
}

function validateStep(name, action, expected) {
  if (typeof action !== "function") {
    throw new TypeError(`step "${name}": action must be a function`);
  }
  if (!Array.isArray(expected)) throw new TypeError(`step "${name}": expected must be an array`);
  for (const [index, dialog] of expected.entries()) validateExpectation(name, dialog, index);
}

function validateExpectation(name, dialog, index) {
  const where = `step "${name}": expected[${index}]`;
  requireOneOf(`${where}.type`, dialog?.type, DIALOG_TYPES);
  requireOneOf(`${where}.respond`, dialog.respond, RESPONSES);
  const { message } = dialog;
  if (message !== undefined && typeof message !== "string" && !(message instanceof RegExp)) {
    throw new TypeError(`${where}.message must be a string or RegExp`);
  }
}

function requireOneOf(field, value, allowed) {
  if (!allowed.includes(value)) {
    throw new TypeError(`${field} ${JSON.stringify(value)} is not one of ${allowed.join(", ")}`);
  }
}

function readLimits(context, options, defaults) {
  const limits = { ...defaults };
  for (const key of LIMIT_KEYS) {
    const value = options[key];
    if (value === undefined) continue;
    if (!Number.isInteger(value) || value <= 0) {
      throw new TypeError(`${context}: ${key} must be a positive integer, got ${String(value)}`);
    }
    limits[key] = value;
  }
  return limits;
}
