import {
  type AiInterpretContext,
  calculateShareBasedPayment,
  type ShareBasedPaymentClaims,
  type ShareBasedPaymentInput,
  shareBasedPaymentContextResult,
} from "@erp/core/application";
import { fa29Contrasts, fa29ShareBasedPayment } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-58 (D1217, D990): the `shareBasedPayment` scope's cases for the demo answer length guard
// and the search's starts: the sample and every valid contrast (a–j, w1–w3), the six claim
// combinations' witnesses among them and w3, the four-reversal shape. Cases n1–n4 are field
// errors and never reach a model.

/**
 * Claims never allowed in an answer (D1217 论断清单): a share price raising the expense, cash
 * flow or paying cash, any tax conclusion, an option valuation method, adjusting earlier years or
 * the cost after vesting, the same expense each year, and exercise recognising revenue or the
 * unexercised options reversing the expense.
 */
export const NEVER =
  /股价|现金流|支付现金|所得税|估值|追溯调整|调整以前年度|再调整|每年费用相同|行权确认了收入|应冲回费用|share price|stock price|cash flow|paying cash|\btax|valuation|Black-Scholes|retrospective|earlier years|same each year|recognises? (?:revenue|income)/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function shareBasedPaymentResult(input: ShareBasedPaymentInput) {
  const result = calculateShareBasedPayment(input);
  if (result.status !== "calculated") throw new Error("FA-29 inputs are well-formed");
  return shareBasedPaymentContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const shareBasedPaymentContext = (
  input: ShareBasedPaymentInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "shareBasedPayment",
    teaching: true,
    language,
    input,
    result: shareBasedPaymentResult(input),
  }) satisfies AiInterpretContext;

/** D1217's six reachable combinations: reversal × exercise. */
export const reachable: readonly ShareBasedPaymentClaims[] = (["none", "some"] as const).flatMap(
  (reversal) => (["none", "partial", "full"] as const).map((exercise) => ({ reversal, exercise })),
);
/** A claim combination as the search's coverage test spells it. */
export const combination = ({ reversal, exercise }: ShareBasedPaymentClaims) =>
  `${reversal}+${exercise}`;

export const shareBasedPaymentAnswerCases: readonly AnswerCase[] = [
  { name: "FA-29", context: shareBasedPaymentContext(fa29ShareBasedPayment.inputs) },
  ...Object.entries(fa29Contrasts).map(([name, { inputs }]) => ({
    name: `FA-29 ${name}`,
    context: shareBasedPaymentContext(inputs),
  })),
];
