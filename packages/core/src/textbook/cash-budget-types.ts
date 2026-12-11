// MA-19 (FAMA-47, D1136): the cash budget sample shape. Decimal strings with two places; rates
// are percentages as typed. The textbook layer cannot import contracts, so these mirror
// contracts/cash-budget.ts and -calc.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** One value per quarter, quarter 1 first. */
export type QuarterlySample = readonly [string, string, string, string];

export interface CashBudgetSampleInputs {
  readonly sales: QuarterlySample;
  readonly collectRate: string;
  readonly openingReceivables: string;
  readonly purchaseRate: string;
  readonly payRate: string;
  readonly openingPayables: string;
  readonly otherExpenses: QuarterlySample;
  readonly capitalSpending: QuarterlySample;
  readonly dividends: QuarterlySample;
  readonly openingCash: string;
  readonly minimumCash: string;
  readonly borrowUnit: string;
  readonly interestRate: string;
}

export interface CashRepaymentExpectation {
  readonly borrowedIn: number;
  readonly principal: string;
  readonly interest: string;
}
export interface CashQuarterExpectation {
  readonly quarter: number;
  readonly collections: string;
  readonly payments: string;
  readonly disbursements: string;
  readonly beforeFinancing: string;
  readonly borrowed: string;
  readonly repaid: string;
  readonly interest: string;
  readonly ending: string;
  readonly repayments: readonly CashRepaymentExpectation[];
}
export interface CashOutstandingExpectation {
  readonly borrowedIn: number;
  readonly principal: string;
  readonly accruedInterest: string;
}
/** Exactly the keys of the result, in order (D1136 ④ plus the page's own rows). */
export interface CashBudgetExpectation {
  readonly status: "ok";
  readonly quarters: readonly CashQuarterExpectation[];
  readonly totals: {
    readonly collections: string;
    readonly disbursements: string;
    readonly borrowed: string;
    readonly repaid: string;
    readonly interest: string;
  };
  readonly closingReceivables: string;
  readonly closingPayables: string;
  readonly outstanding: readonly CashOutstandingExpectation[];
  readonly endingCash: string;
  readonly display: {
    readonly opening: {
      readonly receivables: string;
      readonly payables: string;
      readonly cash: string;
    };
    readonly purchases: QuarterlySample;
    readonly totals: {
      readonly sales: string;
      readonly purchases: string;
      readonly payments: string;
      readonly otherExpenses: string;
      readonly capitalSpending: string;
      readonly dividends: string;
    };
    readonly accruedInterest: string;
  };
}
export interface CashBudgetContrast {
  readonly inputs: CashBudgetSampleInputs;
  readonly expected: CashBudgetExpectation;
}
export interface CashBudgetScenario extends CashBudgetContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
