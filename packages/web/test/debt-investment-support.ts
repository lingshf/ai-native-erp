// FAMA-33 (D1055): helpers shared by the debt-investment page tests. Keyboard moves come from the
// bank reconciliation support (Tab, typing) — no mouse events in the keyboard tests.
import type { DebtInvestmentField } from "@erp/core/contracts/debt-investment";
import type { DebtInvestmentSampleInputs } from "@erp/core/textbook";
import { fireEvent, screen, within } from "@testing-library/react";
import type { debtInvestmentEn } from "../src/financial-instruments/debt-investment-labels-en.ts";
import type { debtInvestmentZh } from "../src/financial-instruments/debt-investment-labels.ts";
import { tab } from "./bank-reconciliation-support.ts";

export type Text = typeof debtInvestmentZh | typeof debtInvestmentEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/debt-investment${query}`);

export const field = (t: Text, key: DebtInvestmentField) =>
  screen.getByLabelText(t[`debtInvestment.field.${key}`]) as HTMLInputElement;
/** Tabs until the field has focus; fails rather than reaching it any other way. */
export function tabToField(t: Text, key: DebtInvestmentField) {
  const target = field(t, key);
  for (let step = 0; step < 400; step += 1) if (tab() === target) return target;
  throw new Error(`Tab never reached ${key}`);
}
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["debtInvestment.explain"]}` }) as HTMLButtonElement;
export const table = (t: Text, key: "scheduleTable" | "journalTable") =>
  screen.queryByRole("table", { name: t[`debtInvestment.${key}`] });
export const journalTable = (t: Text) =>
  screen.findByRole("table", { name: t["debtInvestment.journalTable"] });

/** Each body row of a table as its cells' text. */
export const rows = (element: HTMLElement | null) =>
  within(element as HTMLElement)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** The value shown beside a summary term. */
export const summary = (term: string) =>
  [...document.querySelectorAll(".debt-investment-summary dt")].find(
    (dt) => dt.textContent === term,
  )?.nextElementSibling?.textContent;

/** Fills the five fields by change events. */
export function fill(t: Text, inputs: DebtInvestmentSampleInputs) {
  for (const [key, value] of Object.entries(inputs))
    fireEvent.change(field(t, key as DebtInvestmentField), { target: { value } });
}
