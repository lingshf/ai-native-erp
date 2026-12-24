import {
  type AiInterpretContext,
  type ContractCostsInput,
  calculateContractCosts,
  contractCostsContextResult,
} from "@erp/core/application";
import { fa47ContractCosts, fa47Contrasts } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-96 (D1361, D990): the `contractCosts` scope's cases for the demo answer length guard and
// the search's starts: the sample and the contrasts a–h, a′, b′, z, x1′, r1, r2 and w, which
// witness all eight claim combinations. The field errors n1–n10 and the rule breaks x1, x1″ and
// x1‴ never reach a model.

/** Words never allowed anywhere in an answer (D1361 三端措辞 · 不说), 23 in all. */
export const NEVER =
  /分录|一定|保证|应当|建议|可变对价|退货|积分|预计负债|增值税|坏账|存货|journal|guarantee|should|recommend|variable consideration|refund|loyalty|provision|\bvat\b|bad debt|inventory/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function contractCostsResult(input: ContractCostsInput) {
  const result = calculateContractCosts(input);
  if (result.status !== "calculated") throw new Error("FA-47 inputs are calculated");
  return contractCostsContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const contractCostsContext = (input: ContractCostsInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "contractCosts",
    teaching: true,
    language,
    input,
    result: contractCostsResult(input),
  }) satisfies AiInterpretContext;

export const contractCostsAnswerCases: readonly AnswerCase[] = [
  { name: "FA-47", context: contractCostsContext(fa47ContractCosts.inputs) },
  ...Object.entries(fa47Contrasts).map(([name, { inputs }]) => ({
    name: `FA-47 ${name}`,
    context: contractCostsContext(inputs),
  })),
];
