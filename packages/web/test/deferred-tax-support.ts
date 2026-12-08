// FAMA-28 (D1025): helpers shared by the deferred-tax page tests. Keyboard moves come from the bank
// reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type { DeferredTaxRowField, DeferredTaxWholeField } from "@erp/core/contracts/deferred-tax";
import type {
  DeferredTaxExpectation,
  DeferredTaxLossExpectation,
  DeferredTaxSampleInputs,
} from "@erp/core/textbook";
import type { deferredTaxEn } from "../src/income-tax/deferred-tax-labels-en.ts";
import type { deferredTaxZh } from "../src/income-tax/deferred-tax-labels.ts";
import { decimalText } from "../src/management/page-text.ts";

export type Text = typeof deferredTaxZh | typeof deferredTaxEn;
type Language = "zh" | "en";
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/deferred-tax${query}`);

const fillIn = (text: string, params: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (_match, name: string) => params[name] ?? "");
const rowName = (t: Text, row: number) => fillIn(t["deferredTax.rowN"], { row: String(row) });
/** An item's field by its accessible name, e.g. "第 2 个项目：期初计税基础". */
export const cellName = (t: Text, row: number, key: DeferredTaxRowField) =>
  fillIn(t["deferredTax.fieldOf"], { row: rowName(t, row), field: t[`deferredTax.column.${key}`] });
export const cell = (t: Text, row: number, key: DeferredTaxRowField) =>
  screen.getByLabelText(cellName(t, row, key)) as HTMLInputElement | HTMLSelectElement;
export const whole = (t: Text, key: DeferredTaxWholeField) =>
  screen.getByLabelText(t[`deferredTax.field.${key}`]) as HTMLInputElement;
export const removeName = (t: Text, row: number) =>
  fillIn(t["deferredTax.removeRow"], { row: rowName(t, row) });
export const addButton = (t: Text) =>
  screen.getByRole("button", { name: t["deferredTax.addRow"] }) as HTMLButtonElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["deferredTax.explain"]}` }) as HTMLButtonElement;
export const differences = (t: Text) =>
  screen.findByRole("table", { name: t["deferredTax.differencesTable"] });
export const table = (
  t: Text,
  key: "differencesTable" | "taxableTable" | "expenseTable" | "journalTable",
) => screen.queryByRole("table", { name: t[`deferredTax.${key}`] });

/** Each body row of a table as its cells' text. */
export const rows = (element: HTMLElement | null) =>
  within(element as HTMLElement)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** The net profit, effective rate and rate check as [term, value] pairs. */
export const summary = () =>
  [...document.querySelectorAll(".deferred-tax-summary dt")].map((term) => [
    term.textContent,
    term.nextElementSibling?.textContent,
  ]);

/** Fills the whole form by change events, matching the row count first. */
export function fill(t: Text, inputs: DeferredTaxSampleInputs) {
  const { items, ...fields } = inputs;
  for (const [key, value] of Object.entries(fields))
    fireEvent.change(whole(t, key as DeferredTaxWholeField), { target: { value } });
  let count = document.querySelectorAll(".deferred-tax-items tbody tr").length;
  for (; count > items.length; count -= 1)
    fireEvent.click(screen.getByRole("button", { name: removeName(t, count) }));
  for (; count < items.length; count += 1) fireEvent.click(addButton(t));
  items.forEach((item, index) => {
    for (const [key, value] of Object.entries(item))
      fireEvent.change(cell(t, index + 1, key as DeferredTaxRowField), { target: { value } });
  });
}

const kindText = (t: Text, value: string) => {
  if (/^0\.00$/.test(value)) return `– ${t["deferredTax.kind.none"]}`;
  return value.startsWith("-")
    ? `▼ ${t["deferredTax.kind.deductible"]}`
    : `▲ ${t["deferredTax.kind.taxable"]}`;
};

/**
 * The tables as the page should show them, from the scope's hand-calculated JSON; `movements` are
 * each item's movement cell, written out by hand. A tax loss has no balances and no tax tables.
 */
export function expectedDifferences(
  t: Text,
  language: Language,
  inputs: DeferredTaxSampleInputs,
  expected: DeferredTaxExpectation | DeferredTaxLossExpectation,
  movements: readonly string[] = [],
) {
  const n = (value: string) => decimalText(value, language);
  const differenceRows = expected.items.map((row, index) => {
    const entered = inputs.items[index];
    const sides = (["opening", "closing"] as const).flatMap((side) => [
      n(entered?.[`${side}Carrying`] ?? ""),
      n(entered?.[`${side}TaxBase`] ?? ""),
      n(row[`${side}Difference`]) + kindText(t, row[`${side}Difference`]),
    ]);
    if (!("closingAsset" in row)) return [t[`deferredTax.item.${row.item}`], ...sides];
    const balance =
      row.closingAsset !== "0.00"
        ? fillIn(t["deferredTax.dta"], { amount: n(row.closingAsset) })
        : row.closingLiability !== "0.00"
          ? fillIn(t["deferredTax.dtl"], { amount: n(row.closingLiability) })
          : n("0.00");
    return [t[`deferredTax.item.${row.item}`], ...sides, balance, movements[index]];
  });
  return differenceRows;
}

/**
 * The taxable-income, expense and journal tables and the summary as the page should show them;
 * `temporary` is the hand-written −Σ(closing T − opening T) cell, sign included.
 */
export function expectedLines(
  t: Text,
  language: Language,
  inputs: DeferredTaxSampleInputs,
  expected: DeferredTaxExpectation,
  temporary: string,
) {
  const n = (value: string) => decimalText(value, language);
  const movement = (value: string) => (value.startsWith("-") ? n(value) : `+${n(value)}`);
  const balances = ({
    opening,
    closing,
    movement: change,
  }: DeferredTaxExpectation["deferredTaxAsset"]) =>
    fillIn(t["deferredTax.balances"], {
      opening: n(opening),
      closing: n(closing),
      movement: change === "0.00" ? n(change) : movement(change),
    });
  const { theoreticalExpense: theoretical, roundingDifference: difference } =
    expected.reconciliation;
  return {
    taxable: [
      [t["deferredTax.line.accountingProfit"], n(inputs.accountingProfit)],
      [t["deferredTax.line.nonDeductibleExpenses"], n(inputs.nonDeductibleExpenses)],
      [t["deferredTax.line.exemptIncome"], n(inputs.exemptIncome)],
      [t["deferredTax.line.temporary"], temporary],
      [t["deferredTax.line.taxableIncome"], n(expected.taxableIncome)],
    ],
    expense: [
      [t["deferredTax.line.currentTax"], n(expected.currentTax)],
      [t["deferredTax.line.deferredTaxAsset"], balances(expected.deferredTaxAsset)],
      [t["deferredTax.line.deferredTaxLiability"], balances(expected.deferredTaxLiability)],
      [
        t["deferredTax.line.deferredTax"],
        fillIn(t["deferredTax.withEffect"], {
          amount: n(expected.deferredTax),
          effect: t[`deferredTax.effect.${expected.deferredEffect}`],
        }),
      ],
      [t["deferredTax.line.incomeTaxExpense"], n(expected.incomeTaxExpense)],
    ],
    journal: expected.journal.map(({ account, debit, credit }) => [
      t[`deferredTax.account.${account}`],
      debit === "0.00" ? "" : n(debit),
      credit === "0.00" ? "" : n(credit),
    ]),
    summary: [
      [t["deferredTax.line.netProfit"], n(expected.netProfit)],
      [
        t["deferredTax.line.effectiveRate"],
        expected.effectiveRate === null
          ? t["deferredTax.notApplicable"]
          : `${n(expected.effectiveRate)}%`,
      ],
      [
        t["deferredTax.rateCheckTitle"],
        fillIn(t["deferredTax.rateCheck"], {
          theoretical: n(theoretical),
          difference: n(difference),
        }) +
          (difference === "0.00"
            ? ""
            : `⚑ ${fillIn(t["deferredTax.roundingNote"], { difference: n(difference) })}`),
      ],
    ],
  };
}
