// FAMA-25 (D994): helpers shared by the profit-appropriation page tests. Keyboard moves come from the
// bank reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type {
  ProfitAppropriationField,
  ProfitAppropriationInputs,
} from "@erp/core/contracts/profit-appropriation";
import type { ProfitAppropriationExpectation } from "@erp/core/textbook";
import type { profitAppropriationEn } from "../src/equity/profit-appropriation-labels-en.ts";
import type { profitAppropriationZh } from "../src/equity/profit-appropriation-labels.ts";
import { decimalText } from "../src/management/page-text.ts";

export type Text = typeof profitAppropriationZh | typeof profitAppropriationEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/profit-appropriation${query}`);
export const field = (t: Text, key: ProfitAppropriationField) =>
  screen.getByLabelText(t[`appropriation.field.${key}`]) as HTMLInputElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["appropriation.explain"]}` }) as HTMLButtonElement;
export const steps = (t: Text) =>
  screen.findByRole("table", { name: t["appropriation.stepsTable"] });
export const noResult = (t: Text) =>
  screen.queryByRole("table", { name: t["appropriation.stepsTable"] });
export const entries = (t: Text) =>
  screen.getByRole("table", { name: t["appropriation.entriesTable"] });

/** Each body row of a table as its cells' text. */
export const rows = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

const stepKeys = [
  "lossRecovered",
  "appropriationBase",
  "statutoryReserve",
  "discretionaryReserve",
  "distributable",
  "availableToInvestors",
  "dividends",
  "endingRetained",
] as const;

/**
 * Both tables as the page should show them, built from the interpret scope's JSON; `flags` are the
 * notes (icon and words) expected under a step's amount.
 */
export function expectedTables(
  t: Text,
  language: "zh" | "en",
  expected: ProfitAppropriationExpectation,
  flags: Partial<Record<(typeof stepKeys)[number], string>> = {},
) {
  const n = (value: string | null) => (value === null ? "" : decimalText(value, language));
  return {
    steps: stepKeys.map((key) => [
      t[`appropriation.row.${key}`] + t[`appropriation.row.${key}Basis`],
      n(expected[key]) + (flags[key] ? `⚑ ${flags[key]}` : ""),
    ]),
    entries: expected.entries.flatMap(({ kind, lines }) =>
      lines.map((line, index) => [
        index === 0 ? t[`appropriation.entry.${kind}`] : "",
        t[`appropriation.account.${line.account}`],
        n(line.debit),
        n(line.credit),
      ]),
    ),
  };
}

/** Fills the form by change events, as a test of the page, not of the keyboard. */
export function fill(t: Text, inputs: Partial<ProfitAppropriationInputs>) {
  for (const [key, value] of Object.entries(inputs))
    fireEvent.change(field(t, key as ProfitAppropriationField), { target: { value } });
}
