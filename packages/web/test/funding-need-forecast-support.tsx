// FAMA-70 (D1278): helpers for the funding-need-forecast page tests. The app, the stubbed ✦
// endpoint and the panel's controls are FAMA-42's, imported from its support file; this adds the
// page, its fields, the forecast table, a whole-input fill and the task's changes (task "异步事件表":
// P 10, case a; S1 9,000,000, case c; S1 20000000.01, n4; A0 6000000.001, `invalid`; S0 cleared,
// `required`).
import type { FundingNeedForecastField } from "@erp/core/contracts/funding-need-forecast";
import type { FundingNeedForecastSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/funding-need-forecast/funding-need-forecast-inputs.tsx";
import type { fundingNeedForecastEn } from "../src/funding-need-forecast/funding-need-forecast-labels-en.ts";
import { fundingNeedForecastZh as zh } from "../src/funding-need-forecast/funding-need-forecast-labels.ts";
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

export type Text = typeof zh | typeof fundingNeedForecastEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-29`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/funding-need-forecast${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading and the table's heading have the same words, further down.
  await screen.findByRole("heading", { name: t["fnf.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: FundingNeedForecastField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: FundingNeedForecastField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["fnf.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["fnf.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".fnf-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["fnf.incomplete"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** 资金需要量预测 as [item, amount] rows; empty without a result. */
export const forecast = (t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t["fnf.forecast"]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
const rowKeys = [
  "fnf.row.salesChange",
  "fnf.row.operatingAssetIncrease",
  "fnf.row.operatingLiabilityIncrease",
  "fnf.row.totalFinancingNeed",
  "fnf.row.financialAssets",
  "fnf.row.retainedEarningsIncrease",
  "fnf.row.externalFinancing",
] as const;
/** The forecast rows with these amounts, in the table's order. */
export const rowsOf = (t: Text, amounts: readonly string[]) =>
  rowKeys.map((key, at) => [t[key], amounts[at]]);
/** MA-29's seven amounts. */
export const sampleAmounts = [
  "2,000,000.00",
  "1,200,000.00",
  "400,000.00",
  "800,000.00",
  "100,000.00",
  "360,000.00",
  "340,000.00",
];
/** The amount of row `at` (0 ΔS, 1 ΔA, 2 ΔL, 3 N, 4 F, 5 RE, 6 E). */
export const amount = (at: number) => forecast()[at]?.[1];
/** The claim sentences under the table, in order. */
export const claims = () =>
  [...document.querySelectorAll(".fnf-claim")].map((claim) => claim.textContent);
/** The broken whole-set rules the results section explains. */
export const rules = () =>
  [...document.querySelectorAll(".fnf-rules li")].map((rule) => rule.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".fnf-results")?.textContent ?? "";

/** P 10 (case a): the valid change; the forecast now leaves a surplus of 20,000.00. */
export const higherMargin = () => type(input("netProfitMargin"), "10");
/** S1 9,000,000 (case c): the valid change; sales now fall. */
export const lowerForecast = () => type(input("forecastSales"), "9000000");
/** S1 20000000.01 (n4): every field valid, the whole-set rule broken. */
export const tooMuchGrowth = () => type(input("forecastSales"), "20000000.01");
/** A0 6000000.001: three places, `invalid`. */
export const threePlaceAssets = () => type(input("operatingAssets"), "6000000.001");
export const mendAssets = () => type(input("operatingAssets"), "6000000.00");
/** S0 cleared: `required`. */
export const clearSales = () => type(input("baseSales"), "");
export const mendSales = () => type(input("baseSales"), "10000000.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: FundingNeedForecastSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as FundingNeedForecastField), value);
}
