// FAMA-97 (D1362): MA-45's demo answers for the demo-ai-unequal-life-projects tests — one answer,
// all four (both languages, with and without teaching) and the sample with every contrast by name.
import type { AiInterpretContext, UnequalLifeProjectsInput } from "@erp/core/application";
import { ma45Contrasts, ma45UnequalLifeProjects } from "@erp/core/textbook";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import { unequalLifeProjectsContext } from "./demo-answer-cases-unequal-life-projects.ts";

export type Language = "zh" | "en";

export const answer = (language: Language, input: UnequalLifeProjectsInput, teaching = true) =>
  demoInterpretAnswer({
    ...unequalLifeProjectsContext(input, language),
    teaching,
  } satisfies AiInterpretContext);

export const everyAnswer = (input: UnequalLifeProjectsInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

export const named = [
  ["sample", ma45UnequalLifeProjects.inputs],
  ...Object.entries(ma45Contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, UnequalLifeProjectsInput][];
