// FAMA-19 (D945): helpers shared by the special order page tests. Keyboard moves come from the bank
// reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type { SpecialOrderField, SpecialOrderInputs } from "@erp/core/contracts/special-order";
import type { SpecialOrderExpectation } from "@erp/core/textbook";
import type { specialOrderEn, specialOrderZh } from "../src/management/special-order-labels.ts";
import { decimalText } from "../src/management/page-text.ts";

export type Text = typeof specialOrderZh | typeof specialOrderEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/management/special-order${query}`);
export const field = (t: Text, key: SpecialOrderField) =>
  screen.getByLabelText(t[`specialOrder.field.${key}`]) as HTMLInputElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["specialOrder.explain"]}` }) as HTMLButtonElement;
export const incremental = (t: Text) =>
  screen.findByRole("table", { name: t["specialOrder.incrementalTable"] });
export const noResult = (t: Text) =>
  screen.queryByRole("table", { name: t["specialOrder.incrementalTable"] });
export const profit = (t: Text) =>
  screen.getByRole("table", { name: t["specialOrder.profitTable"] });
export const decision = () => document.querySelector(".special-order-figure")?.textContent;

/** Each body row of a table as its cells' text. */
export const rows = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** Both tables as the page should show them, built from the interpret scope's JSON (AC 4). */
export function expectedTables(t: Text, language: "zh" | "en", figures: SpecialOrderExpectation) {
  const n = (value: string) => decimalText(value, language);
  const keys = [
    "revenue",
    "variableCost",
    "specificFixedCost",
    "opportunityCost",
    "profit",
  ] as const;
  const { fixedCost, withoutOrder, withOrder } = figures.profit;
  return {
    incremental: keys.map((key) => [
      t[`specialOrder.row.${key}`] + t[`specialOrder.row.${key}Basis`],
      n(figures.incremental[key]),
    ]),
    profit: [
      [
        t["specialOrder.row.fixedCost"] + t["specialOrder.irrelevant"],
        n(fixedCost),
        n(fixedCost),
        n("0.00"),
      ],
      [
        t["specialOrder.row.operatingProfit"],
        n(withoutOrder),
        n(withOrder),
        n(figures.incremental.profit),
      ],
    ],
  };
}

/** Fills the form by change events, as a test of the page, not of the keyboard. */
export function fill(t: Text, inputs: Partial<SpecialOrderInputs>) {
  for (const [key, value] of Object.entries(inputs))
    fireEvent.change(field(t, key as SpecialOrderField), { target: { value } });
}
