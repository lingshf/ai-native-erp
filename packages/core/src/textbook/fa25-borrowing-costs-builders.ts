// FA-25 (FAMA-50, D1149): the building blocks of the contrasts' hand-calculated expectations
// (D841), the period, the specific and general figures and the two totals in that order, and
// the inputs several contrasts share.
import type {
  BorrowingCostsExpectation,
  BorrowingCostsSampleClaims,
  BorrowingCostsSampleInputs,
} from "./borrowing-costs-types.ts";
import { fa25Claims, fa25Inputs } from "./fa25-borrowing-costs.ts";

export const MAX = "999999999.99";
export type Five = readonly [string, string, string, string, string];
/** Ig, the capitalisation rate (null without general rows), W, capitalised, expensed. */
export type General = readonly [string, string | null, string, string, string];
export interface Period {
  readonly months: number;
  readonly suspended: readonly number[];
  readonly claims: Partial<BorrowingCostsSampleClaims>;
}
/** Specific: Is, Ic, Y, capitalised, expensed; then the general figures and the two totals. */
export function expected(
  { months, suspended, claims }: Period,
  specific: Five,
  [
    generalInterest,
    capitalisationRate,
    weightedExcess,
    generalCapitalised,
    generalExpensed,
  ]: General,
  [totalCapitalised, totalExpensed]: readonly [string, string],
): BorrowingCostsExpectation {
  const [specificInterest, periodInterest, idleIncome, specificCapitalised, specificExpensed] =
    specific;
  return {
    status: "calculated",
    capitalisedMonths: months,
    suspendedMonths: suspended,
    claims: { ...fa25Claims, ...claims },
    specificInterest,
    periodInterest,
    idleIncome,
    specificCapitalised,
    specificExpensed,
    generalInterest,
    capitalisationRate,
    weightedExcess,
    generalCapitalised,
    generalExpensed,
    totalCapitalised,
    totalExpensed,
  };
}

/** Eight months, May to August suspended; with the sample's specific borrowing. */
export const eightMonths = (claims: Partial<BorrowingCostsSampleClaims> = {}): Period => ({
  months: 8,
  suspended: [5, 6, 7, 8],
  claims,
});
export const wholeYear = (claims: Partial<BorrowingCostsSampleClaims>): Period => ({
  months: 12,
  suspended: [],
  claims: { specificAllocation: "all", ...claims },
});
export const sampleSpecific: Five = ["120000.00", "80000.00", "3750.00", "76250.00", "40000.00"];
export const wholeYearSpecific: Five = ["120000.00", "120000.00", "3750.00", "116250.00", "0.00"];
export const sampleGeneral: General = ["340000.00", "6.8000", "708333.33", "48166.67", "291833.33"];
export const wholeYearGeneral: General = [
  "340000.00",
  "6.8000",
  "875000.00",
  "59500.00",
  "280500.00",
];
/** 875,000.00 of general borrowing at 6.8%: its interest is the allowance, 59,500, exactly. */
export const atCapGeneral: General = ["59500.00", "6.8000", "875000.00", "59500.00", "0.00"];
export const noRows: General = ["0.00", null, "0.00", "0.00", "0.00"];

export const threeMonths = { ...fa25Inputs, interruption: { from: "5", to: "7", abnormal: true } };
export const oneGeneral = (principal: string, rate: string): BorrowingCostsSampleInputs => ({
  ...threeMonths,
  general: [{ principal, rate }],
});
export const singleMonth = (month: string, amount: string) => ({
  ...fa25Inputs,
  start: month,
  end: month,
  interruption: null,
  expenditures: [{ month, amount }],
});
export const smallest = (idleYield: string, amount: string): BorrowingCostsSampleInputs => ({
  ...singleMonth("1", amount),
  specific: { principal: "100.00", rate: "1", idleYield },
  general: [],
});
