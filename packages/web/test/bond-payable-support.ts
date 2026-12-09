// FAMA-37 (D1077): helpers shared by the convertible bond page tests. Keyboard moves come from the
// bank reconciliation support (Tab, typing) — no mouse events in the keyboard tests.
import type { BondPayableField } from "@erp/core/contracts/bond-payable";
import type { BondPayableSampleInputs } from "@erp/core/textbook";
import { fireEvent, screen, within } from "@testing-library/react";
import type { bondPayableEn } from "../src/financial-instruments/bond-payable-labels-en.ts";
import type { bondPayableZh } from "../src/financial-instruments/bond-payable-labels.ts";
import { tab } from "./bank-reconciliation-support.ts";

export type Text = typeof bondPayableZh | typeof bondPayableEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/bond-payable${query}`);

export const field = (t: Text, key: BondPayableField) =>
  screen.getByLabelText(t[`bondPayable.field.${key}`]) as HTMLInputElement;
/** Tabs until the field has focus; fails rather than reaching it any other way. */
export function tabToField(t: Text, key: BondPayableField) {
  const target = field(t, key);
  for (let step = 0; step < 400; step += 1) if (tab() === target) return target;
  throw new Error(`Tab never reached ${key}`);
}
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["bondPayable.explain"]}` }) as HTMLButtonElement;
export const table = (t: Text, key: "scheduleTable" | "journalTable") =>
  screen.queryByRole("table", { name: t[`bondPayable.${key}`] });
export const journalTable = (t: Text) =>
  screen.findByRole("table", { name: t["bondPayable.journalTable"] });

/** Each body row of a table as its cells' text. */
export const rows = (element: HTMLElement | null) =>
  within(element as HTMLElement)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** The value shown beside a summary term. */
export const summary = (term: string) =>
  [...document.querySelectorAll(".bond-payable-summary dt")].find((dt) => dt.textContent === term)
    ?.nextElementSibling?.textContent;

/** Sets fields by change events, in the order given. */
export function fill(t: Text, inputs: Partial<BondPayableSampleInputs>) {
  for (const [key, value] of Object.entries(inputs))
    fireEvent.change(field(t, key as BondPayableField), { target: { value } });
}
