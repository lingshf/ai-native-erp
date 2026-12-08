// FAMA-29 (D1031): helpers shared by the job-costing page tests. Keyboard moves come from the bank
// reconciliation support (Tab, Enter or Space, typing) — no mouse events in those tests.
import { fireEvent, screen, within } from "@testing-library/react";
import type { JobCostingRowField, JobCostingWholeField } from "@erp/core/contracts/job-costing";
import type { JobCostingContrast } from "@erp/core/textbook";
import type { jobCostingEn } from "../src/management/job-costing-labels-en.ts";
import type { jobCostingZh } from "../src/management/job-costing-labels.ts";
import { decimalText } from "../src/management/page-text.ts";

export type Text = typeof jobCostingZh | typeof jobCostingEn;
type Language = "zh" | "en";
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/management/job-costing${query}`);

const fillIn = (text: string, params: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (_match, name: string) => params[name] ?? "");
const rowName = (t: Text, row: number) => fillIn(t["jobCosting.jobN"], { row: String(row) });
/** A job's field by its accessible name, e.g. "订单 J2：工时". */
export const cellName = (t: Text, row: number, key: JobCostingRowField) =>
  fillIn(t["jobCosting.fieldOf"], { row: rowName(t, row), field: t[`jobCosting.column.${key}`] });
export const cell = (t: Text, row: number, key: JobCostingRowField) =>
  screen.getByLabelText(cellName(t, row, key)) as HTMLInputElement | HTMLSelectElement;
export const whole = (t: Text, key: JobCostingWholeField) =>
  screen.getByLabelText(t[`jobCosting.field.${key}`]) as HTMLInputElement;
export const removeName = (t: Text, row: number) =>
  fillIn(t["jobCosting.removeRow"], { row: rowName(t, row) });
export const addButton = (t: Text) =>
  screen.getByRole("button", { name: t["jobCosting.addRow"] }) as HTMLButtonElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["jobCosting.explain"]}` }) as HTMLButtonElement;
export const costSheets = (t: Text) =>
  screen.findByRole("table", { name: t["jobCosting.costTable"] });
export const table = (t: Text, key: "costTable" | "flowTable" | "compareTable") =>
  screen.queryByRole("table", { name: t[`jobCosting.${key}`] });

/** Each body row of a table as its cells' text. */
export const rows = (element: HTMLElement | null) =>
  within(element as HTMLElement)
    .getAllByRole("row")
    .slice(1)
    .map((row) => [...row.children].map((child) => child.textContent));

/** Fills the whole form by change events, matching the row count first. */
export function fill(t: Text, inputs: JobCostingContrast["inputs"]) {
  const { jobs, ...fields } = inputs;
  for (const [key, value] of Object.entries(fields))
    fireEvent.change(whole(t, key as JobCostingWholeField), { target: { value } });
  let count = document.querySelectorAll(".job-costing-jobs tbody tr").length;
  for (; count > jobs.length; count -= 1)
    fireEvent.click(screen.getByRole("button", { name: removeName(t, count) }));
  for (; count < jobs.length; count += 1) fireEvent.click(addButton(t));
  jobs.forEach((job, index) => {
    for (const [key, value] of Object.entries(job))
      fireEvent.change(cell(t, index + 1, key as JobCostingRowField), { target: { value } });
  });
}

/** The cost sheets, cost-flow table, rate line and difference text from the hand-worked JSON. */
export function expectedPage(
  t: Text,
  language: Language,
  { inputs, expected }: JobCostingContrast,
) {
  const n = (value: string) => decimalText(value, language);
  const { totals } = expected;
  const dash = `${t["jobCosting.notApplicable"]}${t["jobCosting.inProcessUnit"]}`;
  const sheets = expected.jobs.map((job, at) => [
    job.job,
    t[`jobCosting.status.${job.status}`],
    n(job.units),
    n(job.directMaterials),
    n(job.directLabour),
    n(inputs.jobs[at]?.labourHours ?? ""),
    n(job.appliedOverhead),
    n(job.totalCost),
    job.unitCost === null ? dash : n(job.unitCost),
  ]);
  const totalRow = [
    t["jobCosting.totals"],
    n(totals.directMaterials),
    n(totals.directLabour),
    "",
    n(totals.appliedOverhead),
    n(totals.totalCost),
    "",
  ];
  const effect = expected.differenceEffect;
  return {
    sheets: [...sheets, totalRow],
    flow: [
      [t["jobCosting.flow.workInProcess"], n(expected.workInProcess)],
      [t["jobCosting.flow.finishedGoods"], n(expected.finishedGoods)],
      [t["jobCosting.flow.costOfGoodsSold"], n(expected.costOfGoodsSold)],
    ],
    flowSum: fillIn(t["jobCosting.flowSum"], { total: n(totals.totalCost) }),
    rate: fillIn(t["jobCosting.rate"], { rate: expected.predeterminedRate }),
    effect: t[`jobCosting.effect.${effect}`],
    difference: fillIn(t[`jobCosting.difference.${effect}`], {
      actual: n(expected.actualOverhead),
      applied: n(totals.appliedOverhead),
      amount: n(expected.overheadDifference.replace(/^-/u, "")),
      adjusted: n(expected.adjustedCostOfGoodsSold),
    }),
  };
}
