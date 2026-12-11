// MA-19 (FAMA-47, D1136): a quarterly cash budget with short-term financing. Sales of 400,000,
// 600,000, 500,000 and 700,000 are 60% collected in the quarter; purchases are half of sales and
// half paid in the quarter. A capital spend of 300,000 leaves quarter 2 at −110,000 before
// financing, so 150,000 is borrowed (minimum 40,000, unit 10,000); quarter 3 repays 110,000 with
// 2,200 interest (1% a quarter, two quarters) and quarter 4 the last 40,000 with 1,200, ending the
// year with 111,600. Own data in the style of textbook examples; every expected value is a
// hand-calculated constant checked by an exact-fraction script, never computed by the system
// under test (D841).
import type {
  CashBudgetSampleInputs,
  CashBudgetScenario,
  CashOutstandingExpectation,
  CashQuarterExpectation,
  CashRepaymentExpectation,
} from "./cash-budget-types.ts";

export const ZERO = "0.00";
export const noQuarters = [ZERO, ZERO, ZERO, ZERO] as const;

/** A part of one loan repaid, with its own interest. */
export const repay = (
  borrowedIn: number,
  principal: string,
  interest: string,
): CashRepaymentExpectation => ({ borrowedIn, principal, interest });

/** A loan still owed at year end with the interest accrued to quarter 4. */
export const owed = (
  borrowedIn: number,
  principal: string,
  accruedInterest: string,
): CashOutstandingExpectation => ({ borrowedIn, principal, accruedInterest });

/**
 * One quarter's column: the flows [collections, payments, disbursements, before financing], then
 * the financing [borrowed, repaid, interest, ending] and the parts repaid.
 */
export const quarter = (
  seq: number,
  [collections, payments, disbursements, beforeFinancing]: readonly [
    string,
    string,
    string,
    string,
  ],
  [borrowed, repaid, interest, ending]: readonly [string, string, string, string],
  repayments: readonly CashRepaymentExpectation[] = [],
): CashQuarterExpectation => ({
  quarter: seq,
  collections,
  payments,
  disbursements,
  beforeFinancing,
  borrowed,
  repaid,
  interest,
  ending,
  repayments,
});

/** The sample's collections and payments; every contrast that keeps its sales keeps these. */
const sampleCollections = ["360000.00", "520000.00", "540000.00", "620000.00"] as const;
const samplePayments = ["190000.00", "250000.00", "275000.00", "300000.00"] as const;

/** A quarter of a contrast with the sample's sales and purchase terms. */
export const sampleQuarter = (
  seq: number,
  [disbursements, beforeFinancing]: readonly [string, string],
  financing: readonly [string, string, string, string],
  repayments: readonly CashRepaymentExpectation[] = [],
): CashQuarterExpectation =>
  quarter(
    seq,
    [
      sampleCollections[seq - 1] ?? "",
      samplePayments[seq - 1] ?? "",
      disbursements,
      beforeFinancing,
    ],
    financing,
    repayments,
  );

/**
 * The opening balances and year totals only the page shows, with the sample's sales and purchase
 * terms and its opening receivables and payables.
 */
export const sampleDisplay = (
  otherExpenses: string,
  capitalSpending: string,
  accruedInterest: string,
  openingCash = "50000.00",
) => ({
  opening: { receivables: "120000.00", payables: "90000.00", cash: openingCash },
  purchases: ["200000.00", "300000.00", "250000.00", "350000.00"] as const,
  totals: {
    sales: "2200000.00",
    purchases: "1100000.00",
    payments: "1015000.00",
    otherExpenses,
    capitalSpending,
    dividends: "60000.00",
  },
  accruedInterest,
});

export const ma19Inputs: CashBudgetSampleInputs = {
  sales: ["400000.00", "600000.00", "500000.00", "700000.00"],
  collectRate: "60",
  openingReceivables: "120000.00",
  purchaseRate: "50",
  payRate: "50",
  openingPayables: "90000.00",
  otherExpenses: ["150000.00", "150000.00", "150000.00", "150000.00"],
  capitalSpending: [ZERO, "300000.00", ZERO, ZERO],
  dividends: [ZERO, ZERO, ZERO, "60000.00"],
  openingCash: "50000.00",
  minimumCash: "40000.00",
  borrowUnit: "10000.00",
  interestRate: "1",
};

/** The sample with some inputs changed; the contrasts are written this way. */
export const withMa19 = (changes: Partial<CashBudgetSampleInputs>): CashBudgetSampleInputs => ({
  ...ma19Inputs,
  ...changes,
});

/** Quarters 1 and 2 as in the sample; also the start of contrasts 4, 6′ and 7. */
export const ma19Q1 = sampleQuarter(1, ["340000.00", "70000.00"], [ZERO, ZERO, ZERO, "70000.00"]);
export const ma19Q2 = sampleQuarter(
  2,
  ["700000.00", "-110000.00"],
  ["150000.00", ZERO, ZERO, "40000.00"],
);

export const ma19CashBudget: CashBudgetScenario = {
  id: "MA-19",
  title: "季度现金预算与短期融资 / Quarterly cash budget and short-term financing",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["7 Budgeting"] },
    { book: "cpa-caiwu-chengben", chapters: ["全面预算"] },
  ],
  inputs: ma19Inputs,
  expected: {
    status: "ok",
    quarters: [
      ma19Q1,
      ma19Q2,
      // 155,000 − P × 1.02 ≥ 40,000: P ≤ 112,745.09, so 110,000 with 110,000 × 1% × 2 = 2,200.
      sampleQuarter(
        3,
        ["425000.00", "155000.00"],
        [ZERO, "110000.00", "2200.00", "42800.00"],
        [repay(2, "110000.00", "2200.00")],
      ),
      // The last 40,000 with 40,000 × 1% × 3 = 1,200.
      sampleQuarter(
        4,
        ["510000.00", "152800.00"],
        [ZERO, "40000.00", "1200.00", "111600.00"],
        [repay(2, "40000.00", "1200.00")],
      ),
    ],
    totals: {
      collections: "2040000.00",
      disbursements: "1975000.00",
      borrowed: "150000.00",
      repaid: "150000.00",
      interest: "3400.00",
    },
    // 120,000 + 2,200,000 − 2,040,000 and 90,000 + 1,100,000 − 1,015,000.
    closingReceivables: "280000.00",
    closingPayables: "175000.00",
    outstanding: [],
    endingCash: "111600.00",
    display: sampleDisplay("600000.00", "300000.00", ZERO),
  },
};
