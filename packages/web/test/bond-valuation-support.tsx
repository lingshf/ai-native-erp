// FAMA-71 (D1285): helpers for the bond-valuation page tests. The app, the stubbed ✦ endpoint and
// the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the valuation table, FA-36's field-naming reasons (D1280 ②), a whole-input fill, the
// no-result check shared by the page and field tests and the
// task's changes (task "异步事件表": r 8, case a; P 924.18, case c; n 5.0, `invalid`; M cleared,
// `required`).
import type { BondValuationField } from "@erp/core/contracts/bond-valuation";
import type { BondValuationSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/bond-valuation/bond-valuation-inputs.tsx";
import type { bondValuationEn } from "../src/bond-valuation/bond-valuation-labels-en.ts";
import { bondValuationZh as zh } from "../src/bond-valuation/bond-valuation-labels.ts";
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

export type Text = typeof zh | typeof bondValuationEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-30`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/bond-valuation${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading, the table's heading and its label have the same words, further down.
  await screen.findByRole("heading", { name: t["bv.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: BondValuationField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: BondValuationField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["bv.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["bv.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".bv-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: BondValuationField, t: Text = zh) =>
  t["bv.fixField"].replace("{field}", t[`bv.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: BondValuationField, t: Text = zh) =>
  t["bv.missingField"].replace("{field}", t[`bv.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".bv-results .bv-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** 债券价值评估 as [item, amount] rows; empty without a result. */
export const valuation = (t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t["bv.valuation"]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
const rowKeys = [
  "bv.row.annualInterest",
  "bv.row.interestPresentValue",
  "bv.row.principalPresentValue",
  "bv.row.bondValue",
  "bv.row.price",
  "bv.row.valueLessPrice",
] as const;
/** The valuation rows with these amounts, in the table's order. */
export const rowsOf = (t: Text, amounts: readonly string[]) =>
  rowKeys.map((key, at) => [t[key], amounts[at]]);
/** MA-30's six amounts. */
export const sampleAmounts = ["80.00", "303.26", "620.92", "924.18", "920.00", "4.18"];
/** MA-30's valuation rows in Chinese. */
export const sampleValuation = rowsOf(zh, sampleAmounts);
/** The amount of row `at` (0 I, 1 PVI, 2 PVM, 3 V, 4 P, 5 D). */
export const amount = (at: number) => valuation()[at]?.[1];
/** The claim sentences under the table, in order. */
export const claims = () =>
  [...document.querySelectorAll(".bv-claim")].map((claim) => claim.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".bv-results")?.textContent ?? "";

/** r 8 (case a): the valid change; the coupon now equals the discount rate, so the value is par. */
export const parRate = () => type(input("discountRate"), "8");
/** P 924.18 (case c): the valid change; the price now equals the value. */
export const priceAtValue = () => type(input("price"), "924.18");
/** n 5.0: the same number written with a decimal, `invalid` (whole years only). */
export const fractionalYears = () => type(input("years"), "5.0");
export const mendYears = () => type(input("years"), "5");
/** M cleared: `required`. */
export const clearFace = () => type(input("faceValue"), "");
export const mendFace = () => type(input("faceValue"), "1000.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: BondValuationSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as BondValuationField), value);
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(valuation()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
