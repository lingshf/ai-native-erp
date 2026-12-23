// FAMA-83 (D1322): helpers for the portfolio-risk page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the return and standard deviation table, FA-36's field-naming reasons (D1280 ②), a
// whole-input fill, the no-result check shared by the page and field tests and the task's changes
// (task "异步事件表": ρ 1.00, case a; ρ −1.00, case b; ρ 0.201, `invalid`; sB cleared, `required`).
import type { PortfolioRiskField } from "@erp/core/contracts/portfolio-risk";
import {
  ma38PortfolioRisk,
  type PortfolioRiskContrast,
  type PortfolioRiskSampleInputs,
} from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import { fieldId } from "../src/portfolio-risk/portfolio-risk-inputs.tsx";
import type { portfolioRiskEn } from "../src/portfolio-risk/portfolio-risk-labels-en.ts";
import { portfolioRiskZh as zh } from "../src/portfolio-risk/portfolio-risk-labels.ts";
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

export type Text = typeof zh | typeof portfolioRiskEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-38`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/portfolio-risk${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["ptf.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: PortfolioRiskField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: PortfolioRiskField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["ptf.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["ptf.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".ptf-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: PortfolioRiskField, t: Text = zh) =>
  t["ptf.fixField"].replace("{field}", t[`ptf.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: PortfolioRiskField, t: Text = zh) =>
  t["ptf.missingField"].replace("{field}", t[`ptf.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".ptf-results .ptf-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** The return and standard deviation table as [item, value] rows; empty without a result. */
export const table = (t: Text = zh) =>
  [...document.querySelectorAll(`table[aria-label="${t["ptf.table"]}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
const rowKeys = [
  "ptf.row.weightB",
  "ptf.row.portfolioReturn",
  "ptf.row.portfolioStdDev",
  "ptf.row.weightedStdDev",
] as const;
/** The four rows with these values, in the table's order. */
export const rowsOf = (t: Text, values: readonly string[]) =>
  rowKeys.slice(0, values.length).map((key, at) => [t[key], values[at]]);
/** A contrast's value column as the page shows it: wB, Rp, σp, σ̄. */
export const valuesOf = ({ expected: e }: PortfolioRiskContrast, language: "zh" | "en" = "zh") =>
  [e.weightB, e.portfolioReturn, e.portfolioStdDev, e.weightedStdDev].map((value) =>
    decimalText(value, language),
  );
/** MA-38's four values: wB, Rp, σp, σ̄. */
export const sampleValues = valuesOf(ma38PortfolioRisk);
/** MA-38's rows in Chinese. */
export const sampleTable = rowsOf(zh, sampleValues);
/** The value of row `at` (0 wB, 1 Rp, 2 σp, 3 σ̄). */
export const valueAt = (at: number) => table()[at]?.[1];
/** The claim sentences under the table, in order: method, then diversification. */
export const claims = () =>
  [...document.querySelectorAll(".ptf-claim")].map((claim) => claim.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".ptf-results")?.textContent ?? "";

/** ρ 1.00 (case a): perfectly correlated, `noReduction`, σp 16.00. */
export const perfectCorrelation = () => type(input("correlation"), "1.00");
/** ρ −1.00 (case b): perfectly negatively correlated, `belowLowerAsset`, σp 4.00. */
export const oppositeCorrelation = () => type(input("correlation"), "-1.00");
/** ρ 0.201: three decimal places, `invalid`. */
export const fractionalCorrelation = () => type(input("correlation"), "0.201");
/** ρ back to the sample's 0.20. */
export const mendCorrelation = () => type(input("correlation"), "0.20");
/** sB cleared: `required`. */
export const clearStdDevB = () => type(input("stdDevB"), "");
/** sB back to the sample's 20.00: mends a cleared sB. */
export const mendStdDevB = () => type(input("stdDevB"), "20.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: PortfolioRiskSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as PortfolioRiskField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: PortfolioRiskContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** MA-38 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-38");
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
  expect(table()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
