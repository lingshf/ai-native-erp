// FAMA-76 (D1310): helpers for the product-pricing page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the two result tables, FA-36's field-naming reasons (D1280 ②), a whole-input fill, the
// no-result check shared by the page and field tests and the task's changes (task "异步事件表":
// m1 20, case a; tm 20 and m1 25, case c; m1 30.001, `invalid`; TP cleared, `required`).
import type { ProductPricingField } from "@erp/core/contracts/product-pricing";
import type { ProductPricingSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/product-pricing/product-pricing-inputs.tsx";
import type { productPricingEn } from "../src/product-pricing/product-pricing-labels-en.ts";
import { productPricingZh as zh } from "../src/product-pricing/product-pricing-labels.ts";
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

export type Text = typeof zh | typeof productPricingEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-33`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/product-pricing${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, further down.
  await screen.findByRole("heading", { name: t["pp.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: ProductPricingField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: ProductPricingField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["pp.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["pp.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".pp-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: ProductPricingField, t: Text = zh) =>
  t["pp.fixField"].replace("{field}", t[`pp.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: ProductPricingField, t: Text = zh) =>
  t["pp.missingField"].replace("{field}", t[`pp.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".pp-results .pp-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** One result table as [item, amount] rows; empty without a result. */
const tableRows = (name: string) =>
  [...document.querySelectorAll(`table[aria-label="${name}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** 成本加成定价 and 目标成本 as [item, amount] rows, one after the other. */
export const pricing = (t: Text = zh) => [
  ...tableRows(t["pp.costPlus"]),
  ...tableRows(t["pp.targetCosting"]),
];
const rowKeys = [
  "pp.row.unitVariableCost",
  "pp.row.unitFixedOverhead",
  "pp.row.unitManufacturingCost",
  "pp.row.fullCostPlusPrice",
  "pp.row.variableCostPlusPrice",
  "pp.row.targetPrice",
  "pp.row.unitTargetProfit",
  "pp.row.targetCost",
  "pp.row.costGap",
] as const;
/** The nine rows with these amounts, in the two tables' order. */
export const rowsOf = (t: Text, amounts: readonly string[]) =>
  rowKeys.slice(0, amounts.length).map((key, at) => [t[key], amounts[at]]);
/** MA-33's nine amounts: VMC, FOHu, UMC, P1, P2, TP, TPr, TC, gap. */
export const sampleAmounts = [
  "100.00",
  "40.00",
  "140.00",
  "182.00",
  "170.00",
  "175.00",
  "43.75",
  "131.25",
  "8.75",
];
/** MA-33's rows in Chinese. */
export const samplePricing = rowsOf(zh, sampleAmounts);
/** The amount of row `at` (0 VMC, 1 FOHu, 2 UMC, 3 P1, 4 P2, 5 TP, 6 TPr, 7 TC, 8 gap). */
export const amount = (at: number) => pricing()[at]?.[1];
/** The claim sentences under the tables, in order: gap, full price, detail. */
export const claims = () =>
  [...document.querySelectorAll(".pp-claim")].map((claim) => claim.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".pp-results")?.textContent ?? "";

/** m1 20 (case a): the valid change; the full-cost-plus price is no longer above the market. */
export const lowerFullMarkup = () => type(input("fullCostMarkup"), "20");
/** tm 20 and m1 25 (case c, after case a): the cost gap closes to zero. */
export function priceAtTarget() {
  type(input("targetMargin"), "20");
  type(input("fullCostMarkup"), "25");
}
/** m1 30.001: three decimal places, `invalid`. */
export const fractionalMarkup = () => type(input("fullCostMarkup"), "30.001");
export const mendMarkup = () => type(input("fullCostMarkup"), "30");
/** TP cleared: `required`. */
export const clearTargetPrice = () => type(input("targetPrice"), "");
export const mendTargetPrice = () => type(input("targetPrice"), "175.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: ProductPricingSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as ProductPricingField), value);
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(pricing()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
