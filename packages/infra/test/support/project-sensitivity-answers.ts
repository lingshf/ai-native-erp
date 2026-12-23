// FAMA-87 (D1332): MA-40's demo answers for the demo-ai-project-sensitivity tests — one answer, all
// four (both languages, with and without teaching) and the sample with every contrast by name.
import type { AiInterpretContext, ProjectSensitivityInput } from "@erp/core/application";
import { ma40Contrasts, ma40ProjectSensitivity } from "@erp/core/textbook";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import { projectSensitivityContext } from "./demo-answer-cases-project-sensitivity.ts";

export type Language = "zh" | "en";

export const answer = (language: Language, input: ProjectSensitivityInput, teaching = true) =>
  demoInterpretAnswer({
    ...projectSensitivityContext(input, language),
    teaching,
  } satisfies AiInterpretContext);

export const everyAnswer = (input: ProjectSensitivityInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

export const named = [
  ["sample", ma40ProjectSensitivity.inputs],
  ...Object.entries(ma40Contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, ProjectSensitivityInput][];
