// FAMA-81 (D1319): helpers for the short-term-financing page tests. The app, the stubbed ✦
// endpoint and the panel's controls are FAMA-42's, imported from its support file; this adds the
// page, its fields, the financing-cost table, FA-36's field-naming reasons (D1280 ②), a
// whole-input fill, the no-result check shared by the page and field tests and the task's changes
// (task "异步事件表": d 1 and N 60, case a; d 1, r 10 and k 45, case b; r 12.001, `invalid`;
// N 10, the whole-set rule, case e; k cleared, `required`).
import type { ShortTermFinancingField } from "@erp/core/contracts/short-term-financing";
import {
  ma37ShortTermFinancing,
  type ShortTermFinancingContrast,
  type ShortTermFinancingSampleInputs,
} from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import { fieldId } from "../src/short-term-financing/short-term-financing-inputs.tsx";
import type { shortTermFinancingEn } from "../src/short-term-financing/short-term-financing-labels-en.ts";
import { shortTermFinancingZh as zh } from "../src/short-term-financing/short-term-financing-labels.ts";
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

export type Text = typeof zh | typeof shortTermFinancingEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-37`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/short-term-financing${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["stf.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: ShortTermFinancingField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: ShortTermFinancingField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["stf.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["stf.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".stf-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: ShortTermFinancingField, t: Text = zh) =>
  t["stf.fixField"].replace("{field}", t[`stf.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: ShortTermFinancingField, t: Text = zh) =>
  t["stf.missingField"].replace("{field}", t[`stf.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".stf-results .stf-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** The financing-cost table as [item, value] rows; empty without a result. */
export const comparison = (t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t["stf.comparison"]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
const rowKeys = ["stf.row.forgoCost", "stf.row.usableShare", "stf.row.effectiveLoanRate"] as const;
/** The three rows with these values, in the table's order. */
export const rowsOf = (t: Text, values: readonly string[]) =>
  rowKeys.slice(0, values.length).map((key, at) => [t[key], values[at]]);
/** A contrast's value column as the page shows it: C, U, E, with digit groups. */
export const valuesOf = (
  { expected: e }: ShortTermFinancingContrast,
  language: "zh" | "en" = "zh",
) => [e.forgoCost, e.usableShare, e.effectiveLoanRate].map((value) => decimalText(value, language));
/** MA-37's three values: C, U, E. */
export const sampleValues = valuesOf(ma37ShortTermFinancing);
/** MA-37's rows in Chinese. */
export const sampleComparison = rowsOf(zh, sampleValues);
/** The value of row `at` (0 C, 1 U, 2 E). */
export const valueAt = (at: number) => comparison()[at]?.[1];
/** The claim sentences under the table, in order: method, then choice. */
export const claims = () =>
  [...document.querySelectorAll(".stf-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".stf-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".stf-results")?.textContent ?? "";

/** d 1 and N 60 (case a): forgoing costs less, C 7.27. */
export function forgoCheaper() {
  type(input("discountRate"), "1");
  type(input("creditDays"), "60");
}
/** d 1, r 10 and k 45 (case b): both cost exactly 2/11, `indifferent`. */
export function equalCosts() {
  type(input("discountRate"), "1");
  type(input("loanRate"), "10");
  type(input("compensatingBalance"), "45");
}
/** r 12.001: three decimal places, `invalid`. */
export const fractionalRate = () => type(input("loanRate"), "12.001");
export const mendRate = () => type(input("loanRate"), "12");
/** N 10 (case e): the credit period is not after the discount period, the whole-set rule. */
export const breakRule = () => type(input("creditDays"), "10");
/** N back to the sample's 30: mends the whole-set rule. */
export const mendCreditDays = () => type(input("creditDays"), "30");
/** k cleared: `required`. */
export const clearBalance = () => type(input("compensatingBalance"), "");
/** k back to the sample's 20.00: mends a cleared k. */
export const mendBalance = () => type(input("compensatingBalance"), "20.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: ShortTermFinancingSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as ShortTermFinancingField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: ShortTermFinancingContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** MA-37 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-37");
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
  expect(comparison()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
