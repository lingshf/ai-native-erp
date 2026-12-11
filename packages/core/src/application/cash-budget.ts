// FAMA-47 (D1136): the server side of MA-19 uses the browser's calculation unchanged; this file
// also holds the one place its claims are decided (S60 rule 23). The Copilot instruction
// (ai-interpret-scopes/cash-budget.ts) and the demo answer (infra demo-ai-cash-budget.ts) both
// read `cashBudgetClaims`, never the figures directly, to choose what they may say.
import type { CashBudgetFigures } from "@erp/core/contracts/cash-budget";

export {
  type CashBudgetFigures,
  type CashBudgetInput,
  type CashBudgetResult,
  calculateCashBudget,
} from "@erp/core/contracts/cash-budget";
export { cashBudgetInputSchema } from "@erp/core/contracts/cash-budget-schema";

/** The whitelist (D1136 ④): no `status` (UI state) and no `display` (page-only rows). */
export type CashBudgetContextResult = Pick<
  CashBudgetFigures,
  "quarters" | "totals" | "closingReceivables" | "closingPayables" | "outstanding" | "endingCash"
>;

/** What may be said about one result; each entry is decided from its numbers alone. */
export interface CashBudgetClaims {
  /** Quarters that borrowed, earliest first. */
  readonly borrowedIn: readonly number[];
  /** Quarters that repaid any principal. */
  readonly repaidIn: readonly number[];
  /** Quarters whose repayment took from two loans or more, earliest loan first. */
  readonly acrossLoans: readonly number[];
  /** Nothing was borrowed all year. */
  readonly noBorrowing: boolean;
  /** Something was borrowed and nothing is owed at year end. */
  readonly allRepaid: boolean;
  /** Some loan is still owed at year end; its interest accrues and is not paid. */
  readonly owedAtYearEnd: boolean;
}

const isZero = (amount: string) => /^-?0\.00$/u.test(amount);

/** S60 rule 23: the cash budget's only claim gate. */
export function cashBudgetClaims(result: CashBudgetContextResult): CashBudgetClaims {
  const quartersWhere = (test: (q: CashBudgetContextResult["quarters"][number]) => boolean) =>
    result.quarters.filter(test).map(({ quarter }) => quarter);
  const borrowedIn = quartersWhere((q) => !isZero(q.borrowed));
  const owedAtYearEnd = result.outstanding.length > 0;
  return {
    borrowedIn,
    repaidIn: quartersWhere((q) => !isZero(q.repaid)),
    acrossLoans: quartersWhere((q) => q.repayments.length >= 2),
    noBorrowing: borrowedIn.length === 0,
    allRepaid: borrowedIn.length > 0 && !owedAtYearEnd,
    owedAtYearEnd,
  };
}
