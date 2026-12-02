// FAMA (D841): compares a posted sample's reports with the sample's hand-calculated constants
// (FAMA §4), never with values read back from the system.
import { expect } from "vitest";
import type {
  JournalCycleScenario,
  TextbookCashFlow,
  TextbookStatements,
  TextbookTrial,
} from "@erp/core/textbook";
import { type Body, type Call, closeMonth, minor, trialReport } from "./textbook-http.ts";

type Amount = (value: string) => number;

/** The trial's totals and every account's normal balance; unlisted accounts are zero. */
export function expectTrial(report: Body, expected: TextbookTrial, amount: Amount) {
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

function expectStatements(report: Body, expected: TextbookStatements, amount: Amount) {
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

function expectCashFlow(report: Body, expected: TextbookCashFlow, amount: Amount) {
  const classes = Object.fromEntries(
    report.cashFlow.classes.map(({ cashFlowClass, ...total }: Body) => [cashFlowClass, total]),
  );
  const wanted = (name: "operating" | "investing" | "financing") => ({
    inflow: amount(expected[name].inflow),
    outflow: amount(expected[name].outflow),
    net: amount(expected[name].net),
  });
  expect(classes).toEqual({
    operating: wanted("operating"),
    investing: wanted("investing"),
    financing: wanted("financing"),
  });
  expect(report.cashFlow.change).toBe(amount(expected.change));
  expect(report.cashFlow.unclassified.count).toBe(expected.unclassified);
  const check = report.reconciliation.checks.find((item: Body) => item.id === "cashFlow");
  expect(check.pass).toBe(expected.unclassified === 0);
}

/**
 * With every step of `sample` posted for `company`: the unadjusted and adjusted trials and the
 * statements, then the period close and the post-closing trial, all equal the sample's constants.
 */
export async function expectCycleResults(
  call: Call,
  company: string,
  sample: JournalCycleScenario,
) {
  const { month, scale } = sample.company;
  const amount: Amount = (value) => minor(value, scale);
  const { expected } = sample;
  expectTrial(await trialReport(call, company, month, "unadjusted"), expected.unadjusted, amount);
  const adjusted = await trialReport(call, company, month, "adjusted");
  expectTrial(adjusted, expected.adjusted, amount);
  expectStatements(adjusted, expected.statements, amount);
  if (expected.cashFlow) expectCashFlow(adjusted, expected.cashFlow, amount);

  const close = await closeMonth(call, company, month);
  expect(close).toMatchObject({ action: "close", blockers: [] });
  expect(close.netProfit).toBe(amount(expected.statements.profit));
  const postClosing = await trialReport(call, company, month, "postClosing");
  expectTrial(postClosing, expected.postClosing, amount);
  // Closing entries never touch cash, so the statement is the same after the close.
  if (expected.cashFlow) expectCashFlow(postClosing, expected.cashFlow, amount);
}
