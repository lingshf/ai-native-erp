// FAMA-72 (D1290): helpers for the stock-valuation page tests. The app, the stubbed ✦ endpoint and
// the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the valuation table, FA-36's field-naming reasons (D1280 ②), a whole-input fill, the
// no-result check shared by the page and field tests and the task's changes (task "异步事件表":
// g 0, case a; P 42, case b; g 5.001, `invalid`; g 10, the whole-set rule; D0 cleared, `required`).
import type { StockValuationField } from "@erp/core/contracts/stock-valuation";
import type { StockValuationSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/stock-valuation/stock-valuation-inputs.tsx";
import type { stockValuationEn } from "../src/stock-valuation/stock-valuation-labels-en.ts";
import { stockValuationZh as zh } from "../src/stock-valuation/stock-valuation-labels.ts";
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

export type Text = typeof zh | typeof stockValuationEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-31`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/stock-valuation${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading, the table's heading and its label have the same words, further down.
  await screen.findByRole("heading", { name: t["sv.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: StockValuationField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: StockValuationField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["sv.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["sv.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".sv-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: StockValuationField, t: Text = zh) =>
  t["sv.fixField"].replace("{field}", t[`sv.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: StockValuationField, t: Text = zh) =>
  t["sv.missingField"].replace("{field}", t[`sv.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".sv-results .sv-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** 股票价值评估 as [item, amount] rows; empty without a result. */
export const valuation = (t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t["sv.valuation"]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
const rowKeys = [
  "sv.row.nextDividend",
  "sv.row.shareValue",
  "sv.row.price",
  "sv.row.valueLessPrice",
] as const;
/** The valuation rows with these amounts, in the table's order. */
export const rowsOf = (t: Text, amounts: readonly string[]) =>
  rowKeys.map((key, at) => [t[key], amounts[at]]);
/** MA-31's four amounts. */
export const sampleAmounts = ["2.10", "42.00", "40.00", "2.00"];
/** MA-31's valuation rows in Chinese. */
export const sampleValuation = rowsOf(zh, sampleAmounts);
/** The amount of row `at` (0 D1, 1 V, 2 P, 3 D). */
export const amount = (at: number) => valuation()[at]?.[1];
/** The claim sentences under the table, in order. */
export const claims = () =>
  [...document.querySelectorAll(".sv-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".sv-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".sv-results")?.textContent ?? "";

/** g 0 (case a): the valid change; zero growth, now dearer than it is worth. */
export const noGrowth = () => type(input("growthRate"), "0");
/** P 42 (case b): the valid change; the price now equals the value. */
export const priceAtValue = () => type(input("price"), "42");
/** g 5.001: three decimal places, `invalid`. */
export const fractionalGrowth = () => type(input("growthRate"), "5.001");
/** g 10 (n4): not below the required return, so the whole-set rule breaks. */
export const growthAtReturn = () => type(input("growthRate"), "10");
export const mendGrowth = () => type(input("growthRate"), "5");
/** D0 cleared: `required`. */
export const clearDividend = () => type(input("dividend"), "");
export const mendDividend = () => type(input("dividend"), "2.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: StockValuationSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as StockValuationField), value);
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(valuation()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
