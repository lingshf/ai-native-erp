// FAMA-11 (D902) AC1: FA-4 reconciles FA-1's January net income to operating cash flow, on a new
// company through the public HTTP API. Expectations are the sample's hand-calculated constants
// (D841); only the account → report group mapping is read from the built-in chart.
import { reportGroups } from "@erp/core/domain";
import { expect, it } from "vitest";
import {
  fa1ServiceCycle,
  fa4IndirectCashFlow as sample,
  type IndirectCashFlowExpectation,
} from "@erp/core/textbook";
import {
  type Call,
  createSampleCompany,
  minor,
  postStep,
  startTextbookApi,
} from "../../support/textbook-http.ts";

const { month } = fa1ServiceCycle.company;
const stages = ["adjusted", "unadjusted"] as const;
const cents = (amount: string) => minor(amount, 2);
const balanceSheetOrder = [
  ...reportGroups.ASSET,
  ...reportGroups.LIABILITY,
  ...reportGroups.EQUITY,
];
type TrialRow = { code: string; reportGroup: string; debit: number; credit: number };

const cashFlowReport = (call: Call, stage: (typeof stages)[number]) =>
  call("GET", `/api/v1/reports/cash-flow?company=FA4&month=${month}&stage=${stage}`);

/** Sums the per-account expectation into the chart's report groups, in balance sheet order. */
function groupedWorkingCapital(expected: IndirectCashFlowExpectation, rows: readonly TrialRow[]) {
  const groupOf = new Map(rows.map((row) => [row.code, row.reportGroup]));
  const totals = new Map<string, number>();
  for (const [code, amount] of Object.entries(expected.workingCapital)) {
    const group = groupOf.get(code);
    if (!group) throw new Error(`Account ${code} is not in the chart`);
    totals.set(group, (totals.get(group) ?? 0) + cents(amount));
  }
  return balanceSheetOrder
    .filter((group) => totals.has(group))
    .map((reportGroup) => ({ reportGroup, change: totals.get(reportGroup) }));
}

it("FA-4: both stages match the hand-calculated indirect method, which equals the direct method", async () => {
  const call = await startTextbookApi();
  await createSampleCompany(call, "FA4", fa1ServiceCycle);
  for (const step of fa1ServiceCycle.steps) await postStep(call, "FA4", step);

  for (const stage of stages) {
    const expected = sample.expected[stage];
    const report = await cashFlowReport(call, stage);
    const { indirect } = report.cashFlow;
    const rows: TrialRow[] = report.trial.rows;
    for (const [code, amount] of Object.entries(expected.workingCapital)) {
      const row = rows.find((item) => item.code === code);
      expect(row && row.credit - row.debit, `${stage} ${code}`).toBe(cents(amount));
    }
    expect(indirect).toEqual({
      basisStage: stage,
      netIncome: cents(expected.netIncome),
      nonOperatingPnl: cents(expected.nonOperatingPnl),
      nonCashAdjustments: cents(expected.nonCashAdjustments),
      workingCapital: groupedWorkingCapital(expected, rows),
      operating: cents(expected.operating),
      directOperating: cents(expected.directOperating),
      difference: cents(expected.difference),
    });
    const operating = report.cashFlow.classes.find(
      (row: { cashFlowClass: string }) => row.cashFlowClass === "operating",
    );
    expect(operating.net).toBe(cents(expected.directOperating));
    expect(report.cashFlow.unclassified.count).toBe(0);
  }
});
