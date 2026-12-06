// FAMA-18 (D944): helpers shared by the bad debt allowance page tests. Keyboard moves come from the
// bank reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type { BadDebtAllowanceInputs, BadDebtBucket } from "@erp/core/contracts/bad-debt-allowance";
import type {
  badDebtAllowanceEn,
  badDebtAllowanceZh,
} from "../src/receivables/bad-debt-allowance-labels.ts";

export type Text = typeof badDebtAllowanceZh | typeof badDebtAllowanceEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/bad-debt-allowance${query}`);
/** The input of bucket `row` (from 1), by its accessible name. */
export const cell = (t: Text, row: number, key: keyof BadDebtBucket) =>
  screen.getByLabelText(
    t["badDebt.fieldOf"]
      .replace("{row}", t["badDebt.rowN"].replace("{row}", String(row)))
      .replace("{field}", t[`badDebt.${key}`]),
  ) as HTMLInputElement;
export const existing = (t: Text) =>
  screen.getByLabelText(t["badDebt.existingAllowance"]) as HTMLInputElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["badDebt.explain"]}` }) as HTMLButtonElement;
export const losses = (t: Text) => screen.findByRole("table", { name: t["badDebt.lossTable"] });
export const noLosses = (t: Text) => screen.queryByRole("table", { name: t["badDebt.lossTable"] });

/** Each row of the loss table, body and total, as its cells' text. */
export const rows = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** Types the existing allowance by a change event, as a test of the page, not of the keyboard. */
export const setExisting = (t: Text, value: string) =>
  fireEvent.change(existing(t), { target: { value } });

/** Fills the form with `inputs`, adding or removing rows by their buttons first. */
export function fill(t: Text, inputs: BadDebtAllowanceInputs) {
  const count = () => document.querySelectorAll(".bad-debt-table tbody tr").length;
  while (count() > inputs.buckets.length)
    fireEvent.click(screen.getAllByRole("button", { name: /^删除|^Remove/u }).at(-1) as Element);
  while (count() < inputs.buckets.length)
    fireEvent.click(screen.getByRole("button", { name: t["badDebt.addRow"] }));
  inputs.buckets.forEach((bucket, index) => {
    for (const key of ["label", "balance", "rate"] as const)
      fireEvent.change(cell(t, index + 1, key), { target: { value: bucket[key] } });
  });
  setExisting(t, inputs.existingAllowance);
}
