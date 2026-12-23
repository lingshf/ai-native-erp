import {
  type AiInterpretContext,
  calculatePortfolioRisk,
  type PortfolioRiskInput,
  portfolioRiskContextResult,
} from "@erp/core/application";
import { ma38Contrasts, ma38PortfolioRisk } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-83 (D1322, D990): the `portfolioRisk` scope's cases for the demo answer length guard and
// the search's starts: the sample and the contrasts a–g, f′, w1 and w2, which cover all three
// claim values. n1–n4 and n2′ are field errors: they never reach a model.

/** Claims never allowed in any answer (D1322 三端措辞 · 不说). */
export const NEVER =
  /CAPM|β|贝塔|有效边界|有效集|资本市场线|最优组合|更好|买入|卖出|资本成本|\bbeta\b|efficient frontier|capital market line|optimal portfolio|\bbetter\b|\bbuy\b|\bsell\b|cost of capital/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function portfolioRiskResult(input: PortfolioRiskInput) {
  const result = calculatePortfolioRisk(input);
  if (result.status !== "calculated") throw new Error("MA-38 inputs are calculated");
  return portfolioRiskContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const portfolioRiskContext = (input: PortfolioRiskInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "portfolioRisk",
    teaching: true,
    language,
    input,
    result: portfolioRiskResult(input),
  }) satisfies AiInterpretContext;

export const portfolioRiskAnswerCases: readonly AnswerCase[] = [
  { name: "MA-38", context: portfolioRiskContext(ma38PortfolioRisk.inputs) },
  ...Object.entries(ma38Contrasts).map(([name, { inputs }]) => ({
    name: `MA-38 ${name}`,
    context: portfolioRiskContext(inputs),
  })),
];
