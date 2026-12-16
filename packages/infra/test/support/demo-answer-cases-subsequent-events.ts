import {
  type AiInterpretContext,
  calculateSubsequentEvents,
  type SubsequentEventsInput,
  subsequentEventsContextResult,
} from "@erp/core/application";
import { fa34Contrasts, fa34SubsequentEvents } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-66 (D1261, D990): the `subsequentEvents` scope's cases for the demo answer length guard and
// the search's starts: the sample and the valid contrasts a–f, d1–d3 and w1–w4, which witness all
// four reachable branches. n1–n3 are field errors and n3′ an unknown condition, so they reach no
// model.

/** Claims never allowed in an answer (D1261 三端措辞 · 不说). */
export const NEVER =
  /应交所得税|递延所得税|现金流量|追溯|汇算清缴之后|股利|当年报表|tax payable|deferred tax|cash flow|retrospect|after the annual income tax filing|dividend|current year/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function subsequentEventsResult(input: SubsequentEventsInput) {
  const result = calculateSubsequentEvents(input);
  if (result.status !== "calculated") throw new Error("FA-34 inputs are calculated");
  return subsequentEventsContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const subsequentEventsContext = (
  input: SubsequentEventsInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "subsequentEvents",
    teaching: true,
    language,
    input,
    result: subsequentEventsResult(input),
  }) satisfies AiInterpretContext;

export const subsequentEventsAnswerCases: readonly AnswerCase[] = [
  { name: "FA-34", context: subsequentEventsContext(fa34SubsequentEvents.inputs) },
  ...Object.entries(fa34Contrasts).map(([name, { inputs }]) => ({
    name: `FA-34 ${name}`,
    context: subsequentEventsContext(inputs),
  })),
];
