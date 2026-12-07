// FAMA-24 (D993): helpers shared by the product mix page tests. Keyboard moves come from the bank
// reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type { ProductMixInputs, ProductMixProductField } from "@erp/core/contracts/product-mix";
import type { ProductMixExpectation } from "@erp/core/textbook";
import { decimalText } from "../src/management/page-text.ts";
import type { productMixEn, productMixZh } from "../src/management/product-mix-labels.ts";

export type Text = typeof productMixZh | typeof productMixEn;
type Language = "zh" | "en";
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/management/product-mix${query}`);

const rowName = (t: Text, row: number) => t["productMix.rowN"].replace("{row}", String(row));
/** A product's field by its accessible name, e.g. "第 2 个产品：单价". */
export const cellName = (t: Text, row: number, key: ProductMixProductField) =>
  t["productMix.fieldOf"]
    .replace("{row}", rowName(t, row))
    .replace("{field}", t[`productMix.${key}`]);
export const cell = (t: Text, row: number, key: ProductMixProductField) =>
  screen.getByLabelText(cellName(t, row, key)) as HTMLInputElement;
export const whole = (t: Text, key: "capacity" | "fixedCosts") =>
  screen.getByLabelText(t[`productMix.${key}`]) as HTMLInputElement;
export const removeName = (t: Text, row: number) =>
  t["productMix.removeRow"].replace("{row}", rowName(t, row));
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["productMix.explain"]}` }) as HTMLButtonElement;
export const ranking = (t: Text) =>
  screen.findByRole("table", { name: t["productMix.rankingTable"] });
export const plan = (t: Text) => screen.getByRole("table", { name: t["productMix.planTable"] });
export const noResult = (t: Text) =>
  screen.queryByRole("table", { name: t["productMix.rankingTable"] });
export const region = (t: Text, key: "productMix.profit" | "productMix.contrast") =>
  screen.getByRole("region", { name: t[key] });

/** Each body row of a table as its cells' text. */
export const rows = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** The profit block's figures as [term, value] pairs. */
export const figures = (t: Text) =>
  [...region(t, "productMix.profit").querySelectorAll("dl > div")].map((line) => [
    line.querySelector("dt")?.textContent,
    line.querySelector("dd")?.textContent,
  ]);

/** The two tables and the profit figures as the page should show them, from the scope's JSON (AC 4). */
export function expectedShown(t: Text, language: Language, expected: ProductMixExpectation) {
  const n = (value: string) => decimalText(value, language);
  const order = [...expected.products].sort(
    (a, b) => (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER),
  );
  const state = (row: ProductMixExpectation["products"][number]) => {
    if (row.negativeMargin) return `✖ ${t["productMix.notProduced"]}`;
    return row.demandMet ? `✔ ${t["productMix.demandMet"]}` : `◐ ${t["productMix.demandUnmet"]}`;
  };
  const { totals } = expected;
  return {
    ranking: order.map((row) => [
      row.label,
      n(row.unitContribution),
      n(row.contributionPerHour),
      row.rank === null ? t["productMix.notRanked"] : String(row.rank),
    ]),
    plan: order.map((row) => [
      row.label,
      n(String(row.quantity)),
      n(row.hoursUsed),
      n(row.contribution),
      state(row),
    ]),
    figures: [
      [t["productMix.totalContribution"], n(totals.contribution)],
      [t["productMix.fixedCosts"], n(totals.fixedCosts)],
      [t["productMix.profit"], n(totals.profit)],
      [t["productMix.idleHours"], n(totals.idleHours)],
      [
        t["productMix.nextPerHour"],
        totals.nextContributionPerHour === null ? "—" : n(totals.nextContributionPerHour),
      ],
      [t["productMix.extraHour"], n(totals.extraHourContribution)],
    ],
  };
}

/** Fills the form by change events and button clicks, as a test of the page, not of the keyboard. */
export function fill(t: Text, inputs: ProductMixInputs) {
  fireEvent.change(whole(t, "capacity"), { target: { value: inputs.capacity } });
  fireEvent.change(whole(t, "fixedCosts"), { target: { value: inputs.fixedCosts } });
  const count = () => document.querySelectorAll(".product-mix-inputs-table tbody tr").length;
  while (count() > inputs.products.length)
    fireEvent.click(screen.getByRole("button", { name: removeName(t, count()) }));
  while (count() < inputs.products.length)
    fireEvent.click(screen.getByRole("button", { name: t["productMix.addRow"] }));
  inputs.products.forEach((product, index) => {
    for (const [key, value] of Object.entries(product))
      fireEvent.change(cell(t, index + 1, key as ProductMixProductField), { target: { value } });
  });
}
