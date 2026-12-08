// FAMA-35 (D1068): helpers shared by the FVTPL vs FVOCI equity page tests. Keyboard moves come from
// the bank reconciliation support (Tab, typing) — no mouse events in the keyboard tests.
import type {
  FairValueInvestmentAmountField,
  FairValueInvestmentInputs,
} from "@erp/core/contracts/fair-value-investment";
import { fireEvent, screen, within } from "@testing-library/react";
import type { fairValueInvestmentEn } from "../src/financial-instruments/fair-value-investment-labels-en.ts";
import type { fairValueInvestmentZh } from "../src/financial-instruments/fair-value-investment-labels.ts";
import { tab } from "./bank-reconciliation-support.ts";

export type Text = typeof fairValueInvestmentZh | typeof fairValueInvestmentEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/fair-value-investment${query}`);

export const field = (t: Text, key: FairValueInvestmentAmountField) =>
  screen.getByLabelText(t[`fairValueInvestment.field.${key}`]) as HTMLInputElement;
/** The closing fair value of period `period` (1-based), found by its label. */
export const fairValue = (t: Text, period: number) =>
  screen.getByLabelText(
    t["fairValueInvestment.field.fairValue"].replace("{period}", String(period)),
  ) as HTMLInputElement;
/** Every fair-value input's value in order. */
export const fairValues = () =>
  [
    ...document.querySelectorAll<HTMLInputElement>(
      "input[id^='fair-value-investment-fairValues-']",
    ),
  ].map((input) => input.value);
export const button = (t: Text, key: "addPeriod" | "removePeriod" | "sample") =>
  screen.getByRole("button", { name: t[`fairValueInvestment.${key}`] }) as HTMLButtonElement;

/** Tabs until the input has focus; fails rather than reaching it any other way. */
export function tabToInput(target: HTMLInputElement) {
  for (let step = 0; step < 400; step += 1) if (tab() === target) return target;
  throw new Error(`Tab never reached ${target.id}`);
}
export const explain = (t: Text) =>
  screen.getByRole("button", {
    name: `✦ ${t["fairValueInvestment.explain"]}`,
  }) as HTMLButtonElement;
type Caption = "scheduleTable" | "fvtplJournal" | "fvociJournal";
export const table = (t: Text, key: Caption) =>
  screen.queryByRole("table", { name: t[`fairValueInvestment.${key}`] });
export const journalTable = (t: Text) =>
  screen.findByRole("table", { name: t["fairValueInvestment.fvociJournal"] });

/** Each body row of a table as its cells' text. */
export const rows = (element: HTMLElement | null) =>
  within(element as HTMLElement)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** The value beside a term inside the region named `region` (a column or the difference). */
export const summary = (region: string, term: string) =>
  within(screen.getByRole("region", { name: region })).getByText(term, { selector: "dt" })
    .nextElementSibling?.textContent;

const change = (input: HTMLInputElement, value: string) =>
  fireEvent.change(input, { target: { value } });

/** Fills every input by change events, sizing the fair values with the tail buttons first. */
export function fill(t: Text, inputs: FairValueInvestmentInputs) {
  const { fairValues: values, ...amounts } = inputs;
  for (const [key, value] of Object.entries(amounts))
    change(field(t, key as FairValueInvestmentAmountField), value);
  while (fairValues().length > values.length) fireEvent.click(button(t, "removePeriod"));
  while (fairValues().length < values.length) fireEvent.click(button(t, "addPeriod"));
  for (const [index, value] of values.entries()) change(fairValue(t, index + 1), value);
}
