import {
  type AiInterpretContext,
  calculateInvestmentProperty,
  type InvestmentPropertyInput,
  investmentPropertyContextResult,
  investmentPropertyForm,
} from "@erp/core/application";
import { fa27Contrasts, fa27InvestmentProperty } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-54 (D1183, D990): the `investmentProperty` scope's cases for the demo answer length guard:
// the sample and every valid contrast (1–6, 10–13). Cases 7–9 are field errors and never reach a
// model.

/**
 * Claims never allowed, in answers alike (D1183 ③): a change back from the fair value model, fair
 * value model depreciation, impairment, income tax or a ratio, and a fall year's profit being
 * lower. The Copilot instruction names some to forbid them, so only answers are checked.
 */
export const NEVER =
  /可以从公允价值模式转回成本模式|公允价值模式下也计提折旧|计提减值|所得税|每年利润都更高|一定低于成本模式|may change back to the cost model|fair value model also depreciates|impairment|income tax|\bratio\b|higher profit every year|always lower/iu;

/** The page's calculation of a wire input, as the scope calls it. */
export const calculateInvestmentPropertyInput = (input: InvestmentPropertyInput) =>
  calculateInvestmentProperty(investmentPropertyForm(input));

/** The context's result, recomputed as the scope does: the whitelist only. */
export function investmentPropertyResult(input: InvestmentPropertyInput) {
  const result = calculateInvestmentPropertyInput(input);
  if (result.status !== "calculated") throw new Error("FA-27 inputs are well-formed");
  return investmentPropertyContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const investmentPropertyContext = (
  input: InvestmentPropertyInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "investmentProperty",
    teaching: true,
    language,
    input,
    result: investmentPropertyResult(input),
  }) satisfies AiInterpretContext;

export const investmentPropertyAnswerCases: readonly AnswerCase[] = [
  { name: "FA-27", context: investmentPropertyContext(fa27InvestmentProperty.inputs) },
  ...Object.entries(fa27Contrasts).map(([name, { inputs }]) => ({
    name: `FA-27 ${name}`,
    context: investmentPropertyContext(inputs),
  })),
];
