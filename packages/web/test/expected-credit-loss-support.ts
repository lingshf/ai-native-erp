// FAMA-36 (D1070): helpers shared by the expected credit loss page tests. Keyboard moves come from
// the bank reconciliation support (Tab, typing) — no mouse events in the keyboard tests.
import type { DebtInvestmentField } from "@erp/core/contracts/debt-investment";
import type { ExpectedCreditLossInputs } from "@erp/core/contracts/expected-credit-loss";
import { fireEvent, screen, within } from "@testing-library/react";
import type { expectedCreditLossEn } from "../src/financial-instruments/expected-credit-loss-labels-en.ts";
import type { expectedCreditLossZh } from "../src/financial-instruments/expected-credit-loss-labels.ts";
import { tab } from "./bank-reconciliation-support.ts";

export type Text = typeof expectedCreditLossZh | typeof expectedCreditLossEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/expected-credit-loss${query}`);

export const field = (t: Text, key: DebtInvestmentField) =>
  screen.getByLabelText(t[`expectedCreditLoss.field.${key}`]) as HTMLInputElement;
const periodLabel = (t: Text, key: "stage" | "expectedLoss", period: number) =>
  t[`expectedCreditLoss.field.${key}`].replace("{period}", String(period));
/** Period `period`'s (1-based) stage drop-down, found by its label. */
export const stage = (t: Text, period: number) =>
  screen.getByLabelText(periodLabel(t, "stage", period)) as HTMLSelectElement;
/** Period `period`'s (1-based) expected credit loss, found by its label. */
export const expectedLoss = (t: Text, period: number) =>
  screen.getByLabelText(periodLabel(t, "expectedLoss", period)) as HTMLInputElement;
/** Every assessment as [stage, expected loss] in order. */
export const assessments = () =>
  [
    ...document.querySelectorAll<HTMLSelectElement>(
      "select[id^='expected-credit-loss-assessments-']",
    ),
  ].map((select) => [
    select.value,
    (document.getElementById(select.id.replace(/stage$/u, "expectedLoss")) as HTMLInputElement)
      .value,
  ]);
export const button = (t: Text, key: "addPeriod" | "removePeriod" | "sample") =>
  screen.getByRole("button", { name: t[`expectedCreditLoss.${key}`] }) as HTMLButtonElement;

/** Tabs until the element has focus; fails rather than reaching it any other way. */
export function tabToInput<T extends HTMLElement>(target: T) {
  for (let step = 0; step < 400; step += 1) if (tab() === target) return target;
  throw new Error(`Tab never reached ${target.id}`);
}
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["expectedCreditLoss.explain"]}` }) as HTMLButtonElement;
export const blocked = () => document.getElementById("expected-credit-loss-blocked")?.textContent;
export const table = (t: Text, key: "scheduleTable" | "journalTable") =>
  screen.queryByRole("table", { name: t[`expectedCreditLoss.${key}`] });
export const journalTable = (t: Text) =>
  screen.findByRole("table", { name: t["expectedCreditLoss.journalTable"] });

/** Each body row of a table as its cells' text. */
export const rows = (element: HTMLElement | null) =>
  within(element as HTMLElement)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** The total beside a term in the totals region. */
export const total = (t: Text, key: "totalImpairment" | "closingLossAllowance" | "profitOrLoss") =>
  within(screen.getByRole("region", { name: t["expectedCreditLoss.totals"] })).getByText(
    t[`expectedCreditLoss.total.${key}`],
    { selector: "dt" },
  ).nextElementSibling?.textContent;

const change = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

/** Fills every input by change events, sizing the assessments with the tail buttons first. */
export function fill(t: Text, inputs: ExpectedCreditLossInputs) {
  const { assessments: rowsToFill, ...bond } = inputs;
  for (const [key, value] of Object.entries(bond))
    change(field(t, key as DebtInvestmentField), value);
  while (assessments().length > rowsToFill.length) fireEvent.click(button(t, "removePeriod"));
  while (assessments().length < rowsToFill.length) fireEvent.click(button(t, "addPeriod"));
  for (const [index, row] of rowsToFill.entries()) {
    change(stage(t, index + 1), row.stage);
    change(expectedLoss(t, index + 1), row.expectedLoss);
  }
}
