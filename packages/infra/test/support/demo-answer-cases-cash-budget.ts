import {
  type AiInterpretContext,
  type CashBudgetInput,
  calculateCashBudget,
} from "@erp/core/application";
import { ma19CashBudget, ma19Contrasts, ma19Limits } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-47 (D1136, D990): the `cashBudget` scope's cases for the demo answer length guard: the
// sample and the two widest contexts, case 9 (a loan every quarter, four still owed at year end,
// amounts at the limit) and case 5 (one repayment from two loans).

/**
 * Claims never allowed, in answers and the Copilot instruction alike (D1136 ⑤): repaid in the
 * quarter borrowed, accrued interest taken from cash, credit sales collected in full at once,
 * ending cash as profit.
 */
export const NEVER =
  /当季即可归还|已从现金中扣除|当季全部收现|等于利润|repaid in the (same )?quarter (it is|it was|of) borrow|deducted from cash|collected in full|(equals?|is the same as) (the )?profit/iu;

/** The context's result, recomputed as the scope does: no `status` and no page-only `display`. */
export function cashBudgetResult(input: CashBudgetInput) {
  const calculated = calculateCashBudget(input);
  if (calculated.status !== "ok") throw new Error("MA-19 inputs are well-formed");
  const { status: _ok, display: _shown, ...result } = calculated;
  return result;
}

/** The context the scope builds for `input`; the limit test sets the language and teaching. */
export const cashBudgetContext = (input: CashBudgetInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "cashBudget",
    teaching: true,
    language,
    input,
    result: cashBudgetResult(input),
  }) satisfies AiInterpretContext;

export const cashBudgetAnswerCases: readonly AnswerCase[] = [
  { name: "MA-19", context: cashBudgetContext(ma19CashBudget.inputs) },
  { name: "MA-19 largest (case 9)", context: cashBudgetContext(ma19Limits.largest.inputs) },
  { name: "MA-19 twoLoans (case 5)", context: cashBudgetContext(ma19Contrasts.twoLoans.inputs) },
];
