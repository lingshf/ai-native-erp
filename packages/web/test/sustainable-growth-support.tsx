// FAMA-80 (D1316): helpers for the sustainable-growth page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the growth-capacity table, FA-36's field-naming reasons (D1280 ②), a whole-input fill,
// the no-result check shared by the page and field tests and the task's changes (task "异步事件表":
// gp 8, case a; gp 50, case b; gp 12.001, `invalid`; PM 50 and b 100, the whole-set rule, case f;
// b cleared, `required`).
import type { SustainableGrowthField } from "@erp/core/contracts/sustainable-growth";
import {
  ma36SustainableGrowth,
  type SustainableGrowthContrast,
  type SustainableGrowthSampleInputs,
} from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import { fieldId } from "../src/sustainable-growth/sustainable-growth-inputs.tsx";
import type { sustainableGrowthEn } from "../src/sustainable-growth/sustainable-growth-labels-en.ts";
import { sustainableGrowthZh as zh } from "../src/sustainable-growth/sustainable-growth-labels.ts";
import { prefer, press } from "./bank-reconciliation-support.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  type,
} from "./support-allocation-support.tsx";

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

export type Text = typeof zh | typeof sustainableGrowthEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-36`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/sustainable-growth${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["sg.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: SustainableGrowthField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: SustainableGrowthField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["sg.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["sg.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".sg-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: SustainableGrowthField, t: Text = zh) =>
  t["sg.fixField"].replace("{field}", t[`sg.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: SustainableGrowthField, t: Text = zh) =>
  t["sg.missingField"].replace("{field}", t[`sg.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".sg-results .sg-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** The growth-capacity table as [item, value] rows; empty without a result. */
export const growth = (t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t["sg.capacity"]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
const rowKeys = [
  "sg.row.returnOnEquity",
  "sg.row.sustainableGrowth",
  "sg.row.requiredRetention",
] as const;
/** The three rows with these values, in the table's order. */
export const rowsOf = (t: Text, values: readonly string[]) =>
  rowKeys.slice(0, values.length).map((key, at) => [t[key], values[at]]);
/** A contrast's value column as the page shows it: ROE, g, breq, with digit groups. */
export const valuesOf = (
  { expected: e }: SustainableGrowthContrast,
  language: "zh" | "en" = "zh",
) =>
  [e.returnOnEquity, e.sustainableGrowth, e.requiredRetention].map((value) =>
    decimalText(value, language),
  );
/** MA-36's three values: ROE, g, breq. */
export const sampleValues = valuesOf(ma36SustainableGrowth);
/** MA-36's rows in Chinese. */
export const sampleGrowth = rowsOf(zh, sampleValues);
/** The value of row `at` (0 ROE, 1 g, 2 breq). */
export const valueAt = (at: number) => growth()[at]?.[1];
/** The claim sentences under the table, in order: method, then gap. */
export const claims = () =>
  [...document.querySelectorAll(".sg-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".sg-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".sg-results")?.textContent ?? "";

/** gp 8 (case a): within the sustainable rate; breq 37.04. */
export const planWithin = () => type(input("plannedGrowth"), "8");
/** gp 50 (case b): retention alone cannot close the gap; breq 166.67. */
export const planBeyondRetention = () => type(input("plannedGrowth"), "50");
/** gp 12.001: three decimal places, `invalid`. */
export const fractionalGrowth = () => type(input("plannedGrowth"), "12.001");
export const mendGrowth = () => type(input("plannedGrowth"), "12");
/** PM 50 and b 100 (case f): ROE × b reaches 100%, so the whole-set rule breaks. */
export function breakRule() {
  type(input("profitMargin"), "50");
  type(input("retentionRatio"), "100");
}
/** b cleared: `required`. */
export const clearRetention = () => type(input("retentionRatio"), "");
/** b back to the sample's 40.00: mends a cleared b and, with PM 50, the whole-set rule. */
export const mendRetention = () => type(input("retentionRatio"), "40.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: SustainableGrowthSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as SustainableGrowthField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: SustainableGrowthContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** MA-36 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-36");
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
  expect(growth()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
