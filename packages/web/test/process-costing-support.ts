// FAMA-17 (D937): helpers shared by the process costing page tests. Keyboard moves come from the
// bank reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type { ProcessCostingField } from "@erp/core/contracts/process-costing";
import type { ProcessCostingExpectation } from "@erp/core/textbook";
import { decimalText } from "../src/management/page-text.ts";
import type {
  processCostingEn,
  processCostingZh,
} from "../src/management/process-costing-labels.ts";

export type Text = typeof processCostingZh | typeof processCostingEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/management/process-costing${query}`);
export const field = (t: Text, key: ProcessCostingField) =>
  screen.getByLabelText(t[`processCosting.field.${key}`]) as HTMLInputElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["processCosting.explain"]}` }) as HTMLButtonElement;
export const table = (t: Text) => screen.findByRole("table", { name: t["processCosting.results"] });
export const noTable = (t: Text) =>
  screen.queryByRole("table", { name: t["processCosting.results"] });

/** Types every given field by a change event, as a test of the page, not of the keyboard. */
export function fill(t: Text, inputs: Readonly<Record<ProcessCostingField, string>>) {
  for (const [key, value] of Object.entries(inputs))
    fireEvent.change(field(t, key as ProcessCostingField), { target: { value } });
}

/** Each body row as [item, weighted average, FIFO, difference], the item without its basis note. */
export function cells(element: HTMLElement) {
  return within(element)
    .getAllByRole("row")
    .slice(1)
    .map((row) => {
      const [item, ...rest] = [...row.children] as HTMLElement[];
      const name = item?.firstChild?.textContent ?? "";
      const fifo = rest[1]?.querySelector("summary") ?? rest[1];
      return [name, rest[0]?.textContent, fifo?.textContent, rest[2]?.textContent];
    });
}

type Direction = "higher" | "lower" | "same";
/** The table as the page should show it, built from the interpret scope's JSON (D937 AC4). */
export function expectedCells(
  t: Text,
  language: "zh" | "en",
  figures: ProcessCostingExpectation,
  [completed, endingWip]: readonly Direction[] = ["higher", "lower"],
) {
  const n = (value: string) => decimalText(value, language);
  const { weightedAverage: w, fifo: f, difference: d } = figures;
  const say = (value: string, key: Direction) =>
    language === "zh"
      ? `${n(value)}（${t[`processCosting.${key}`]}）`
      : `${n(value)} (${t[`processCosting.${key}`]})`;
  const average = (cost: typeof w.completed.averageUnitCost) =>
    cost.status === "value" ? n(cost.value) : t["processCosting.notApplicable.noUnitsCompleted"];
  const row = (key: string, of: (method: typeof w | typeof f) => string, difference = "—") => [
    t[`processCosting.row.${key}` as keyof Text],
    of(w),
    of(f),
    difference,
  ];
  return [
    row(
      "equivalentUnits",
      (m) => `${n(m.equivalentUnits.materials)} / ${n(m.equivalentUnits.conversion)}`,
    ),
    row(
      "unitCost",
      (m) => `${n(m.unitCost.materials)} / ${n(m.unitCost.conversion)} / ${n(m.unitCost.total)}`,
    ),
    row("completed", (m) => n(m.completed.total), say(d.completed, completed ?? "same")),
    row("averageUnitCost", (m) => average(m.completed.averageUnitCost)),
    row(
      "endingWip",
      (m) => `${n(m.endingWip.materials)} + ${n(m.endingWip.conversion)} = ${n(m.endingWip.total)}`,
      say(d.endingWip, endingWip ?? "same"),
    ),
  ];
}
