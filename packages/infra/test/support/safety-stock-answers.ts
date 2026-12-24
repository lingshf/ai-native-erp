// FAMA-93 (D1348): MA-43's demo answers for the demo-ai-safety-stock tests — one answer, all four
// (both languages, with and without teaching) and the sample with every contrast by name.
import type { AiInterpretContext, SafetyStockInput } from "@erp/core/application";
import { ma43Contrasts, ma43SafetyStock } from "@erp/core/textbook";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import { safetyStockContext } from "./demo-answer-cases-safety-stock.ts";

export type Language = "zh" | "en";

export const answer = (language: Language, input: SafetyStockInput, teaching = true) =>
  demoInterpretAnswer({
    ...safetyStockContext(input, language),
    teaching,
  } satisfies AiInterpretContext);

export const everyAnswer = (input: SafetyStockInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

export const named = [
  ["sample", ma43SafetyStock.inputs],
  ...Object.entries(ma43Contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, SafetyStockInput][];
