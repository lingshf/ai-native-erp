import {
  type AiInterpretContext,
  calculateNonmonetaryExchange,
  type NonmonetaryExchangeInput,
  nonmonetaryExchangeContextResult,
} from "@erp/core/application";
import { fa31Contrasts, fa31Grid, fa31NonmonetaryExchange } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-62 (D1240, D990): the `nonmonetaryExchange` scope's cases for the demo answer length
// guard and the search's starts: the sample, every valid contrast (a–g, r−, s−, k, k0, k2,
// w1–w4) and the 18-cell grid, which with k witnesses every branch. Cases n1–n3 are field
// errors and r=, s=, k1 and k3 are refused before any model is asked.

/** Claims never allowed in an answer (D1240 不说 column); the principle's 不含增值税 is allowed. */
export const NEVER =
  /营业外收入|营业外支出|投资收益|(?<!不含)增值税|销项|进项|债务重组|多项资产|按公允价值比例分配|以换入资产公允价值为基础|non-operating|investment income|output tax|input tax|debt restructuring|several assets|in proportion to (?:their )?fair values|fair value of the asset received/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function nonmonetaryExchangeResult(input: NonmonetaryExchangeInput) {
  const result = calculateNonmonetaryExchange(input);
  if (result.status !== "calculated") throw new Error("FA-31 inputs are calculated");
  return nonmonetaryExchangeContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const nonmonetaryExchangeContext = (
  input: NonmonetaryExchangeInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "nonmonetaryExchange",
    teaching: true,
    language,
    input,
    result: nonmonetaryExchangeResult(input),
  }) satisfies AiInterpretContext;

export const nonmonetaryExchangeAnswerCases: readonly AnswerCase[] = [
  { name: "FA-31", context: nonmonetaryExchangeContext(fa31NonmonetaryExchange.inputs) },
  ...Object.entries(fa31Contrasts).map(([name, { inputs }]) => ({
    name: `FA-31 ${name}`,
    context: nonmonetaryExchangeContext(inputs),
  })),
  ...fa31Grid.map(({ inputs }, at) => ({
    name: `FA-31 grid ${at + 1}`,
    context: nonmonetaryExchangeContext(inputs),
  })),
];
