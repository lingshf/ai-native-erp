// FAMA-99 (D1365): helpers for the capital structure page tests, as FAMA-97's
// unequal-life-projects-support.tsx. The app, the stubbed ✦ endpoint and the panel's controls are
// FAMA-42's, imported from its support file; the result is read in capital-structure-tables.ts
// and re-exported here. This adds the page, its fields, the field-naming reasons (D1280 ②), a
// whole-input fill, the no-result check shared by the page and field tests and the task's changes
// (task "异步事件表": β3 1.50, b, plan 3 is best; T "25%", `invalid`; Rm 6, the whole-set rule,
// case x1; EBIT cleared, `required`). The field-error cases are in
// capital-structure-field-cases.ts.
import type { CapitalStructureField } from "@erp/core/contracts/capital-structure";
import {
  type CapitalStructureContrast,
  type CapitalStructureSampleInputs,
  ma46Contrasts,
  ma46Inputs,
  ma46RuleBreaks,
} from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fieldId } from "../src/capital-structure/capital-structure-inputs.tsx";
import { capitalStructureZh as zh } from "../src/capital-structure/capital-structure-labels.ts";
import { prefer, press } from "./bank-reconciliation-support.ts";
import { claims, type Text, tables } from "./capital-structure-tables.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  type,
} from "./support-allocation-support.tsx";

export { press, tab } from "./bank-reconciliation-support.ts";
export * from "./capital-structure-tables.ts";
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
 * Renders the app on the page; `query` such as `?sample=MA-46`; `Root` after a module reset;
 * `teaching` turns the teaching tip on.
 */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
  teaching = false,
) {
  window.history.replaceState(null, "", `/#/management/capital-structure${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", teaching, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["csd.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: CapitalStructureField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: CapitalStructureField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;
/** Every field marked invalid. */
export const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["csd.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["csd.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".csd-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: CapitalStructureField, t: Text = zh) =>
  t["csd.fixField"].replace("{field}", t[`csd.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: CapitalStructureField, t: Text = zh) =>
  t["csd.missingField"].replace("{field}", t[`csd.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".csd-results .csd-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** b: β3 1.50 makes plan 3 the best. */
const { mostDebtBest } = ma46Contrasts;
/** x1: Rm 6, equal to Rf, the whole-set rule market_not_above_risk_free. */
const ruleX1 = ma46RuleBreaks[0];

/** β3 1.50 (b): plan 3 is best. */
export const choiceChange = () => type(input("beta3"), mostDebtBest.inputs.beta3);
/** β3 back to the sample's 1.8. */
export const mendBeta3 = () => type(input("beta3"), ma46Inputs.beta3);
/** EBIT cleared: `required` (row i). */
export const clearEbit = () => type(input("ebit"), "");
/** EBIT back to the sample's 5,000,000. */
export const mendEbit = () => type(input("ebit"), ma46Inputs.ebit);
/** T "25%": a sign is `invalid` (a′). */
export const percentTax = () => type(input("taxRate"), "25%");
/** T back to the sample's 25. */
export const mendTax = () => type(input("taxRate"), ma46Inputs.taxRate);
/** Rm 6 (case x1): the market return equals the risk-free rate, the whole-set rule. */
export const breakRule = () => type(input("marketReturn"), ruleX1?.inputs.marketReturn ?? "");
/** Rm back to the sample's 10: mends the whole-set rule. */
export const mendRule = () => type(input("marketReturn"), ma46Inputs.marketReturn);

/** Types a whole input into the form, as a student would. */
export function fill(inputs: CapitalStructureSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as CapitalStructureField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: CapitalStructureContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** MA-46 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-46");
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
