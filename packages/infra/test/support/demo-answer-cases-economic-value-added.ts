import {
  type AiInterpretContext,
  calculateEconomicValueAdded,
  type EconomicValueAddedClaims,
  type EconomicValueAddedInput,
  economicValueAddedContextResult,
} from "@erp/core/application";
import { ma24Contrasts, ma24EconomicValueAdded } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-57 (D1213, D990): the `economicValueAdded` scope's cases for the demo answer length guard
// and the search's starts: the sample and every valid contrast (a–m3, p–r), the six claim
// combinations' witnesses among them. Case n is field errors and never reaches a model.

/**
 * Claims never allowed in an answer (D1213 ③): a loss when NI is positive or zero, the return
 * equal to or a points gap over the cost rate, invest or raise pay on a positive EVA, W as a
 * statutory or uniform rate, capital structure, share price, market value or valuation, residual
 * income as EVA and more R&D raising EVA.
 */
export const NEVER =
  /亏损|回报率等于资本成本率|高 [\d.]+ 个百分点|应该投资|提高薪酬|法定|统一标准|最优资本结构|股价|市值|估值|剩余收益|研发支出越多|\bloss\b|return equals the cost rate|percentage points above|should invest|raise pay|statutory|uniform rate|optimal capital structure|share price|market value|valuation|residual income|more R&D/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function economicValueAddedResult(input: EconomicValueAddedInput) {
  const result = calculateEconomicValueAdded(input);
  if (result.status !== "calculated") throw new Error("MA-24 inputs are well-formed");
  return economicValueAddedContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const economicValueAddedContext = (
  input: EconomicValueAddedInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "economicValueAdded",
    teaching: true,
    language,
    input,
    result: economicValueAddedResult(input),
  }) satisfies AiInterpretContext;

/** D1213's six reachable combinations: value × profit. */
export const reachable: readonly EconomicValueAddedClaims[] = (
  ["created", "breakEven", "destroyed"] as const
).flatMap((value) =>
  (["profitable", "notProfitable"] as const).map((profit) => ({ value, profit })),
);
/** A claim combination as the search's coverage test spells it. */
export const combination = ({ value, profit }: EconomicValueAddedClaims) => `${value}+${profit}`;

export const economicValueAddedAnswerCases: readonly AnswerCase[] = [
  { name: "MA-24", context: economicValueAddedContext(ma24EconomicValueAdded.inputs) },
  ...Object.entries(ma24Contrasts).map(([name, { inputs }]) => ({
    name: `MA-24 ${name}`,
    context: economicValueAddedContext(inputs),
  })),
];
