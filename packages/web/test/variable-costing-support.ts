// FAMA-39 (D1090): helpers shared by the variable and absorption costing page tests. Keyboard moves
// come from the bank reconciliation support (Tab, typing).
import type { VariableCostingField } from "@erp/core/contracts/variable-costing";
import { fireEvent, screen, within } from "@testing-library/react";
import type { variableCostingEn } from "../src/management/variable-costing-labels-en.ts";
import type { variableCostingZh } from "../src/management/variable-costing-labels.ts";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { tab } from "./bank-reconciliation-support.ts";

export type Text = typeof variableCostingZh | typeof variableCostingEn;
type TableKey = "variableTable" | "absorptionTable" | "reconciliationTable";

export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/management/variable-costing${query}`);

export const field = (t: Text, key: VariableCostingField) =>
  screen.getByLabelText(t[`variableCosting.field.${key}`]) as HTMLInputElement;

/** Tabs until the field has focus; fails rather than reaching it any other way. */
export function tabToField(t: Text, key: VariableCostingField) {
  const target = field(t, key);
  for (let step = 0; step < 400; step += 1) if (tab() === target) return target;
  throw new Error(`Tab never reached ${key}`);
}

export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["variableCosting.explain"]}` }) as HTMLButtonElement;

export const table = (t: Text, key: TableKey) =>
  screen.queryByRole("table", { name: t[`variableCosting.${key}`] });
export const variableTable = (t: Text) =>
  screen.findByRole("table", { name: t["variableCosting.variableTable"] });

/** Each row as its cells' text: [label, amount], the header row skipped when there is one. */
export const rows = (element: HTMLElement | null) =>
  within(element as HTMLElement)
    .getAllByRole("row")
    .filter((row) => row.parentElement?.tagName !== "THEAD")
    .map((row) => [...row.children].map((child) => child.textContent));

/** The value shown beside a summary term. */
export const summary = (term: string) =>
  [...document.querySelectorAll(".variable-costing-summary dt")].find(
    (dt) => dt.textContent === term,
  )?.nextElementSibling?.textContent;

export const direction = () => document.querySelector(".variable-costing-direction")?.textContent;
export const staleNotice = () => document.querySelector(".variable-costing-stale");

/** Sets the given inputs by change events, in the order given. */
export function fill(t: Text, inputs: Partial<Record<VariableCostingField, string>>) {
  for (const [key, value] of Object.entries(inputs))
    fireEvent.change(field(t, key as VariableCostingField), { target: { value } });
}

export const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
export const sendButton = () =>
  screen.findByRole("button", {
    name: `✦ ${interpretLabels.zh.demoSend}`,
  }) as Promise<HTMLButtonElement>;
