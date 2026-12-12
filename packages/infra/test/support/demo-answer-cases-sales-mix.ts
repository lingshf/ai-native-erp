import {
  type AiInterpretContext,
  calculateSalesMix,
  type SalesMixInput,
  salesMixContextResult,
} from "@erp/core/application";
import { ma22Contrasts, ma22SalesMix } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";
import { combinationStarts } from "./demo-answer-cases-sales-mix-combinations.ts";

// FAMA-53 (D1174 ④, D990): the `salesMix` scope's cases for the demo answer length guard: the
// sample and every calculable contrast (case 10's field errors never reach an answer), a start for
// each reachable claim combination those leave out, and six
// products whose margins alternate positive, zero and negative with W > 0, the widest context
// naming several products.

/**
 * Claims never allowed, in any answer (D1174): the product with the highest ratio should be sold
 * more, break-even revenue from the shown units times their prices, units rounded down. The
 * Copilot instruction names them to forbid them, so only answers are checked against this.
 */
export const NEVER =
  /边际贡献率最高的产品应多卖|由各产品保本量乘单价|向下取整|highest ratio should be sold more|shown units times|rounded down/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function salesMixResult(input: SalesMixInput) {
  const result = calculateSalesMix(input);
  if (result.status !== "calculated") throw new Error("MA-22 inputs are well-formed");
  return salesMixContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const salesMixContext = (input: SalesMixInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "salesMix",
    teaching: true,
    language,
    input,
    result: salesMixResult(input),
  }) satisfies AiInterpretContext;

const MAX_UNIT = "999999.99";
const ALMOST = "999999.98";
const MAX_AMOUNT = "999999999.99";
const positive = { price: MAX_UNIT, variableCost: ALMOST, mix: "999" };
const zero = { price: MAX_UNIT, variableCost: MAX_UNIT, mix: "999" };
const negative = { price: ALMOST, variableCost: MAX_UNIT, mix: "998" };

/** Margins 0.01, 0, −0.01 twice over: W = 0.01, and products 3 and 6 named as negative. */
export const alternatingProducts: SalesMixInput = {
  products: [positive, zero, negative, positive, zero, negative],
  fixedCosts: MAX_AMOUNT,
  targetProfit: MAX_AMOUNT,
};

const textbookInputs = [
  { name: "MA-22", input: ma22SalesMix.inputs },
  ...Object.entries(ma22Contrasts).map(([name, { inputs }]) => ({
    name: `MA-22 ${name}`,
    input: inputs,
  })),
];

export const salesMixAnswerCases: readonly AnswerCase[] = [
  ...textbookInputs,
  ...combinationStarts(textbookInputs.map(({ input }) => input)),
  { name: "MA-22 alternating margins", input: alternatingProducts },
].map(({ name, input }) => ({ name, context: salesMixContext(input) }));
