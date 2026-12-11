import {
  type AiInterpretContext,
  type BorrowingCostsInput,
  borrowingCostsContextResult,
  calculateBorrowingCosts,
} from "@erp/core/application";
import { fa25BorrowingCosts, fa25Contrasts } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-50 (D1149, D990): the `borrowingCosts` scope's cases for the demo answer length guard: the
// sample and the widest context, case 11 with every field at its limit.

/**
 * Claims never allowed, in answers and the Copilot instruction alike (D1149 ③): suspended
 * months' interest capitalised, a normal interruption suspending, idle income reducing the
 * general borrowings, a year-end rate, general capitalisation above the interest, specific
 * capitalisation including interest outside the period.
 */
export const NEVER =
  /暂停月份的利息也资本化|正常中断超过 3 个月要暂停|闲置收益冲减一般借款|资本化率按年末余额|一般借款资本化可以超过|专门借款资本化包含资本化期间以外|suspended months'? interest is capitali[sz]ed|normal interruption of (more|over) three months suspends|idle income reduces the general|year-end balances|general capitali[sz]ation (may|can) exceed|specific capitali[sz]ation includes interest outside/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function borrowingCostsResult(input: BorrowingCostsInput) {
  const result = calculateBorrowingCosts(input);
  if (result.status !== "calculated") throw new Error("FA-25 inputs are well-formed");
  return borrowingCostsContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const borrowingCostsContext = (input: BorrowingCostsInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "borrowingCosts",
    teaching: true,
    language,
    input,
    result: borrowingCostsResult(input),
  }) satisfies AiInterpretContext;

export const borrowingCostsAnswerCases: readonly AnswerCase[] = [
  { name: "FA-25", context: borrowingCostsContext(fa25BorrowingCosts.inputs) },
  { name: "FA-25 widest (case 11)", context: borrowingCostsContext(fa25Contrasts.largest.inputs) },
];
