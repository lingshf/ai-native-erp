import {
  type AiInterpretContext,
  calculateFairValueMeasurement,
  type FairValueMeasurementInput,
  fairValueMeasurementContextResult,
} from "@erp/core/application";
import { fa40Contrasts, fa40FairValueMeasurement } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-82 (D1321, D990): the `fairValueMeasurement` scope's cases for the demo answer length guard
// and the search's starts: the sample and the contrasts a–c, d′, e′, f, g, w1 and w2, which cover
// all four claim values. n1–n4 are field errors and d and e whole-set rules: none reaches a model.

/** Claims never allowed in any answer (D1321 三端措辞 · 不说). */
export const NEVER =
  /公允价值层次|第[一二三]层次|估值技术|市场法|收益法|成本法|最佳用途|负债|权益工具|初始确认|利得|损失|应当在.*出售|应在.*出售|是否为主要市场|属于主要市场|hierarchy|level [123]\b|valuation technique|market approach|income approach|cost approach|highest and best use|liabilit|own equity|day-one|initial recognition|\bgains?\b|\bloss(?:es)?\b|should (?:be )?sold|should sell|qualifies as/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function fairValueMeasurementResult(input: FairValueMeasurementInput) {
  const result = calculateFairValueMeasurement(input);
  if (result.status !== "calculated") throw new Error("FA-40 inputs are calculated");
  return fairValueMeasurementContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const fairValueMeasurementContext = (
  input: FairValueMeasurementInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "fairValueMeasurement",
    teaching: true,
    language,
    input,
    result: fairValueMeasurementResult(input),
  }) satisfies AiInterpretContext;

export const fairValueMeasurementAnswerCases: readonly AnswerCase[] = [
  { name: "FA-40", context: fairValueMeasurementContext(fa40FairValueMeasurement.inputs) },
  ...Object.entries(fa40Contrasts).map(([name, { inputs }]) => ({
    name: `FA-40 ${name}`,
    context: fairValueMeasurementContext(inputs),
  })),
];
