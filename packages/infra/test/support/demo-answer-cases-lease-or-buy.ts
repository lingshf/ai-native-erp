import {
  type AiInterpretContext,
  calculateLeaseOrBuy,
  type LeaseOrBuyInput,
  leaseOrBuyContextResult,
} from "@erp/core/application";
import {
  inputOf,
  type LeaseOrBuyCaseName,
  leaseOrBuyCases,
} from "../../../core/test/support/lease-or-buy.ts";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-77 (D1311, D990): the `leaseOrBuy` scope's cases for the demo answer length guard and the
// search's starts: the sample and the contrasts a–h, t1 and w1–w3, which cover all four claim
// cells. n1–n3 are field errors and x the whole-set rule: neither reaches a model.

/** Claims never allowed in any answer (D1311 三端措辞 · 不说). */
export const NEVER =
  /融资租赁|经营租赁|使用权资产|租赁负债|增值税|加速折旧|税法残值|出租人|内含利率|会计分录|finance lease|operating lease|right-of-use|lease liability|\bVAT\b|accelerated depreciation|tax residual|lessor|implicit rate|journal entr/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function leaseOrBuyResult(input: LeaseOrBuyInput) {
  const result = calculateLeaseOrBuy(input);
  if (result.status !== "calculated") throw new Error("MA-34 inputs are calculated");
  return leaseOrBuyContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const leaseOrBuyContext = (input: LeaseOrBuyInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "leaseOrBuy",
    teaching: true,
    language,
    input,
    result: leaseOrBuyResult(input),
  }) satisfies AiInterpretContext;

const names = Object.keys(leaseOrBuyCases) as LeaseOrBuyCaseName[];

export const leaseOrBuyAnswerCases: readonly AnswerCase[] = names.map((name) => ({
  name: name === "sample" ? "MA-34" : `MA-34 ${name}`,
  context: leaseOrBuyContext(inputOf(name)),
}));
