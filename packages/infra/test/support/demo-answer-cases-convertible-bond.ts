import {
  type AiInterpretContext,
  type ConvertibleBondFinancingInput,
  calculateConvertibleBondFinancing,
  convertibleBondContextResult,
} from "@erp/core/application";
import { ma39ConvertibleBond, ma39Contrasts } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-85 (D1327, D990): the `convertibleBond` scope's cases for the demo answer length guard and
// the search's starts: the sample, the contrasts a–e, h, h′, h″, t, q and k10, and the widest
// cases wC and wB, which cover all six claim combinations. n1–n7 are field errors and r1–r5 and
// r3′ whole-set rules: neither reaches a model.

/** Claims never allowed in any answer (D1327 三端措辞 · 不说). */
export const NEVER =
  /负债成分|权益成分|分录|摊余成本|稀释|每股收益|认股权证|一定上涨|保证|应当|建议|liability component|equity component|journal|amortised cost|dilut|earnings per share|warrant|guarantee|\bshould\b|recommend/iu;

const MAX_AMOUNT = "999999.99";

/** wC: the widest conversion value, 10,234,881,049,497.60 (21 characters) at year 10. */
export const wC: ConvertibleBondFinancingInput = {
  faceValue: MAX_AMOUNT,
  issuePrice: MAX_AMOUNT,
  couponRate: "0",
  term: "10",
  conversionRatio: "10000",
  sharePrice: MAX_AMOUNT,
  growthRate: "99.99",
  callYear: "10",
  callPrice: "0.01",
  straightRate: "0.01",
  taxRate: "0",
  equityCost: "99.99",
};

/** wB: the widest straight-bond value, 10,992,503.19 (13 characters) at issue, called at year 1. */
export const wB: ConvertibleBondFinancingInput = {
  faceValue: MAX_AMOUNT,
  issuePrice: MAX_AMOUNT,
  couponRate: "99.99",
  term: "10",
  conversionRatio: "1",
  sharePrice: "0.01",
  growthRate: "0",
  callYear: "1",
  callPrice: MAX_AMOUNT,
  straightRate: "0.01",
  taxRate: "0",
  equityCost: "99.99",
};

/** The context's result, recomputed as the scope does: the whitelist only. */
export function convertibleBondResult(input: ConvertibleBondFinancingInput) {
  const result = calculateConvertibleBondFinancing(input);
  if (result.status !== "calculated") throw new Error("MA-39 inputs are calculated");
  return convertibleBondContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const convertibleBondContext = (
  input: ConvertibleBondFinancingInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "convertibleBond",
    teaching: true,
    language,
    input,
    result: convertibleBondResult(input),
  }) satisfies AiInterpretContext;

export const convertibleBondAnswerCases: readonly AnswerCase[] = [
  { name: "MA-39", context: convertibleBondContext(ma39ConvertibleBond.inputs) },
  ...Object.entries(ma39Contrasts).map(([name, { inputs }]) => ({
    name: `MA-39 ${name}`,
    context: convertibleBondContext(inputs),
  })),
  { name: "MA-39 wC", context: convertibleBondContext(wC) },
  { name: "MA-39 wB", context: convertibleBondContext(wB) },
];
