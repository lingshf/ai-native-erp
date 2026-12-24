// FAMA-95 (D1353): helpers for the gradual supply page tests, as FAMA-93's
// safety-stock-support.tsx. The app, the stubbed ✦ endpoint and the panel's controls are
// FAMA-42's, imported from its support file; the result table is read in
// gradual-supply-tables.ts and re-exported here. This adds the page, its fields, FA-36's
// field-naming reasons (D1280 ②), a whole-input fill, the no-result
// check shared by the page and field tests and the task's changes (task "异步事件表": Km 5,400, b,
// buying is cheaper; annual demand "3600.0", `invalid`; daily output 10, the whole-set rule, case
// x1; Km cleared, `required`). The field-error cases are in gradual-supply-field-cases.ts.
import type { GradualSupplyField } from "@erp/core/contracts/gradual-supply";
import {
  type GradualSupplyContrast,
  type GradualSupplySampleInputs,
  ma44Contrasts,
  ma44Inputs,
  ma44RuleBreaks,
} from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fieldId } from "../src/gradual-supply/gradual-supply-inputs.tsx";
import { gradualSupplyZh as zh } from "../src/gradual-supply/gradual-supply-labels.ts";
import { prefer, press } from "./bank-reconciliation-support.ts";
import { claims, type Text, tables } from "./gradual-supply-tables.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  type,
} from "./support-allocation-support.tsx";

export { press, tab } from "./bank-reconciliation-support.ts";
export * from "./gradual-supply-tables.ts";
export {
  answer,
  cancel,
  collapse,
  type Fetcher,
  held,
  holdReply,
  panel,
  panelAlert,
  type Reply,
  refusal,
  send,
  sentBodies,
  settle,
  signals,
  switchCompany,
  type,
} from "./support-allocation-support.tsx";

type AppComponent = typeof App;

/**
 * Renders the app on the page; `query` such as `?sample=MA-44`; `Root` after a module reset;
 * `teaching` turns the teaching tip on.
 */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
  teaching = false,
) {
  window.history.replaceState(null, "", `/#/management/gradual-supply${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", teaching, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["gs.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: GradualSupplyField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: GradualSupplyField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;
/** Every field marked invalid. */
export const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["gs.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["gs.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".gs-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: GradualSupplyField, t: Text = zh) =>
  t["gs.fixField"].replace("{field}", t[`gs.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: GradualSupplyField, t: Text = zh) =>
  t["gs.missingField"].replace("{field}", t[`gs.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".gs-results .gs-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** b: Km 5,400 makes buying cheaper in total. */
const { highSetup } = ma44Contrasts;
/** x1: daily output 10, equal to the daily usage, the whole-set rule output_not_above_usage. */
const ruleX1 = ma44RuleBreaks[0];

/** Km 5,400 (b): buying costs less in total. */
export const costlyChange = () => type(input("setupCost"), highSetup.inputs.setupCost);
/** Km back to the sample's 600. */
export const mendSetupCost = () => type(input("setupCost"), ma44Inputs.setupCost);
/** Km cleared: `required` (row i). */
export const clearSetupCost = () => type(input("setupCost"), "");
/** D "3600.0": the annual demand is whole, so a decimal point is `invalid` (a′). */
export const decimalDemand = () => type(input("annualDemand"), "3600.0");
/** D back to the sample's 3600. */
export const mendDemand = () => type(input("annualDemand"), ma44Inputs.annualDemand);
/** p 10 (case x1): the daily output equals the daily usage, the whole-set rule. */
export const breakRule = () => type(input("dailyOutput"), ruleX1?.inputs.dailyOutput ?? "");
/** p back to the sample's 50: mends the whole-set rule. */
export const mendRule = () => type(input("dailyOutput"), ma44Inputs.dailyOutput);

/** Types a whole input into the form, as a student would. */
export function fill(inputs: GradualSupplySampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as GradualSupplyField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: GradualSupplyContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** MA-44 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-44");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Focus on the open panel's collapse button. */
export const focusInPanel = () =>
  within(panel() as HTMLElement)
    .getByRole("button", { name: interpretLabels.zh.collapse })
    .focus();

/** ✦ cannot be opened again: neither a click, Esc nor Enter brings the panel back. */
export function expectNoReopen() {
  fireEvent.keyDown(explain(), { key: "Escape" });
  expect(panel()).toBeNull();
  explain().focus();
  press("Enter");
  expect(panel()).toBeNull();
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(tables()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
