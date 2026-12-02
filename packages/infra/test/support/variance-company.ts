// FAMA-07 (D863) test support: a company with the seven accounts of the MA-2 variance entry,
// created only through the public HTTP API, and the MA-2 request against it.
import { expect } from "vitest";
import { fa1ServiceCycle, ma2StandardCost } from "@erp/core/textbook";
import type { TextbookAccount } from "@erp/core/textbook";
import { type Body, type Call, createSampleCompany, minor, trialReport } from "./textbook-http.ts";

const account = (
  code: string,
  name: string,
  category: TextbookAccount["category"],
  reportGroup: string,
): TextbookAccount => ({
  code,
  name,
  category,
  reportGroup,
  normalSide: category === "LIABILITY" ? "CREDIT" : "DEBIT",
  contraOf: null,
});

export const varianceAccountList: readonly TextbookAccount[] = [
  account("1405", "生产成本 / Production cost", "ASSET", "inventory"),
  account("1403", "原材料 / Raw materials", "ASSET", "inventory"),
  account("2211", "应付职工薪酬 / Wages payable", "LIABILITY", "otherLiabilities"),
  account("5401", "材料价格差异 / Materials price variance", "EXPENSE", "costOfSales"),
  account("5402", "材料数量差异 / Materials quantity variance", "EXPENSE", "costOfSales"),
  account("5403", "人工工资率差异 / Labour rate variance", "EXPENSE", "costOfSales"),
  account("5404", "人工效率差异 / Labour efficiency variance", "EXPENSE", "costOfSales"),
];

/** The account of each line of the variance entry. */
export const varianceAccounts = {
  productionCost: "1405",
  materials: "1403",
  wages: "2211",
  materialsPrice: "5401",
  materialsQuantity: "5402",
  labourRate: "5403",
  labourEfficiency: "5404",
};

export const varianceDate = "2026-01-31";

/** A new monthly-teaching CNY company at two places with the seven accounts. */
export function createVarianceCompany(call: Call, code: string) {
  const company = { ...fa1ServiceCycle.company, name: "木制收纳盒工坊 / Storage Box Workshop" };
  return createSampleCompany(call, code, { ...fa1ServiceCycle, company }, varianceAccountList);
}

/** The MA-2 request for `company`, with or without the accounts. */
export function ma2Request(company: string, accounts: object | undefined = varianceAccounts) {
  return {
    company,
    date: varianceDate,
    inputs: ma2StandardCost.inputs,
    ...(accounts ? { accounts } : {}),
  };
}

/** After the MA-2 entry is posted: the trial balance carries exactly its amounts (FAMA §4). */
export async function expectMa2Trial(call: Call, company: string) {
  const amount = (value: string) => minor(value, 2);
  const report = await trialReport(call, company, varianceDate.slice(0, 7), "unadjusted");
  const total = amount(ma2StandardCost.expected.total);
  expect({ debit: report.trial.debit, credit: report.trial.credit }).toEqual({
    debit: total,
    credit: total,
  });
  const balances = Object.fromEntries(
    report.trial.rows
      .filter((row: Body) => row.normalBalance !== 0)
      .map((row: Body) => [row.code, row.normalBalance]),
  );
  // Normal balances: debit accounts credited and the credit-normal liability show their sign.
  expect(balances).toEqual({
    "1405": amount("50000.00"),
    "1403": -amount("30450.00"),
    "2211": amount("21320.00"),
    "5401": -amount("1050.00"),
    "5402": amount("1500.00"),
    "5403": amount("520.00"),
    "5404": amount("800.00"),
  });
}
