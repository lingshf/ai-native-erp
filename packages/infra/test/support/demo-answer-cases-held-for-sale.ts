import {
  type AiInterpretContext,
  calculateHeldForSale,
  type HeldForSaleInput,
  heldForSaleContextResult,
} from "@erp/core/application";
import { fa33Contrasts, fa33HeldForSale } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-64 (D1256, D990): the `heldForSale` scope's cases for the demo answer length guard and the
// search's starts: the sample and the valid contrasts a–g, r=, r+, z0, rb=, k and w1–w3, which
// witness all seven branches. n3′ is the sample spelt in 20 characters; n1–n3 are field errors
// and rb, rc0, rc1 and rall break whole-set rules, so they reach no model.

/** Claims never allowed in an answer (D1256 不允许的论断); the principle's 不计提折旧 is allowed. */
export const NEVER =
  /处置组|终止经营|出售(?:利得|损失|损益)|资产处置损益|不再划分|终止划分|(?<!不)计提折旧|摊销|转回划分前|一并转回|递延所得税|不超过原值|恢复到原值|全额转回|disposal group|discontinued operation|(?:gain|loss) on (?:the )?sale|ceas\w* to be (?:classified|held)|no longer held|(?<!not )depreciated while|amortis|revers\w* (?:the )?impairment recognised before|deferred tax|original cost/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function heldForSaleResult(input: HeldForSaleInput) {
  const result = calculateHeldForSale(input);
  if (result.status !== "calculated") throw new Error("FA-33 inputs are calculated");
  return heldForSaleContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const heldForSaleContext = (input: HeldForSaleInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "heldForSale",
    teaching: true,
    language,
    input,
    result: heldForSaleResult(input),
  }) satisfies AiInterpretContext;

const { twentyCharacters: _, ...starts } = fa33Contrasts;

export const heldForSaleAnswerCases: readonly AnswerCase[] = [
  { name: "FA-33", context: heldForSaleContext(fa33HeldForSale.inputs) },
  ...Object.entries(starts).map(([name, { inputs }]) => ({
    name: `FA-33 ${name}`,
    context: heldForSaleContext(inputs),
  })),
];
