import type { ExactDebtInvestment, ExactDebtRow } from "./debt-investment-calc.ts";
import { money, ratePercent } from "./debt-investment-figures.ts";
import { type EffectiveRateRefusal, hundredths, RATE_SCALE } from "./effective-interest.ts";
import { roundedUnits } from "./exact-decimal.ts";

// FAMA-36 (D1070): FA-18's shown layer. FIN-1's exact schedule carries the gross carrying amount;
// each period's interest basis is the stage at the end of the period before (period 1 is gross).
// Stage 3 earns on the amortised cost, never more than the gross interest; the shortfall unwinds
// into the loss allowance and the impairment is what the allowance's change leaves. Whole cents.

export const expectedCreditLossAccounts = [
  "interestReceivable",
  "debtInvestmentAdjustment",
  "investmentIncome",
  "lossAllowance",
  "creditImpairmentLoss",
] as const;
export type ExpectedCreditLossAccount = (typeof expectedCreditLossAccounts)[number];
export const expectedCreditLossSteps = [
  "firstInterest",
  "firstImpairment",
  "lastInterest",
  "lastImpairment",
] as const;
export type ExpectedCreditLossStep = (typeof expectedCreditLossSteps)[number];
export type InterestBasis = "grossCarrying" | "amortisedCost";

/** One period-end assessment as typed: the stage 1–3 and the expected credit loss. */
export interface ExpectedCreditLossAssessment {
  readonly stage: string;
  readonly expectedLoss: string;
}
export interface ExpectedCreditLossLine {
  readonly side: "debit" | "credit";
  readonly account: ExpectedCreditLossAccount;
  readonly amount: string;
}
/** One preview entry; its lines balance and each amount is above zero. */
export interface ExpectedCreditLossEntry {
  readonly step: ExpectedCreditLossStep;
  readonly lines: readonly ExpectedCreditLossLine[];
}
/** One period in the causal order of the page's table. */
export interface ExpectedCreditLossRow {
  readonly period: number;
  readonly stage: number;
  readonly interestBasis: InterestBasis;
  readonly interestBasisAmount: string;
  readonly grossInterest: string;
  readonly interestIncome: string;
  readonly allowanceUnwinding: string;
  readonly expectedLoss: string;
  readonly impairment: string;
  readonly closingGross: string;
  readonly amortisedCost: string;
}
/** The full result: the page shows every assessed period and the four-step preview. */
export interface ExpectedCreditLossFigures {
  readonly status: "ok";
  readonly initialAmount: string;
  readonly couponCash: string;
  readonly effectiveRatePercent: string;
  readonly assessmentRows: number;
  readonly rows: readonly ExpectedCreditLossRow[];
  readonly totalGrossInterest: string;
  readonly totalInterestIncome: string;
  readonly totalImpairment: string;
  readonly profitOrLoss: string;
  readonly closingGross: string;
  readonly closingLossAllowance: string;
  readonly closingAmortisedCost: string;
  readonly entries: readonly ExpectedCreditLossEntry[];
}
/** No effective rate: FIN-1's reason alone, narrower than FIN-1's four keys (D1070 ②). */
export interface ExpectedCreditLossRefusal {
  readonly status: "invalid";
  readonly reason: EffectiveRateRefusal;
}
/** An excerpt row: exactly these eight keys in this order (D1070 ⑤). */
export type ExpectedCreditLossExcerptRow = Pick<
  ExpectedCreditLossRow,
  | "period"
  | "stage"
  | "interestBasis"
  | "interestBasisAmount"
  | "interestIncome"
  | "allowanceUnwinding"
  | "expectedLoss"
  | "impairment"
>;
export interface ExpectedCreditLossExcerpt {
  readonly status: "ok";
  readonly assessmentRows: number;
  readonly excerpt: readonly ExpectedCreditLossExcerptRow[];
  readonly totalInterestIncome: string;
  readonly totalImpairment: string;
  readonly closingLossAllowance: string;
}
export type ExpectedCreditLossContextResult = ExpectedCreditLossExcerpt | ExpectedCreditLossRefusal;

/** One period in cents. */
interface PeriodCents {
  readonly row: ExactDebtRow;
  readonly stage: number;
  readonly basis: InterestBasis;
  readonly basisAmount: bigint;
  readonly income: bigint;
  readonly unwinding: bigint;
  readonly expectedLoss: bigint;
  readonly impairment: bigint;
}

const smaller = (a: bigint, b: bigint) => (a < b ? a : b);
/** Periods 1..m: the basis follows the previous stage; E₀ = 0 and S₀ = 1 (D1070 ③). */
function periodCents(
  exact: ExactDebtInvestment,
  assessments: readonly ExpectedCreditLossAssessment[],
): PeriodCents[] {
  let previousStage = 1;
  let previousLoss = 0n;
  return assessments.map((assessment, index) => {
    const row = exact.schedule[index] as ExactDebtRow;
    const onAmortisedCost = previousStage === 3;
    const basisAmount = onAmortisedCost ? row.opening - previousLoss : row.opening;
    const income = onAmortisedCost
      ? smaller(roundedUnits(basisAmount * exact.rateNumerator, RATE_SCALE), row.interestIncome)
      : row.interestIncome;
    const unwinding = row.interestIncome - income;
    const expectedLoss = hundredths(assessment.expectedLoss);
    const impairment = expectedLoss - previousLoss - unwinding;
    previousStage = Number(assessment.stage);
    previousLoss = expectedLoss;
    const basis: InterestBasis = onAmortisedCost ? "amortisedCost" : "grossCarrying";
    const stage = previousStage;
    return { row, stage, basis, basisAmount, income, unwinding, expectedLoss, impairment };
  });
}

const shownRow = (p: PeriodCents): ExpectedCreditLossRow => ({
  period: p.row.period,
  stage: p.stage,
  interestBasis: p.basis,
  interestBasisAmount: money(p.basisAmount),
  grossInterest: money(p.row.interestIncome),
  interestIncome: money(p.income),
  allowanceUnwinding: money(p.unwinding),
  expectedLoss: money(p.expectedLoss),
  impairment: money(p.impairment),
  closingGross: money(p.row.closing),
  amortisedCost: money(p.row.closing - p.expectedLoss),
});
type PlannedLine = readonly [ExpectedCreditLossLine["side"], ExpectedCreditLossAccount, bigint];
const positive = (amount: bigint) => (amount > 0n ? amount : 0n);

/** An entry of its non-zero lines in the planned order (debits first), or none when all are zero. */
function entryOf(step: ExpectedCreditLossStep, planned: readonly PlannedLine[]) {
  const lines = planned
    .filter(([, , amount]) => amount > 0n)
    .map(([side, account, amount]) => ({ side, account, amount: money(amount) }));
  return lines.length ? [{ step, lines }] : [];
}

/** Interest: the coupon and the adjustment against income and the unwinding into the allowance. */
const interestEntry = (step: ExpectedCreditLossStep, p: PeriodCents) =>
  entryOf(step, [
    ["debit", "interestReceivable", p.row.coupon],
    ["debit", "debtInvestmentAdjustment", positive(p.row.amortisation)],
    ["credit", "investmentIncome", p.income],
    ["credit", "lossAllowance", p.unwinding],
    ["credit", "debtInvestmentAdjustment", positive(-p.row.amortisation)],
  ]);
/** An impairment charged to the allowance, or a reversal released from it. */
const impairmentEntry = (step: ExpectedCreditLossStep, p: PeriodCents) =>
  entryOf(step, [
    ["debit", "creditImpairmentLoss", positive(p.impairment)],
    ["debit", "lossAllowance", positive(-p.impairment)],
    ["credit", "lossAllowance", positive(p.impairment)],
    ["credit", "creditImpairmentLoss", positive(-p.impairment)],
  ]);

/** Period 1's two entries, then period m's unless m is 1. */
function previewEntries(periods: readonly PeriodCents[]): ExpectedCreditLossEntry[] {
  const first = periods[0] as PeriodCents;
  const last = periods[periods.length - 1] as PeriodCents;
  return [
    ...interestEntry("firstInterest", first),
    ...impairmentEntry("firstImpairment", first),
    ...(periods.length > 1
      ? [...interestEntry("lastInterest", last), ...impairmentEntry("lastImpairment", last)]
      : []),
  ];
}
const sum = (periods: readonly PeriodCents[], of: (p: PeriodCents) => bigint) =>
  periods.reduce((total, p) => total + of(p), 0n);

/** FA-18's figures of FIN-1's exact result and valid assessments within each carrying amount. */
export function expectedCreditLossShown(
  exact: ExactDebtInvestment,
  assessments: readonly ExpectedCreditLossAssessment[],
): ExpectedCreditLossFigures {
  const periods = periodCents(exact, assessments);
  const last = periods[periods.length - 1] as PeriodCents;
  const income = sum(periods, (p) => p.income);
  const impairment = sum(periods, (p) => p.impairment);
  return {
    status: "ok",
    initialAmount: money(exact.initialAmount),
    couponCash: money(exact.couponCash),
    effectiveRatePercent: ratePercent(exact.rateNumerator),
    assessmentRows: periods.length,
    rows: periods.map(shownRow),
    totalGrossInterest: money(sum(periods, (p) => p.row.interestIncome)),
    totalInterestIncome: money(income),
    totalImpairment: money(impairment),
    profitOrLoss: money(income - impairment),
    closingGross: money(last.row.closing),
    closingLossAllowance: money(last.expectedLoss),
    closingAmortisedCost: money(last.row.closing - last.expectedLoss),
    entries: previewEntries(periods),
  };
}
const excerptRow = (row: ExpectedCreditLossRow): ExpectedCreditLossExcerptRow => ({
  period: row.period,
  stage: row.stage,
  interestBasis: row.interestBasis,
  interestBasisAmount: row.interestBasisAmount,
  interestIncome: row.interestIncome,
  allowanceUnwinding: row.allowanceUnwinding,
  expectedLoss: row.expectedLoss,
  impairment: row.impairment,
});

/** The context's result: rows 1, 2 and m (every row once when m ≤ 3) and three totals. */
export function expectedCreditLossContextResult(
  result: ExpectedCreditLossFigures | ExpectedCreditLossRefusal,
): ExpectedCreditLossContextResult {
  if (result.status === "invalid") return result;
  const { rows } = result;
  const picked = rows.length <= 3 ? rows : [...rows.slice(0, 2), ...rows.slice(-1)];
  return {
    status: "ok",
    assessmentRows: result.assessmentRows,
    excerpt: picked.map(excerptRow),
    totalInterestIncome: result.totalInterestIncome,
    totalImpairment: result.totalImpairment,
    closingLossAllowance: result.closingLossAllowance,
  };
}
