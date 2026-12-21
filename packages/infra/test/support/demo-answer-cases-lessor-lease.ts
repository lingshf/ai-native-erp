import {
  type AiInterpretContext,
  calculateLessorLease,
  type LessorLeaseInput,
  lessorLeaseContextResult,
} from "@erp/core/application";
import { fa38Contrasts, fa38LessorLease } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-75 (D1309, D990): the `lessorLease` scope's cases for the demo answer length guard and the
// search's starts: the sample and the contrasts a–f, e′, n4′ and w1–w3, which cover all four
// claim cells and both classifications. n1–n3 are field errors and n4 a whole-set rule: neither
// reaches a model.

/** Claims never allowed in any answer (D1309 三端措辞 · 不说). */
export const NEVER =
  /承租人|租赁负债|使用权资产|所有权转移|优惠购买|专用资产|折旧|售后租回|转租|租赁变更|应当出租|应当购买|经营好坏|lessee|lease liability|right-of-use|transfer of ownership|ownership transfer|bargain purchase|speciali[sz]ed asset|depreciat|sale and leaseback|sublease|lease modification|should lease|should buy|well the business/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function lessorLeaseResult(input: LessorLeaseInput) {
  const result = calculateLessorLease(input);
  if (result.status !== "calculated") throw new Error("FA-38 inputs are calculated");
  return lessorLeaseContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const lessorLeaseContext = (input: LessorLeaseInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "lessorLease",
    teaching: true,
    language,
    input,
    result: lessorLeaseResult(input),
  }) satisfies AiInterpretContext;

export const lessorLeaseAnswerCases: readonly AnswerCase[] = [
  { name: "FA-38", context: lessorLeaseContext(fa38LessorLease.inputs) },
  ...Object.entries(fa38Contrasts).map(([name, { inputs }]) => ({
    name: `FA-38 ${name}`,
    context: lessorLeaseContext(inputs),
  })),
];
