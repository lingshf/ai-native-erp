// FAMA-22 (D979): helpers shared by the inventory write-down page tests. Keyboard moves come from
// the bank reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type {
  InventoryWriteDownField,
  InventoryWriteDownInputs,
} from "@erp/core/contracts/inventory-write-down";
import type { InventoryWriteDownExpectation } from "@erp/core/textbook";
import { decimalText } from "../src/management/page-text.ts";
import type {
  inventoryWriteDownEn,
  inventoryWriteDownZh,
} from "../src/inventory/inventory-write-down-labels.ts";

export type Text = typeof inventoryWriteDownZh | typeof inventoryWriteDownEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/inventory-write-down${query}`);
/** The input of item `row` (from 1), by its accessible name. */
export const cell = (t: Text, row: number, key: InventoryWriteDownField) =>
  screen.getByLabelText(
    t["writeDown.fieldOf"]
      .replace("{row}", t["writeDown.rowN"].replace("{row}", String(row)))
      .replace("{field}", t[`writeDown.${key}`]),
  ) as HTMLInputElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["writeDown.explain"]}` }) as HTMLButtonElement;
export const itemTable = (t: Text) =>
  screen.findByRole("table", { name: t["writeDown.itemTable"] });
export const noItemTable = (t: Text) =>
  screen.queryByRole("table", { name: t["writeDown.itemTable"] });
export const inputRows = () => document.querySelectorAll(".write-down-inputs-table tbody tr");
/** The totals' adjustment as shown: its icon, its word and its amount. */
export const totalFigure = () => document.querySelector(".write-down-figure")?.textContent;

/** Each body row of the item table as its cells' text. */
export const rows = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

const icon = { provision: "▲", reversal: "▼", none: "—" } as const;

/** The item table as the page should show it, built from the interpret scope's JSON (AC). */
export function expectedRows(
  t: Text,
  language: "zh" | "en",
  figures: InventoryWriteDownExpectation,
) {
  const n = (value: string) => decimalText(value, language);
  return figures.items.map((item) => {
    const { direction, amount } = item.adjustment;
    const word =
      direction === "none" ? t["writeDown.none"] : `${t[`writeDown.${direction}`]} ${n(amount)}`;
    const note = item.nrvBelowZero ? t["writeDown.nrvBelowZero"] : "";
    return [
      item.label,
      n(item.cost),
      `${n(item.netRealizableValue)}${note}`,
      n(item.requiredAllowance),
      n(item.existingAllowance),
      `${icon[direction]} ${word}`,
      n(item.carryingAmount),
    ];
  });
}

/** Fills the form with `inputs`, adding or removing rows by their buttons first. */
export function fill(t: Text, inputs: InventoryWriteDownInputs) {
  while (inputRows().length > inputs.items.length)
    fireEvent.click(screen.getAllByRole("button", { name: /^删除|^Remove/u }).at(-1) as Element);
  while (inputRows().length < inputs.items.length)
    fireEvent.click(screen.getByRole("button", { name: t["writeDown.addRow"] }));
  inputs.items.forEach((item, index) => {
    for (const [key, value] of Object.entries(item))
      fireEvent.change(cell(t, index + 1, key as InventoryWriteDownField), { target: { value } });
  });
}
