// FAMA-93 (D1348): helpers for the safety stock page tests, as FAMA-91's
// working-capital-financing-support.tsx. The app, the stubbed ✦ endpoint and the panel's controls
// are FAMA-42's, imported from its support file; the result tables are read in
// safety-stock-tables.ts and re-exported here. This adds the page, its fields, FA-36's
// field-naming reasons (D1280 ②), a whole-input fill, the no-result check shared by the page and
// field tests and the task's changes (task "异步事件表": Ku 40, b, no stockout left; demand 1
// "80.0", `invalid`; probability 5 4.99, the whole-set rule, case x1; Ku cleared, `required`).
// The field-error cases are in safety-stock-field-cases.ts.
import type { SafetyStockField } from "@erp/core/contracts/safety-stock";
import {
  ma43Contrasts,
  ma43Inputs,
  ma43RuleBreaks,
  type SafetyStockContrast,
  type SafetyStockSampleInputs,
} from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fieldId } from "../src/safety-stock/safety-stock-inputs.tsx";
import { safetyStockZh as zh } from "../src/safety-stock/safety-stock-labels.ts";
import { prefer, press } from "./bank-reconciliation-support.ts";
import { claims, type Text, tables } from "./safety-stock-tables.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  type,
} from "./support-allocation-support.tsx";

export { press, tab } from "./bank-reconciliation-support.ts";
export * from "./safety-stock-tables.ts";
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
 * Renders the app on the page; `query` such as `?sample=MA-43`; `Root` after a module reset;
 * `teaching` turns the teaching tip on.
 */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
  teaching = false,
) {
  window.history.replaceState(null, "", `/#/management/safety-stock${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", teaching, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["ss.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: SafetyStockField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: SafetyStockField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;
/** Every field marked invalid. */
export const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["ss.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["ss.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".ss-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: SafetyStockField, t: Text = zh) =>
  t["ss.fixField"].replace("{field}", t[`ss.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: SafetyStockField, t: Text = zh) =>
  t["ss.missingField"].replace("{field}", t[`ss.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".ss-results .ss-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** b: Ku 40 makes 20 of safety stock lowest, with no shortage left. */
const { costlyStockout } = ma43Contrasts;
/** x1: probability 5 4.99, the whole-set rule probability_sum. */
const ruleX1 = ma43RuleBreaks[0];

/** Ku 40 (b): the lowest option holds 20 and expects no shortage. */
export const costlyChange = () =>
  type(input("stockoutCostPerUnit"), costlyStockout.inputs.stockoutCostPerUnit);
/** Ku back to the sample's 4. */
export const mendStockoutCost = () =>
  type(input("stockoutCostPerUnit"), ma43Inputs.stockoutCostPerUnit);
/** Ku cleared: `required` (row i). */
export const clearStockoutCost = () => type(input("stockoutCostPerUnit"), "");
/** Demand 1 "80.0": a demand level is whole, so a decimal point is `invalid` (a′). */
export const decimalDemand = () => type(input("demand1"), "80.0");
/** Demand 1 back to the sample's 80. */
export const mendDemand = () => type(input("demand1"), ma43Inputs.demand1);
/** Probability 5 4.99 (case x1): the probabilities add up to 99.99%, the whole-set rule. */
export const breakRule = () => type(input("probability5"), ruleX1?.inputs.probability5 ?? "");
/** Probability 5 back to the sample's 5: mends the whole-set rule. */
export const mendRule = () => type(input("probability5"), ma43Inputs.probability5);

/** Types a whole input into the form, as a student would. */
export function fill(inputs: SafetyStockSampleInputs) {
  for (const [name, value] of Object.entries(inputs)) type(input(name as SafetyStockField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: SafetyStockContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** MA-43 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-43");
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
