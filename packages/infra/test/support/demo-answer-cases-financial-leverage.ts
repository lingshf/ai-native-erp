import {
  type AiInterpretContext,
  calculateFinancialLeverage,
  type FinancialLeverageInput,
  financialLeverageContextResult,
} from "@erp/core/application";
import { ma27Contrasts, ma27Edges, ma27FinancialLeverage } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-65 (D1258, D990): the `financialLeverage` scope's cases for the demo answer length guard
// and the search's starts: the sample, the valid contrasts b–x0 and h, the edges h2, z, z+,
// q1–q3 and the widths wDOL, wA, wB, wS, wE and wN, which witness all twelve branches. n3′ is the
// sample spelt in 20 characters; n1–n3 are field errors and ri breaks the whole-set rule, so they
// reach no model.

/** Claims never allowed in an answer (D1258 不允许的论断). */
export const NEVER =
  /最优资本结构|企业价值|加权平均资本成本|风险偏好|股价|财务杠杆风险|破产|财务困境|MM ?理论|权衡理论|优序融资|相差 0\.01|optimal capital structure|firm value|weighted average cost of capital|risk preference|share price|financial risk|bankrupt|financial distress|\bMM\b|trade-off|pecking[- ]order|differ by 0\.01/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function financialLeverageResult(input: FinancialLeverageInput) {
  const result = calculateFinancialLeverage(input);
  if (result.status !== "calculated") throw new Error("MA-27 inputs are calculated");
  return financialLeverageContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const financialLeverageContext = (
  input: FinancialLeverageInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "financialLeverage",
    teaching: true,
    language,
    input,
    result: financialLeverageResult(input),
  }) satisfies AiInterpretContext;

const { twentyCharacters: _, ...edges } = ma27Edges;
/** Every valid fixed case but n3′, by name. */
export const financialLeverageStarts = { ...ma27Contrasts, ...edges };

export const financialLeverageAnswerCases: readonly AnswerCase[] = [
  { name: "MA-27", context: financialLeverageContext(ma27FinancialLeverage.inputs) },
  ...Object.entries(financialLeverageStarts).map(([name, { inputs }]) => ({
    name: `MA-27 ${name}`,
    context: financialLeverageContext(inputs),
  })),
];
