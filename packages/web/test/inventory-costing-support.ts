// FAMA-20 (D958): helpers shared by the inventory costing page tests. Keyboard moves come from the
// bank reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type { InventoryCostingInputs } from "@erp/core/contracts/inventory-costing";
import type { InventoryCostingExpectation } from "@erp/core/textbook";
import type {
  inventoryCostingEn,
  inventoryCostingZh,
} from "../src/inventory/inventory-costing-labels.ts";
import { decimalText } from "../src/management/page-text.ts";

export type Text = typeof inventoryCostingZh | typeof inventoryCostingEn;
type Column = "label" | "kind" | "quantity" | "unitCost";
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/inventory-costing${query}`);
/** The input of movement `row` (from 1), by its accessible name. */
export const cell = (t: Text, row: number, column: Column) =>
  screen.getByLabelText(
    t["costing.fieldOf"]
      .replace("{row}", t["costing.rowN"].replace("{row}", String(row)))
      .replace("{field}", t[`costing.${column}`]),
  ) as HTMLInputElement;
export const field = (t: Text, name: "openingQuantity" | "openingUnitCost" | "salesRevenue") =>
  screen.getByLabelText(t[`costing.${name}`]) as HTMLInputElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["costing.explain"]}` }) as HTMLButtonElement;
export const comparison = (t: Text) =>
  screen.findByRole("table", { name: t["costing.comparison"] });
export const noComparison = (t: Text) =>
  screen.queryByRole("table", { name: t["costing.comparison"] });
export const movementRows = () => document.querySelectorAll(".inventory-costing-table tbody tr");

/** Each row of a table below its header, as its cells' text. */
export const rows = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** The comparison table as the page should show it, from the interpret scope's JSON (AC 4). */
export function expectedComparison(
  t: Text,
  language: "zh" | "en",
  figures: InventoryCostingExpectation,
  ranks: Readonly<Record<"fifo" | "weightedAverage" | "movingAverage", string>>,
) {
  const n = (value: string) => decimalText(value, language);
  const unitCost = {
    fifo: t["costing.byLayer"],
    weightedAverage: n(figures.weightedAverage.unitCost),
    movingAverage: t["costing.perIssue"],
  };
  const methods = ["fifo", "weightedAverage", "movingAverage"] as const;
  return [
    ...methods.map((method) => [
      t[`costing.method.${method}`],
      unitCost[method],
      n(figures[method].costOfGoodsSold) + ranks[method],
      n(figures[method].endingInventory),
      n(figures[method].grossProfit),
    ]),
    [
      `${t["costing.available"]
        .replace("{cost}", n(figures.available.cost))
        .replace("{quantity}", n(figures.available.quantity))} ${t["costing.availableNote"]}`,
    ],
  ];
}

/** Fills the form with `inputs`, adding or removing rows by their buttons first. */
export function fill(t: Text, inputs: InventoryCostingInputs) {
  while (movementRows().length > inputs.movements.length)
    fireEvent.click(screen.getAllByRole("button", { name: /^删除|^Remove/u }).at(-1) as Element);
  while (movementRows().length < inputs.movements.length)
    fireEvent.click(screen.getByRole("button", { name: t["costing.addRow"] }));
  for (const name of ["openingQuantity", "openingUnitCost", "salesRevenue"] as const)
    fireEvent.change(field(t, name), { target: { value: inputs[name] } });
  inputs.movements.forEach((movement, index) => {
    for (const column of ["label", "kind", "quantity", "unitCost"] as const)
      if (!cell(t, index + 1, column).disabled)
        fireEvent.change(cell(t, index + 1, column), { target: { value: movement[column] } });
  });
}
