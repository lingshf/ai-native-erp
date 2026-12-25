import {
  type AiInterpretContext,
  type CapitalStructureInput,
  calculateCapitalStructure,
  capitalStructureContextResult,
} from "@erp/core/application";
import { ma46CapitalStructure, ma46Contrasts } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-99 (D1365, D990): the `capitalStructure` scope's cases for the demo answer length guard
// and the search's starts: the sample and the contrasts a–h, r, k, w, w′ and x3′, which cover all
// eight claim combinations. The field errors n1–n12 and the rule breaks x1–x5 never reach a model.

/**
 * Words never allowed in any answer (D1365 三端措辞 · 不说, 23 items), checked over the whole
 * answer, teaching paragraph included; English case-insensitive.
 */
export const NEVER =
  /分录|一定|保证|应当|建议|每股收益|无差别|MM 理论|权衡理论|破产|增长|账面|journal|guarantee|should|recommend|earnings per share|indifference|modigliani|trade-off|bankruptcy|growth|book value/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function capitalStructureResult(input: CapitalStructureInput) {
  const result = calculateCapitalStructure(input);
  if (result.status !== "calculated") throw new Error("MA-46 inputs are calculated");
  return capitalStructureContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const capitalStructureContext = (
  input: CapitalStructureInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "capitalStructure",
    teaching: true,
    language,
    input,
    result: capitalStructureResult(input),
  }) satisfies AiInterpretContext;

export const capitalStructureAnswerCases: readonly AnswerCase[] = [
  { name: "MA-46", context: capitalStructureContext(ma46CapitalStructure.inputs) },
  ...Object.entries(ma46Contrasts).map(([name, { inputs }]) => ({
    name: `MA-46 ${name}`,
    context: capitalStructureContext(inputs),
  })),
];
