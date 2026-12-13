import {
  type AiInterpretContext,
  type CostOfCapitalClaims,
  type CostOfCapitalInput,
  calculateCostOfCapital,
  costOfCapitalContextResult,
} from "@erp/core/application";
import { ma23Contrasts, ma23CostOfCapital } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-56 (D1195, D990): the `costOfCapital` scope's cases for the demo answer length guard and
// the search's starts: the sample and every valid contrast (a–m, o–r), the nine claim
// combinations' witnesses among them. Case n is field errors and never reaches a model.

/**
 * Claims never allowed in an answer (D1195 ③): borrowing more lowers WACC, a recommended or more
 * accurate method, WACC for any project, D1 as the dividend paid, optimal capital structure,
 * leverage risk or the share price, case p's "assumption fails", the tax shield as the WACCs'
 * difference or a "lower by" figure, and "the inputs are wrong".
 */
export const NEVER =
  /多借|越多越好|一定降低|应采用|更准确|任何项目的折现率|本期已付股利|最优资本结构|财务杠杆风险|股价|模型前提不成立|股权成本等于增长率|两个 WACC 相差|低 \d|输入错误|债务成本为 0|borrow(?:ing)? more|should use|more accurate|any project|dividend already paid|optimal capital structure|leverage risk|share price|lower by \d|inputs are wrong/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function costOfCapitalResult(input: CostOfCapitalInput) {
  const result = calculateCostOfCapital(input);
  if (result.status !== "calculated") throw new Error("MA-23 inputs are well-formed");
  return costOfCapitalContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const costOfCapitalContext = (input: CostOfCapitalInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "costOfCapital",
    teaching: true,
    language,
    input,
    result: costOfCapitalResult(input),
  }) satisfies AiInterpretContext;

/** D1195's nine reachable combinations: debt × equity gap. */
export const reachable: readonly CostOfCapitalClaims[] = (
  ["absent", "cheaper", "notCheaper"] as const
).flatMap((debt) =>
  (["capmHigher", "ddmHigher", "equal"] as const).map((equityGap) => ({ debt, equityGap })),
);
/** A claim combination as the search's coverage test spells it. */
export const combination = ({ debt, equityGap }: CostOfCapitalClaims) => `${debt}+${equityGap}`;

export const costOfCapitalAnswerCases: readonly AnswerCase[] = [
  { name: "MA-23", context: costOfCapitalContext(ma23CostOfCapital.inputs) },
  ...Object.entries(ma23Contrasts).map(([name, { inputs }]) => ({
    name: `MA-23 ${name}`,
    context: costOfCapitalContext(inputs),
  })),
];
