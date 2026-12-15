// MA-26 (FAMA-61, D1233): the optimal cash balance sample shape. Every value is a decimal string
// with at most two places; amounts are yuan and the rate the percent itself. The textbook layer
// cannot import contracts, so these mirror contracts/optimal-cash-balance*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** The four inputs in Tab order. */
export interface OptimalCashBalanceSampleInputs {
  readonly cashRequirement: string;
  readonly conversionCost: string;
  readonly opportunityRate: string;
  readonly currentBalance: string;
}

/** One column of the cost table, in its row order. */
export interface OptimalCashBalanceSampleColumn {
  readonly balance: string;
  readonly opportunityCost: string;
  readonly transactionCost: string;
  readonly totalCost: string;
  readonly conversions: string;
}
/** Exactly the keys of the result, in its order (D1233). */
export interface OptimalCashBalanceExpectation {
  readonly status: "calculated";
  readonly optimal: OptimalCashBalanceSampleColumn;
  readonly current: OptimalCashBalanceSampleColumn;
  readonly delta: string;
  readonly claims: { readonly position: "below" | "optimal" | "above" };
}
export interface OptimalCashBalanceContrast {
  readonly inputs: OptimalCashBalanceSampleInputs;
  readonly expected: OptimalCashBalanceExpectation;
}
export interface OptimalCashBalanceScenario extends OptimalCashBalanceContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One field-error case: the change and every issue it raises (`field code`), in Tab order. */
export interface OptimalCashBalanceFieldErrorCase {
  readonly change: Partial<OptimalCashBalanceSampleInputs>;
  readonly issues: readonly string[];
}
