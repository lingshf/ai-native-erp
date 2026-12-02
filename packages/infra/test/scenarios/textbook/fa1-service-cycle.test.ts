// FAMA-01 (D841): FA-1, a service business's month from journal entries to the statements,
// on a new company through the public HTTP API. Expectations are the sample's hand-calculated
// constants (FAMA §4), never values read back from the system.
import { expect, it } from "vitest";
import { fa1ServiceCycle as sample, type TextbookTrial } from "@erp/core/textbook";
import {
  type Body,
  type Call,
  closeMonth,
  createSampleCompany,
  minor,
  postStep,
  startTextbookApi,
  trialReport,
} from "../../support/textbook-http.ts";

const { month, scale } = sample.company;
const amount = (value: string) => minor(value, scale);

function expectTrial(report: Body, expected: TextbookTrial) {
  expect({ debit: report.trial.debit, credit: report.trial.credit }).toEqual({
    debit: amount(expected.debit),
    credit: amount(expected.credit),
  });
  const codes = report.trial.rows.map((row: Body) => row.code);
  expect(codes).toEqual(expect.arrayContaining(Object.keys(expected.balances)));
  // Accounts the sample does not use (the rest of the default chart) stay at zero.
  const balances = Object.fromEntries(
    report.trial.rows.map((row: Body) => [row.code, row.normalBalance]),
  );
  const wanted = Object.fromEntries(
    codes.map((code: string) => [code, amount(expected.balances[code] ?? "0")]),
  );
  expect(balances).toEqual(wanted);
  expect(report.reconciliation.allPass).toBe(true);
}

function expectStatements(report: Body) {
  const expected = sample.expected.statements;
  expect(report.income.month).toEqual({
    revenue: amount(expected.revenue),
    expense: amount(expected.expense),
    profit: amount(expected.profit),
  });
  expect(report.balanceSheet).toEqual({
    assets: amount(expected.assets),
    liabilities: amount(expected.liabilities),
    capitalAndRetained: amount(expected.capitalAndRetained),
    currentEarnings: amount(expected.currentEarnings),
    equity: amount(expected.equity),
  });
  expect(report.contraGroups.map(({ accounts: _, ...group }: Body) => group)).toEqual(
    expected.contra.map((group) => ({
      account: group.account,
      gross: amount(group.gross),
      contra: amount(group.contra),
      net: amount(group.net),
    })),
  );
  const checks = Object.fromEntries(
    report.reconciliation.checks.map((check: Body) => [check.id, check.pass]),
  );
  expect(checks).toMatchObject({ balanceSheet: true, equitySummary: true, profit: true });
}

/** Another company in the same database (acceptance item 3), posting capital and revenue
 * on the default chart only. */
async function seedNeighbour(call: Call) {
  await createSampleCompany(call, "OTHER", sample, []);
  for (const step of sample.steps.filter(({ id }) => id === "1" || id === "5"))
    await postStep(call, "OTHER", step);
  return await trialReport(call, "OTHER", month, "adjusted");
}

it("FA-1: the service-business cycle matches the hand-calculated trial balances and statements", async () => {
  const call = await startTextbookApi();
  const neighbour = await seedNeighbour(call);
  await createSampleCompany(call, "FA1", sample);
  for (const step of sample.steps) {
    const receipt = await postStep(call, "FA1", step);
    expect(receipt.module).toBeNull();
  }

  expectTrial(await trialReport(call, "FA1", month, "unadjusted"), sample.expected.unadjusted);
  const adjusted = await trialReport(call, "FA1", month, "adjusted");
  expectTrial(adjusted, sample.expected.adjusted);
  expectStatements(adjusted);

  const close = await closeMonth(call, "FA1", month);
  expect(close).toMatchObject({ action: "close", blockers: [] });
  expect(close.netProfit).toBe(amount(sample.expected.statements.profit));
  expectTrial(await trialReport(call, "FA1", month, "postClosing"), sample.expected.postClosing);

  const after = await trialReport(call, "OTHER", month, "adjusted");
  expect(after.trial).toEqual(neighbour.trial);
});
