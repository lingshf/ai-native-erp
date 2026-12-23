// FAMA-91 (D1341): helpers for the working capital financing page tests, as FAMA-89's
// managerial-statement-analysis-support.tsx. The app, the stubbed ✦ endpoint and the panel's
// controls are FAMA-42's, imported from its support file; the result tables are read in
// working-capital-financing-tables.ts and re-exported here. This adds the page, its fields,
// FA-36's field-naming reasons (D1280 ②), a whole-input fill, the no-result check shared by the
// page and field tests and the task's changes (task "异步事件表": EQ 3,000,000, b, aggressive;
// EQ "4,000,000", `invalid`; LA 7,500,000.01, the whole-set rule, case x1; EQ cleared, `required`).
import type { WorkingCapitalFinancingField } from "@erp/core/contracts/working-capital-financing";
import {
  ma42Contrasts,
  ma42Inputs,
  ma42RuleBreaks,
  type WorkingCapitalFinancingContrast,
  type WorkingCapitalFinancingSampleInputs,
} from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fieldId } from "../src/working-capital-financing/working-capital-financing-inputs.tsx";
import { workingCapitalFinancingZh as zh } from "../src/working-capital-financing/working-capital-financing-labels.ts";
import { prefer, press } from "./bank-reconciliation-support.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  type,
} from "./support-allocation-support.tsx";
import { claims, type Text, tables } from "./working-capital-financing-tables.ts";

export { press, tab } from "./bank-reconciliation-support.ts";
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
export * from "./working-capital-financing-tables.ts";

type AppComponent = typeof App;

/**
 * Renders the app on the page; `query` such as `?sample=MA-42`; `Root` after a module reset;
 * `teaching` turns the teaching tip on.
 */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
  teaching = false,
) {
  window.history.replaceState(null, "", `/#/management/working-capital-financing${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", teaching, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["wcf.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: WorkingCapitalFinancingField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: WorkingCapitalFinancingField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["wcf.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["wcf.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".wcf-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: WorkingCapitalFinancingField, t: Text = zh) =>
  t["wcf.fixField"].replace("{field}", t[`wcf.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: WorkingCapitalFinancingField, t: Text = zh) =>
  t["wcf.missingField"].replace("{field}", t[`wcf.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".wcf-results .wcf-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

const { aggressive } = ma42Contrasts;
/** x1: LA 7,500,000.01, the whole-set rule long_term_assets_not_covered. */
const ruleX1 = ma42RuleBreaks[0];

/** EQ 3,000,000 (b): the strategy becomes aggressive. */
export const aggressiveChange = () => type(input("equity"), aggressive.inputs.equity);
/** EQ back to the sample's 4,000,000. */
export const mendEquity = () => type(input("equity"), ma42Inputs.equity);
/** EQ "4,000,000": a group separator is `invalid` (a′). */
export const commaEquity = () => type(input("equity"), "4,000,000");
/** LA 7,500,000.01 (case x1): long-term sources do not cover it, the whole-set rule. */
export const breakRule = () => type(input("longTermAssets"), ruleX1?.inputs.longTermAssets ?? "");
/** LA back to the sample's 5,000,000: mends the whole-set rule. */
export const mendRule = () => type(input("longTermAssets"), ma42Inputs.longTermAssets);
/** EQ cleared: `required` (row i). */
export const clearEquity = () => type(input("equity"), "");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: WorkingCapitalFinancingSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as WorkingCapitalFinancingField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: WorkingCapitalFinancingContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** MA-42 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-42");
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
