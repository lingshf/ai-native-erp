// FAMA-73 (D1299): helpers for the enterprise-valuation page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the valuation table, FA-36's field-naming reasons (D1280 ②), a whole-input fill, the
// no-result check shared by the page and field tests and the task's changes (task "异步事件表":
// w 30 and g 0, case a; ND −500, case c; w 10.001, `invalid`; g 10, the whole-set rule; ND
// cleared, `required`).
import type { EnterpriseValuationField } from "@erp/core/contracts/enterprise-valuation";
import type { EnterpriseValuationSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/enterprise-valuation/enterprise-valuation-inputs.tsx";
import type { enterpriseValuationEn } from "../src/enterprise-valuation/enterprise-valuation-labels-en.ts";
import { enterpriseValuationZh as zh } from "../src/enterprise-valuation/enterprise-valuation-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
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

export type Text = typeof zh | typeof enterpriseValuationEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-32`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/enterprise-valuation${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading, the table's heading and its label have the same words, further down.
  await screen.findByRole("heading", { name: t["ev.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: EnterpriseValuationField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: EnterpriseValuationField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["ev.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["ev.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".ev-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: EnterpriseValuationField, t: Text = zh) =>
  t["ev.fixField"].replace("{field}", t[`ev.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: EnterpriseValuationField, t: Text = zh) =>
  t["ev.missingField"].replace("{field}", t[`ev.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".ev-results .ev-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** 企业价值评估 as [item, amount] rows; empty without a result. */
export const valuation = (t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t["ev.valuation"]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
const rowKeys = [
  "ev.row.presentValue1",
  "ev.row.presentValue2",
  "ev.row.presentValue3",
  "ev.row.forecastPresentValue",
  "ev.row.terminalValue",
  "ev.row.terminalPresentValue",
  "ev.row.entityValue",
  "ev.row.netDebt",
  "ev.row.equityValue",
] as const;
/** The valuation rows with these amounts, in the table's order. */
export const rowsOf = (t: Text, amounts: readonly string[]) =>
  rowKeys.slice(0, amounts.length).map((key, at) => [t[key], amounts[at]]);
/** MA-32's nine amounts: PV1, PV2, PV3, PVF, TV, PVTV, E, ND, Q. */
export const sampleAmounts = [
  "545.45",
  "578.51",
  "601.05",
  "1,725.01",
  "16,800.00",
  "12,622.09",
  "14,347.10",
  "3,000.00",
  "11,347.10",
];
/** MA-32's valuation rows in Chinese. */
export const sampleValuation = rowsOf(zh, sampleAmounts);
/** The amount of row `at` (0–2 PV1–PV3, 3 PVF, 4 TV, 5 PVTV, 6 E, 7 ND, 8 Q). */
export const amount = (at: number) => valuation()[at]?.[1];
/** The claim sentences under the table, in order. */
export const claims = () =>
  [...document.querySelectorAll(".ev-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".ev-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".ev-results")?.textContent ?? "";

/** w 30 and g 0 (case a): the valid change; the forecast years now dominate, no equity. */
export function highWacc() {
  type(input("wacc"), "30");
  type(input("growthRate"), "0");
}
/** ND −500 (case c, after case a): net financial assets, the equity turns positive. */
export const netAssets = () => type(input("netDebt"), "-500");
/** w 10.001: three decimal places, `invalid`. */
export const fractionalWacc = () => type(input("wacc"), "10.001");
export const mendWacc = () => type(input("wacc"), "10");
/** g 10 (n4): not below the cost of capital, so the whole-set rule breaks. */
export const growthAtWacc = () => type(input("growthRate"), "10");
export const mendGrowth = () => type(input("growthRate"), "5");
/** ND cleared: `required`. */
export const clearNetDebt = () => type(input("netDebt"), "");
export const mendNetDebt = () => type(input("netDebt"), "3000.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: EnterpriseValuationSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as EnterpriseValuationField), value);
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(valuation()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
