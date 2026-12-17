// FAMA-26 (D1007): helpers shared by the investment-centre page tests. Keyboard moves come from the
// bank reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type {
  InvestmentCenterField,
  InvestmentCenterInputs,
} from "@erp/core/contracts/investment-center";
import type { InvestmentCenterExpectation } from "@erp/core/textbook";
import type { investmentCenterEn } from "../src/management/investment-center-labels-en.ts";
import type { investmentCenterZh } from "../src/management/investment-center-labels.ts";
import { decimalText } from "../src/management/page-text.ts";

export type Text = typeof investmentCenterZh | typeof investmentCenterEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/management/investment-center${query}`);
export const field = (t: Text, key: InvestmentCenterField) =>
  screen.getByLabelText(t[`center.field.${key}`]) as HTMLInputElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["center.explain"]}` }) as HTMLButtonElement;
/** The ✦ found by its accessible description too; throws unless that is the given reason. */
export const explainDescribedBy = (t: Text, reason: string) =>
  screen.getByRole("button", { name: `✦ ${t["center.explain"]}`, description: reason });
export const figures = (t: Text) => screen.findByRole("table", { name: t["center.table"] });
export const noResult = (t: Text) => screen.queryByRole("table", { name: t["center.table"] });

/** Each row of a table, the header included, as its cells' text. */
export const rows = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .map((row) => [...row.children].map((child) => child.textContent));

/** The decision lines and the conflict sentence, as shown below the table. */
export const decisions = () =>
  [...document.querySelectorAll(".investment-decisions p")].map((line) => line.textContent);

/**
 * The table as the page should show it, built from the interpret scope's JSON and the inputs (the
 * operating income and assets now, and the project's, are the inputs themselves). The change column
 * holds only ROI and residual income, signed, as D1007's table.
 */
export function expectedTable(
  t: Text,
  language: "zh" | "en",
  inputs: InvestmentCenterInputs,
  expected: InvestmentCenterExpectation,
) {
  const m = (value: string) => decimalText(value, language);
  const p = (value: string) => t["center.percent"].replace("{value}", m(value));
  const { current: c, project, after } = expected;
  const head = [t["center.column.item"], t["center.column.current"]];
  const body = [
    [t["center.row.margin"], p(c.margin)],
    [t["center.row.turnover"], t["center.times"].replace("{value}", m(c.turnover))],
    [t["center.row.operatingIncome"], m(inputs.operatingIncome)],
    [t["center.row.averageAssets"], m(inputs.averageAssets)],
    [t["center.row.roi"], p(c.roi)],
    [t["center.row.requiredReturn"], m(c.requiredReturn)],
    [t["center.row.residualIncome"], m(c.residualIncome)],
  ];
  if (!project || !after) return [head, ...body];
  const none = ["—", "—", "—"];
  const rises = (value: string) => (Number(value) > 0 ? `+${m(value)}` : m(value));
  const more = [
    none,
    none,
    [m(inputs.projectIncome), m(after.operatingIncome), "—"],
    [m(inputs.projectInvestment), m(after.averageAssets), "—"],
    [p(project.roi), p(after.roi), rises(after.roiChange)],
    [m(project.requiredReturn), m(after.requiredReturn), "—"],
    [m(project.residualIncome), m(after.residualIncome), rises(after.residualIncomeChange)],
  ];
  const columns = ["project", "after", "change"] as const;
  return [
    [...head, ...columns.map((key) => t[`center.column.${key}`])],
    ...body.map((row, index) => [...row, ...(more[index] ?? [])]),
  ];
}

/** Fills the form by change events, as a test of the page, not of the keyboard. */
export function fill(t: Text, inputs: Partial<InvestmentCenterInputs>) {
  for (const [key, value] of Object.entries(inputs))
    fireEvent.change(field(t, key as InvestmentCenterField), { target: { value } });
}
