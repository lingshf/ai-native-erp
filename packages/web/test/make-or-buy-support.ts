// FAMA-21 (D959): helpers shared by the make-or-buy page tests. Keyboard moves come from the bank
// reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type { MakeOrBuyField, MakeOrBuyInputs } from "@erp/core/contracts/make-or-buy";
import type { MakeOrBuyExpectation } from "@erp/core/textbook";
import type { makeOrBuyEn, makeOrBuyZh } from "../src/management/make-or-buy-labels.ts";
import { decimalText } from "../src/management/page-text.ts";

export type Text = typeof makeOrBuyZh | typeof makeOrBuyEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/management/make-or-buy${query}`);
export const field = (t: Text, key: MakeOrBuyField) =>
  screen.getByLabelText(t[`makeOrBuy.field.${key}`]) as HTMLInputElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["makeOrBuy.explain"]}` }) as HTMLButtonElement;
export const relevant = (t: Text) =>
  screen.findByRole("table", { name: t["makeOrBuy.relevantTable"] });
export const noResult = (t: Text) =>
  screen.queryByRole("table", { name: t["makeOrBuy.relevantTable"] });
export const fullTable = (t: Text) => screen.getByRole("table", { name: t["makeOrBuy.fullTable"] });
export const decision = () => document.querySelector(".make-or-buy-figure")?.textContent;

/** Each body row of a table as its cells' text. */
export const rows = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** Both tables as the page should show them, built from the interpret scope's JSON (AC 4). */
export function expectedTables(
  t: Text,
  language: "zh" | "en",
  { inputs, expected }: { inputs: MakeOrBuyInputs; expected: MakeOrBuyExpectation },
) {
  const n = (value: string) => decimalText(value, language);
  const none = t["makeOrBuy.notApplicable"];
  type Row = keyof MakeOrBuyExpectation["make"] | "purchaseCost";
  const row = (key: Row) => t[`makeOrBuy.row.${key}`] + t[`makeOrBuy.row.${key}Basis`];
  const { make, buy, fullCost } = expected;
  return {
    relevant: [
      [row("variableCost"), n(make.variableCost), none],
      [row("avoidableFixedCost"), n(make.avoidableFixedCost), none],
      [row("opportunityCost"), n(make.opportunityCost), none],
      [row("purchaseCost"), none, n(buy.purchaseCost)],
      [row("relevantCost"), n(make.relevantCost), n(buy.purchaseCost)],
    ],
    full: [
      [
        t["makeOrBuy.row.allocatedFixedCost"] + t["makeOrBuy.irrelevant"],
        n(fullCost.allocatedFixedCost),
      ],
      [t["makeOrBuy.row.fullCost"], n(fullCost.total)],
      [t["makeOrBuy.row.fullUnitCost"], n(fullCost.unitCost)],
      [t["makeOrBuy.row.purchasePrice"], n(inputs.purchasePrice)],
    ],
  };
}

/** Fills the form by change events, as a test of the page, not of the keyboard. */
export function fill(t: Text, inputs: Partial<MakeOrBuyInputs>) {
  for (const [key, value] of Object.entries(inputs))
    fireEvent.change(field(t, key as MakeOrBuyField), { target: { value } });
}
