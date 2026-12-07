// FAMA-23 (D980): helpers shared by the keep-or-drop page tests. Keyboard moves come from the bank
// reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type { KeepOrDropField, KeepOrDropInputs } from "@erp/core/contracts/keep-or-drop";
import type { KeepOrDropExpectation } from "@erp/core/textbook";
import type { keepOrDropEn, keepOrDropZh } from "../src/management/keep-or-drop-labels.ts";
import { decimalText } from "../src/management/page-text.ts";

export type Text = typeof keepOrDropZh | typeof keepOrDropEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/management/keep-or-drop${query}`);
export const field = (t: Text, key: KeepOrDropField) =>
  screen.getByLabelText(t[`keepOrDrop.field.${key}`]) as HTMLInputElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["keepOrDrop.explain"]}` }) as HTMLButtonElement;
export const product = (t: Text) =>
  screen.findByRole("table", { name: t["keepOrDrop.productTable"] });
export const noResult = (t: Text) =>
  screen.queryByRole("table", { name: t["keepOrDrop.productTable"] });
export const companyTable = (t: Text) =>
  screen.getByRole("table", { name: t["keepOrDrop.companyTable"] });
export const decision = () => document.querySelector(".keep-or-drop-figure")?.textContent;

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
  { expected }: { expected: KeepOrDropExpectation },
) {
  const n = (value: string) => decimalText(value, language);
  const { product: shown, companyProfit } = expected;
  const row = (key: keyof KeepOrDropExpectation["product"]) => [
    t[`keepOrDrop.row.${key}`] + t[`keepOrDrop.row.${key}Basis`],
    n(shown[key]),
  ];
  return {
    product: [
      row("revenue"),
      row("variableCost"),
      row("contributionMargin"),
      row("avoidableFixedCost"),
      row("segmentMargin"),
      row("allocatedFixedCost"),
      row("operatingProfit"),
    ],
    company: [[t["keepOrDrop.row.companyProfit"], n(companyProfit.keep), n(companyProfit.drop)]],
  };
}

/** Fills the form by change events, as a test of the page, not of the keyboard. */
export function fill(t: Text, inputs: Partial<KeepOrDropInputs>) {
  for (const [key, value] of Object.entries(inputs))
    fireEvent.change(field(t, key as KeepOrDropField), { target: { value } });
}
