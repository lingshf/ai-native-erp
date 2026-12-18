import {
  type AiInterpretContext,
  calculateFundingNeedForecast,
  type FundingNeedForecastInput,
  fundingNeedForecastContextResult,
} from "@erp/core/application";
import { ma29Contrasts, ma29FundingNeedForecast } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-70 (D1278, D990): the `fundingNeedForecast` scope's cases for the demo answer length guard
// and the search's starts: the sample and the valid contrasts a, a2, b, c, c2, c4, c3, e, e2, f,
// h, d1–d5 and w1–w3, which witness thirteen of the fourteen reachable branches; only the random
// property inputs and the structural bound reach decrease·none·present (D1288). n1–n3′ are field
// errors and n4 breaks the whole-set rule, so they reach no model.

/** Claims never allowed in any answer (D1278 三端措辞 · 不说). */
export const NEVER =
  /外部融资销售增长比|可持续增长率|内含增长率|借款|发股|发行股票|资本结构|股利政策|金融负债|融资总需求为负|更好|最优|external financing sales growth|sustainable growth|internal growth|borrow|issue shares|new shares|capital structure|dividend policy|financial liabilities|negative total financing need|better|optimal/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function fundingNeedForecastResult(input: FundingNeedForecastInput) {
  const result = calculateFundingNeedForecast(input);
  if (result.status !== "calculated") throw new Error("MA-29 inputs are calculated");
  return fundingNeedForecastContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const fundingNeedForecastContext = (
  input: FundingNeedForecastInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "fundingNeedForecast",
    teaching: true,
    language,
    input,
    result: fundingNeedForecastResult(input),
  }) satisfies AiInterpretContext;

export const fundingNeedForecastAnswerCases: readonly AnswerCase[] = [
  { name: "MA-29", context: fundingNeedForecastContext(ma29FundingNeedForecast.inputs) },
  ...Object.entries(ma29Contrasts).map(([name, { inputs }]) => ({
    name: `MA-29 ${name}`,
    context: fundingNeedForecastContext(inputs),
  })),
];
