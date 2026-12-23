// FAMA-89 (D1337): MA-41's demo answers for the demo-ai-managerial-statement-analysis tests — one
// answer, all four (both languages, with and without teaching) and the sample with every contrast
// by name.
import type { AiInterpretContext, ManagerialStatementAnalysisInput } from "@erp/core/application";
import { ma41Contrasts, ma41ManagerialStatementAnalysis } from "@erp/core/textbook";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import { managerialStatementAnalysisContext } from "./demo-answer-cases-managerial-statement-analysis.ts";

export type Language = "zh" | "en";

export const answer = (
  language: Language,
  input: ManagerialStatementAnalysisInput,
  teaching = true,
) =>
  demoInterpretAnswer({
    ...managerialStatementAnalysisContext(input, language),
    teaching,
  } satisfies AiInterpretContext);

export const everyAnswer = (input: ManagerialStatementAnalysisInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

export const named = [
  ["sample", ma41ManagerialStatementAnalysis.inputs],
  ...Object.entries(ma41Contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, ManagerialStatementAnalysisInput][];
