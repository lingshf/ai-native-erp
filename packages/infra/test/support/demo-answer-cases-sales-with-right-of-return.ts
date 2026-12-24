import {
  type AiInterpretContext,
  calculateSalesWithRightOfReturn,
  type SalesWithRightOfReturnInput,
  salesWithRightOfReturnContextResult,
} from "@erp/core/application";
import { fa46Contrasts, fa46SalesWithRightOfReturn } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-94 (D1352, D990): the `salesWithRightOfReturn` scope's cases for the demo answer length
// guard and the search's starts: the sample and the contrasts a–h, z, z2, all, x1′, r1–r3, u and
// w, which witness all nine claim combinations. The field errors n1–n10 and the rule breaks x1,
// x1″ and x1‴ never reach a model.

/** Words never allowed anywhere in an answer (D1352 三端措辞 · 不说), 21 in all. */
export const NEVER =
  /分录|一定|保证|应当|建议|可变对价|期望值|积分|预计负债|增值税|坏账|journal|guarantee|should|recommend|variable consideration|expected value|loyalty|provision|\bvat\b|bad debt/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function salesWithRightOfReturnResult(input: SalesWithRightOfReturnInput) {
  const result = calculateSalesWithRightOfReturn(input);
  if (result.status !== "calculated") throw new Error("FA-46 inputs are calculated");
  return salesWithRightOfReturnContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const salesWithRightOfReturnContext = (
  input: SalesWithRightOfReturnInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "salesWithRightOfReturn",
    teaching: true,
    language,
    input,
    result: salesWithRightOfReturnResult(input),
  }) satisfies AiInterpretContext;

export const salesWithRightOfReturnAnswerCases: readonly AnswerCase[] = [
  { name: "FA-46", context: salesWithRightOfReturnContext(fa46SalesWithRightOfReturn.inputs) },
  ...Object.entries(fa46Contrasts).map(([name, { inputs }]) => ({
    name: `FA-46 ${name}`,
    context: salesWithRightOfReturnContext(inputs),
  })),
];
