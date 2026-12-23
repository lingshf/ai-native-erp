// FAMA-91 (D1341): MA-42's demo answers for the demo-ai-working-capital-financing tests — one
// answer, all four (both languages, with and without teaching) and the sample with every contrast
// by name.
import type { AiInterpretContext, WorkingCapitalFinancingInput } from "@erp/core/application";
import { ma42Contrasts, ma42WorkingCapitalFinancing } from "@erp/core/textbook";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import { workingCapitalFinancingContext } from "./demo-answer-cases-working-capital-financing.ts";

export type Language = "zh" | "en";

export const answer = (language: Language, input: WorkingCapitalFinancingInput, teaching = true) =>
  demoInterpretAnswer({
    ...workingCapitalFinancingContext(input, language),
    teaching,
  } satisfies AiInterpretContext);

export const everyAnswer = (input: WorkingCapitalFinancingInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

export const named = [
  ["sample", ma42WorkingCapitalFinancing.inputs],
  ...Object.entries(ma42Contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, WorkingCapitalFinancingInput][];
