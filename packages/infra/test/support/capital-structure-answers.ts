// FAMA-99 (D1365): MA-46's demo answers for the demo-ai-capital-structure tests — one answer, all
// four (both languages, with and without teaching) and the sample with every contrast by name.
import type { AiInterpretContext, CapitalStructureInput } from "@erp/core/application";
import { ma46CapitalStructure, ma46Contrasts } from "@erp/core/textbook";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import { capitalStructureContext } from "./demo-answer-cases-capital-structure.ts";

export type Language = "zh" | "en";

export const answer = (language: Language, input: CapitalStructureInput, teaching = true) =>
  demoInterpretAnswer({
    ...capitalStructureContext(input, language),
    teaching,
  } satisfies AiInterpretContext);

export const everyAnswer = (input: CapitalStructureInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

export const named = [
  ["sample", ma46CapitalStructure.inputs],
  ...Object.entries(ma46Contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, CapitalStructureInput][];
