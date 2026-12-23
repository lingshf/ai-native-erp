// FAMA-89 (D1337): helpers for the managerial statement analysis page tests, as FAMA-87's
// project-sensitivity-support.tsx. The app, the stubbed ✦ endpoint and the panel's controls are
// FAMA-42's, imported from its support file; the result tables are read in
// managerial-statement-analysis-tables.ts and re-exported here. This adds the page, its fields,
// FA-36's field-naming reasons (D1280 ②), a whole-input fill, the no-result check shared by the
// page and field tests and the task's changes (task "异步事件表": I1 108,000, c, a tie; I1
// "84,000", `invalid`; D0 2,400,000, the whole-set rule, case x1; I1 cleared, `required`).
import type { ManagerialStatementAnalysisField } from "@erp/core/contracts/managerial-statement-analysis";
import {
  type ManagerialStatementAnalysisContrast,
  type ManagerialStatementAnalysisSampleInputs,
  ma41Contrasts,
  ma41Inputs,
  ma41RuleBreaks,
} from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fieldId } from "../src/managerial-statement-analysis/managerial-statement-analysis-inputs.tsx";
import { managerialStatementAnalysisZh as zh } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels.ts";
import { prefer, press } from "./bank-reconciliation-support.ts";
import { claims, type Text, tables } from "./managerial-statement-analysis-tables.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  type,
} from "./support-allocation-support.tsx";

export * from "./managerial-statement-analysis-tables.ts";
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

type AppComponent = typeof App;

/**
 * Renders the app on the page; `query` such as `?sample=MA-41`; `Root` after a module reset;
 * `teaching` turns the teaching tip on.
 */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
  teaching = false,
) {
  window.history.replaceState(null, "", `/#/management/managerial-statement-analysis${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", teaching, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["msa.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: ManagerialStatementAnalysisField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: ManagerialStatementAnalysisField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["msa.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["msa.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".msa-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: ManagerialStatementAnalysisField, t: Text = zh) =>
  t["msa.fixField"].replace("{field}", t[`msa.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: ManagerialStatementAnalysisField, t: Text = zh) =>
  t["msa.missingField"].replace("{field}", t[`msa.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".msa-results .msa-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

const { tied } = ma41Contrasts;
/** x1: D0 2,400,000, the whole-set rule equity_not_positive. */
const ruleX1 = ma41RuleBreaks[0];

/** I1 108,000 (c): the three effects tie. */
export const tieChange = () => type(input("currentInterest"), tied.inputs.currentInterest);
/** I1 back to the sample's 84,000. */
export const mendInterest = () => type(input("currentInterest"), ma41Inputs.currentInterest);
/** I1 "84,000": a group separator is `invalid` (a′). */
export const commaInterest = () => type(input("currentInterest"), "84,000");
/** D0 2,400,000 (case x1): equity is not positive, the whole-set rule. */
export const breakRule = () => type(input("priorNetDebt"), ruleX1?.inputs.priorNetDebt ?? "");
/** D0 back to the sample's 800,000: mends the whole-set rule. */
export const mendRule = () => type(input("priorNetDebt"), ma41Inputs.priorNetDebt);
/** I1 cleared: `required` (row i). */
export const clearInterest = () => type(input("currentInterest"), "");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: ManagerialStatementAnalysisSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as ManagerialStatementAnalysisField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: ManagerialStatementAnalysisContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** MA-41 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-41");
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
