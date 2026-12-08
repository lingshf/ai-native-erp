// FAMA-34 (D1059): helpers shared by the FVOCI debt page tests. Keyboard moves come from the bank
// reconciliation support (Tab, typing) — no mouse events in the keyboard tests.
import type { FvociDebtSampleInputs } from "@erp/core/textbook";
import { fireEvent, screen, within } from "@testing-library/react";
import type { fvociDebtEn } from "../src/financial-instruments/fvoci-debt-labels-en.ts";
import type { fvociDebtZh } from "../src/financial-instruments/fvoci-debt-labels.ts";
import type { FvociDebtScalar } from "../src/financial-instruments/use-fvoci-debt.ts";
import { tab } from "./bank-reconciliation-support.ts";

export type Text = typeof fvociDebtZh | typeof fvociDebtEn;
export const at = (query: string) => window.history.replaceState(null, "", `/#/fvoci-debt${query}`);

export const field = (t: Text, key: FvociDebtScalar) =>
  screen.getByLabelText(t[`fvociDebt.field.${key}`]) as HTMLInputElement;
/** The closing fair value of period `period` (1-based), found by its label. */
export const fairValue = (t: Text, period: number) =>
  screen.getByLabelText(
    t["fvociDebt.field.fairValue"].replace("{period}", String(period)),
  ) as HTMLInputElement;
/** Every fair-value input in order. */
export const fairValueInputs = () => [
  ...document.querySelectorAll<HTMLInputElement>("input[id^='fvoci-debt-fairValues-']"),
];

/** Tabs until the input has focus; fails rather than reaching it any other way. */
export function tabToInput(target: HTMLInputElement) {
  for (let step = 0; step < 400; step += 1) if (tab() === target) return target;
  throw new Error(`Tab never reached ${target.id}`);
}
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["fvociDebt.explain"]}` }) as HTMLButtonElement;
export const table = (t: Text, key: "scheduleTable" | "journalTable") =>
  screen.queryByRole("table", { name: t[`fvociDebt.${key}`] });
export const journalTable = (t: Text) =>
  screen.findByRole("table", { name: t["fvociDebt.journalTable"] });

/** Each body row of a table as its cells' text. */
export const rows = (element: HTMLElement | null) =>
  within(element as HTMLElement)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** The value shown beside a summary term. */
export const summary = (term: string) =>
  [...document.querySelectorAll(".fvoci-debt-summary dt")].find((dt) => dt.textContent === term)
    ?.nextElementSibling?.textContent;

const change = (input: HTMLInputElement, value: string) =>
  fireEvent.change(input, { target: { value } });

/** Fills every input by change events: the bond, d (which sizes the rows), each row, the price. */
export function fill(t: Text, inputs: FvociDebtSampleInputs) {
  const { fairValues, disposalPrice, ...scalars } = inputs;
  for (const [key, value] of Object.entries(scalars))
    change(field(t, key as FvociDebtScalar), value);
  for (const [index, value] of fairValues.entries()) change(fairValue(t, index + 1), value);
  change(field(t, "disposalPrice"), disposalPrice);
}
