// FAMA-56 (D1195): helpers for the cost of capital page tests. The app, the stubbed ✦ endpoint and
// the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the estimates table and summary, a whole-input fill and the task's valid and invalid
// changes (task "异步事件表": g → 3.00; Rm → 2.00, `below_risk_free`; β → 5.01, `out_of_range`;
// P0 cleared, `required`).
import type { CostOfCapitalField } from "@erp/core/contracts/cost-of-capital";
import type { CostOfCapitalSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import type { costOfCapitalEn } from "../src/cost-of-capital/cost-of-capital-labels-en.ts";
import { costOfCapitalZh as zh } from "../src/cost-of-capital/cost-of-capital-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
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

export type Text = typeof zh | typeof costOfCapitalEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-23`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/cost-of-capital${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["coc.title"], level: 2 });
  return fetcher;
}

export const field = (name: CostOfCapitalField) =>
  document.getElementById(`coc-${name}`) as HTMLInputElement;
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: CostOfCapitalField) =>
  document.getElementById(field(name).getAttribute("aria-describedby") ?? "")?.textContent;
/** "须在 {min} 到 {max} 之间。" as the page words it in Chinese. */
export const rangeIssue = (min: string, max: string) =>
  zh["coc.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["coc.explain"] }) as HTMLButtonElement;
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".coc-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["coc.fixFields"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** The estimates table: [label, cost of equity, WACC] for CAPM, then the growth model. */
export const estimates = () =>
  [...document.querySelectorAll(".coc-table tbody tr")].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** The summary's value beside `label`, or undefined. */
export function summaryOf(label: string) {
  const items = [...document.querySelectorAll(".coc-summary > div")];
  return items.find((item) => item.querySelector("dt")?.textContent === label)?.querySelector("dd")
    ?.textContent;
}
/** Everything the results section shows, for the claim notes. */
export const shown = () => document.querySelector(".coc-results")?.textContent ?? "";

/** g → 3.00: the valid change; the growth model drops below CAPM (`capmHigher`). */
export const lowerGrowth = () => type(field("growth"), "3.00");
/** Rm → 2.00: `below_risk_free`. */
export const marketBelowRiskFree = () => type(field("marketReturn"), "2.00");
export const mendMarket = () => type(field("marketReturn"), "9.00");
/** β → 5.01: `out_of_range`. */
export const betaTooHigh = () => type(field("beta"), "5.01");
/** P0 cleared: `required`. */
export const clearPrice = () => type(field("price"), "");
export const mendPrice = () => type(field("price"), "25.00");

/** Types a whole input into the form, as a student would, in Tab order. */
export function fill(input: CostOfCapitalSampleInputs) {
  for (const [name, value] of Object.entries(input)) type(field(name as CostOfCapitalField), value);
}
