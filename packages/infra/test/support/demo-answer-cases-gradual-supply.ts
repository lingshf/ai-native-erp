import {
  type AiInterpretContext,
  calculateGradualSupply,
  type GradualSupplyInput,
  gradualSupplyContextResult,
} from "@erp/core/application";
import { ma44Contrasts, ma44GradualSupply } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-95 (D1353, D990): the `gradualSupply` scope's cases for the demo answer length guard and
// the search's starts: the sample and the contrasts a, b, c, e, f, g, h, t, o, x3, w, w2 and w3,
// which cover all six claim combinations. The field errors n1–n10 and the rule breaks x1 and x2
// never reach a model.

/** Claims never allowed in any answer (D1353 三端措辞 · 不说), checked over the whole answer. */
export const NEVER =
  /分录|一定|保证|应当|应该|建议|最优|最佳|数量折扣|缺货|保险储备|journal|guarantee|\bshould\b|recommend|optimal|\bbest\b|quantity discount|shortage|stockout|stock-out|safety stock/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function gradualSupplyResult(input: GradualSupplyInput) {
  const result = calculateGradualSupply(input);
  if (result.status !== "calculated") throw new Error("MA-44 inputs are calculated");
  return gradualSupplyContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const gradualSupplyContext = (input: GradualSupplyInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "gradualSupply",
    teaching: true,
    language,
    input,
    result: gradualSupplyResult(input),
  }) satisfies AiInterpretContext;

export const gradualSupplyAnswerCases: readonly AnswerCase[] = [
  { name: "MA-44", context: gradualSupplyContext(ma44GradualSupply.inputs) },
  ...Object.entries(ma44Contrasts).map(([name, { inputs }]) => ({
    name: `MA-44 ${name}`,
    context: gradualSupplyContext(inputs),
  })),
];
