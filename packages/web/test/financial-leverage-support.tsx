// FAMA-65 (D1258): helpers for the financial-leverage page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the result tables, a whole-input fill and the task's changes (task "异步事件表": F
// 1,700,000, case c; F 1400000.001, `invalid`; F 3,000,000, ri; M cleared, `required`).
import type { FinancialLeverageField } from "@erp/core/contracts/financial-leverage";
import type { FinancialLeverageSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/financial-leverage/financial-leverage-inputs.tsx";
import type { financialLeverageEn } from "../src/financial-leverage/financial-leverage-labels-en.ts";
import { financialLeverageZh as zh } from "../src/financial-leverage/financial-leverage-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  type,
} from "./support-allocation-support.tsx";

export { press } from "./bank-reconciliation-support.ts";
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

export type Text = typeof zh | typeof financialLeverageEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=MA-27`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/management/financial-leverage${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, one level down.
  await screen.findByRole("heading", { name: t["flv.title"], level: 2 });
  return fetcher;
}

/** The field `name`. */
export const input = (name: FinancialLeverageField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: FinancialLeverageField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["flv.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["flv.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".flv-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string = zh["flv.fixFields"]) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** The table labelled `label` as rows of cells; empty without a result. */
export const table = (label: string) =>
  [...document.querySelectorAll(`table[aria-label="${label}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** 两种筹资方案 as [item, plan A, plan B] rows. */
export const plans = (t: Text = zh) => table(t["flv.plans"]);
/** The facts (EBIT, DOL) as [item, value] rows. */
export const facts = (t: Text = zh) => table(t["flv.facts"]);
/** 每股收益无差别点 (EBIT*, EPS*) as [item, value] rows. */
export const indifference = (t: Text = zh) => table(t["flv.indifference"]);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".flv-results")?.textContent ?? "";
/** The whole-set rules the page explains, in order. */
export const ruleNotes = () =>
  [...document.querySelectorAll(".flv-rules li")].map((note) => note.textContent);

/** F 1,700,000 (case c): the valid change; plan A now gives the higher EPS. */
export const raiseFixedCost = () => type(input("fixedOperatingCost"), "1700000.00");
/** F 1400000.001: three places, `invalid`. */
export const threePlaceCost = () => type(input("fixedOperatingCost"), "1400000.001");
export const mendCost = () => type(input("fixedOperatingCost"), "1400000.00");
/** F 3,000,000 (ri): `ebit_not_positive`. */
export const breakEbit = () => type(input("fixedOperatingCost"), "3000000.00");
/** M cleared: `required`. */
export const clearMargin = () => type(input("contributionMargin"), "");
export const mendMargin = () => type(input("contributionMargin"), "3000000.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: FinancialLeverageSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as FinancialLeverageField), value);
}
