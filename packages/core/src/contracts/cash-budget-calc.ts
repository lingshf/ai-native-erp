import {
  type FinancingTerms,
  financeQuarter,
  interestOf,
  interestOn,
  type Loan,
  type Part,
  share,
  sum,
} from "./cash-budget-loans.ts";
import { fixed } from "./exact-decimal.ts";

// FAMA-47 (D1136 ③): MA-19's quarterly cash budget and short-term financing in whole cents
// (BigInt: case 9's loans pass 2⁵³). Rates are in ten-thousandths of a whole (12.34% is 1234).
// A rate's product is rounded half away from zero and the rest found by subtraction, so the
// receivables, payables and cash identities hold to the cent.

export const QUARTERS = 4;
export type Quarterly<T> = readonly [T, T, T, T];

export interface CashBudgetBasis extends FinancingTerms {
  readonly sales: Quarterly<bigint>;
  readonly collectRate: bigint;
  readonly openingReceivables: bigint;
  readonly purchaseRate: bigint;
  readonly payRate: bigint;
  readonly openingPayables: bigint;
  readonly otherExpenses: Quarterly<bigint>;
  readonly capitalSpending: Quarterly<bigint>;
  readonly dividends: Quarterly<bigint>;
  readonly openingCash: bigint;
}

/** The part of one loan repaid in a quarter and the interest paid with it. */
export interface CashRepayment {
  readonly borrowedIn: number;
  readonly principal: string;
  readonly interest: string;
}
export interface CashBudgetQuarter {
  readonly quarter: number;
  readonly collections: string;
  readonly payments: string;
  readonly disbursements: string;
  readonly beforeFinancing: string;
  readonly borrowed: string;
  readonly repaid: string;
  readonly interest: string;
  readonly ending: string;
  readonly repayments: readonly CashRepayment[];
}
/** A loan still owed at year end; its accrued interest is shown, never taken from cash. */
export interface CashOutstanding {
  readonly borrowedIn: number;
  readonly principal: string;
  readonly accruedInterest: string;
}
/** Figures only the page shows: the other rows' year totals and the identities' sums. */
export interface CashBudgetDisplay {
  readonly opening: {
    readonly receivables: string;
    readonly payables: string;
    readonly cash: string;
  };
  readonly purchases: Quarterly<string>;
  readonly totals: {
    readonly sales: string;
    readonly purchases: string;
    readonly payments: string;
    readonly otherExpenses: string;
    readonly capitalSpending: string;
    readonly dividends: string;
  };
  readonly accruedInterest: string;
}
export interface CashBudgetFigures {
  readonly status: "ok";
  readonly quarters: readonly CashBudgetQuarter[];
  readonly totals: {
    readonly collections: string;
    readonly disbursements: string;
    readonly borrowed: string;
    readonly repaid: string;
    readonly interest: string;
  };
  readonly closingReceivables: string;
  readonly closingPayables: string;
  readonly outstanding: readonly CashOutstanding[];
  readonly endingCash: string;
  readonly display: CashBudgetDisplay;
}

const money = (cents: bigint) => fixed(cents, 2);

/** Each quarter's cash in from sales and out to suppliers; what is left over is carried. */
function flowsOf(basis: CashBudgetBasis) {
  let receivable = basis.openingReceivables;
  let payable = basis.openingPayables;
  const flows = basis.sales.map((sales) => {
    const collectedNow = share(sales, basis.collectRate);
    const purchases = share(sales, basis.purchaseRate);
    const paidNow = share(purchases, basis.payRate);
    const flow = { purchases, collections: receivable + collectedNow, payments: payable + paidNow };
    receivable = sales - collectedNow;
    payable = purchases - paidNow;
    return flow;
  });
  return { flows, closingReceivables: receivable, closingPayables: payable };
}

/** One quarter's column in cents. */
interface QuarterRow {
  readonly purchases: bigint;
  readonly collections: bigint;
  readonly payments: bigint;
  readonly disbursements: bigint;
  readonly beforeFinancing: bigint;
  readonly borrowed: bigint;
  readonly repaid: bigint;
  readonly interest: bigint;
  readonly ending: bigint;
}

function quarterFigures(quarter: number, row: QuarterRow, parts: readonly Part[]) {
  return {
    quarter,
    collections: money(row.collections),
    payments: money(row.payments),
    disbursements: money(row.disbursements),
    beforeFinancing: money(row.beforeFinancing),
    borrowed: money(row.borrowed),
    repaid: money(row.repaid),
    interest: money(row.interest),
    ending: money(row.ending),
    repayments: parts.map((part) => ({
      borrowedIn: part.borrowedIn,
      principal: money(part.principal),
      interest: money(part.interest),
    })),
  };
}

/** Each quarter in turn: its flows, its financing on the loans so far, its ending cash. */
function quarterRows(basis: CashBudgetBasis, flows: ReturnType<typeof flowsOf>["flows"]) {
  const loans: Loan[] = [];
  let cash = basis.openingCash;
  const rows = flows.map((flow, k) => {
    const quarter = k + 1;
    const spending = sum(
      [basis.otherExpenses, basis.capitalSpending, basis.dividends].map(
        (values) => values[k] ?? 0n,
      ),
    );
    const disbursements = flow.payments + spending;
    const beforeFinancing = cash + flow.collections - disbursements;
    const { borrowed, parts } = financeQuarter(basis, loans, beforeFinancing, quarter);
    const repaid = sum(parts.map((part) => part.principal));
    const interest = interestOf(parts);
    cash = beforeFinancing + borrowed - repaid - interest;
    const row = {
      ...flow,
      disbursements,
      beforeFinancing,
      borrowed,
      repaid,
      interest,
      ending: cash,
    };
    return { row, parts };
  });
  return { rows, loans, endingCash: cash };
}

/** The loans still owed after the fourth quarter, with interest accrued to its end. */
const outstandingOf = (loans: readonly Loan[], rate: bigint) =>
  loans
    .filter((loan) => loan.owed > 0n)
    .map((loan) => ({ loan, accrued: interestOn(loan.owed, rate, loan.borrowedIn, QUARTERS) }));

/** MA-19's quarterly cash budget from valid cents and rates. */
export function cashBudgetShown(basis: CashBudgetBasis): CashBudgetFigures {
  const { flows, closingReceivables, closingPayables } = flowsOf(basis);
  const { rows, loans, endingCash } = quarterRows(basis, flows);
  const total = (key: keyof QuarterRow) => money(sum(rows.map(({ row }) => row[key])));
  const outstanding = outstandingOf(loans, basis.interestRate);
  return {
    status: "ok",
    quarters: rows.map(({ row, parts }, k) => quarterFigures(k + 1, row, parts)),
    totals: {
      collections: total("collections"),
      disbursements: total("disbursements"),
      borrowed: total("borrowed"),
      repaid: total("repaid"),
      interest: total("interest"),
    },
    closingReceivables: money(closingReceivables),
    closingPayables: money(closingPayables),
    outstanding: outstanding.map(({ loan, accrued }) => ({
      borrowedIn: loan.borrowedIn,
      principal: money(loan.owed),
      accruedInterest: money(accrued),
    })),
    endingCash: money(endingCash),
    display: {
      opening: {
        receivables: money(basis.openingReceivables),
        payables: money(basis.openingPayables),
        cash: money(basis.openingCash),
      },
      purchases: flows.map((flow) => money(flow.purchases)) as unknown as Quarterly<string>,
      totals: {
        sales: money(sum(basis.sales)),
        purchases: total("purchases"),
        payments: total("payments"),
        otherExpenses: money(sum(basis.otherExpenses)),
        capitalSpending: money(sum(basis.capitalSpending)),
        dividends: money(sum(basis.dividends)),
      },
      accruedInterest: money(sum(outstanding.map(({ accrued }) => accrued))),
    },
  };
}
