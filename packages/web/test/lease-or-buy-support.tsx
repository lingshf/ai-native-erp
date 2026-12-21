// FAMA-77 (D1311): helpers for the lease-or-buy page tests. The app, the stubbed ✦ endpoint and
// the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the three result tables, FA-36's field-naming reasons (D1280 ②), a whole-input fill, the
// no-result check shared by the page and field tests and the task's changes (task "异步事件表":
// L 245000, case a; R 400000 and L 220000, case c; t 25.001, `invalid`; n 9, the whole-set rule;
// L cleared, `required`).
import type { LeaseOrBuyField } from "@erp/core/contracts/lease-or-buy";
import type { LeaseOrBuySampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/lease-or-buy/lease-or-buy-inputs.tsx";
import type { leaseOrBuyEn } from "../src/lease-or-buy/lease-or-buy-labels-en.ts";
import { leaseOrBuyZh as zh } from "../src/lease-or-buy/lease-or-buy-labels.ts";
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

export type Text = typeof zh | typeof leaseOrBuyEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-34`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/lease-or-buy${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["lb.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: LeaseOrBuyField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: LeaseOrBuyField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["lb.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["lb.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".lb-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: LeaseOrBuyField, t: Text = zh) =>
  t["lb.fixField"].replace("{field}", t[`lb.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: LeaseOrBuyField, t: Text = zh) =>
  t["lb.missingField"].replace("{field}", t[`lb.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".lb-results .lb-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

type TableKey = "lb.discount" | "lb.buying" | "lb.leasing";
/** A result table's body as [item, value] rows; empty when it is not shown. */
export const table = (key: TableKey, t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t[key]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The three tables' rows, one table after the other: 3 + 9 + 3. */
export const figures = (t: Text = zh) => [
  ...table("lb.discount", t),
  ...table("lb.buying", t),
  ...table("lb.leasing", t),
];
const rowKeys = [
  "lb.row.afterTaxBorrowingRate",
  "lb.row.annuityFactor",
  "lb.row.discountFactor",
  "lb.row.annualDepreciation",
  "lb.row.depreciationTaxShield",
  "lb.row.pvTaxShields",
  "lb.row.bookValueAtEnd",
  "lb.row.disposalGain",
  "lb.row.gainTax",
  "lb.row.afterTaxResidual",
  "lb.row.pvResidual",
  "lb.row.netCostOfBuying",
  "lb.row.afterTaxRent",
  "lb.row.pvAfterTaxRent",
  "lb.row.netAdvantageOfLeasing",
] as const;
/** The fifteen rows with these values, in the three tables' order. */
export const rowsOf = (t: Text, values: readonly string[]) =>
  rowKeys.map((key, at) => [t[key], values[at]]);
/** MA-34's fifteen values as shown: r, AF, DF, then D … PC, then LA, PVL, NAL. */
export const sampleValues = [
  "6.00",
  "4.9173",
  "0.5066",
  "150,000.00",
  "37,500.00",
  "184,398.75",
  "300,000.00",
  "−100,000.00",
  "−25,000.00",
  "225,000.00",
  "113,985.00",
  "901,616.25",
  "172,500.00",
  "848,234.25",
  "53,382.00",
];
/** MA-34's rows in Chinese. */
export const sampleFigures = rowsOf(zh, sampleValues);
/** The value of row `at` (0 r … 7 G, 8 TG … 11 PC, 12 LA, 13 PVL, 14 NAL). */
export const value = (at: number) => figures()[at]?.[1];
/** The claim sentences under the tables, in order: decision, residual tax, detail. */
export const claims = () =>
  [...document.querySelectorAll(".lb-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".lb-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".lb-results")?.textContent ?? "";

/** L 245000 (case a): leasing is no longer better. */
export const higherRent = () => type(input("annualRent"), "245000");
/** R 400000 and L 220000 (case c, after case a): leasing better again, the gain taxed. */
export function gainLowerRent() {
  type(input("residualProceeds"), "400000");
  type(input("annualRent"), "220000");
}
/** t 25.001: three decimal places, `invalid`. */
export const fractionalTax = () => type(input("taxRate"), "25.001");
export const mendTax = () => type(input("taxRate"), "25");
/** n 9 (case x): longer than the tax life, so the whole-set rule breaks. */
export const leasePastLife = () => type(input("leaseTerm"), "9");
export const mendLease = () => type(input("leaseTerm"), "6");
/** L cleared: `required`. */
export const clearRent = () => type(input("annualRent"), "");
export const mendRent = () => type(input("annualRent"), "230000.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: LeaseOrBuySampleInputs) {
  for (const [name, text] of Object.entries(inputs)) type(input(name as LeaseOrBuyField), text);
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(figures()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
