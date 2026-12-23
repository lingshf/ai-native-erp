import type { AiInterpretContext, VariableConsiderationInput } from "@erp/core/application";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import { variableConsiderationContext } from "./demo-answer-cases-variable-consideration.ts";
import { fa44Cases, fa44Sample, fa44SampleClaims } from "./variable-consideration-cases.ts";

// FAMA-90 (D1340): the demo answer for a variableConsideration input, shared by
// demo-ai-variable-consideration{,-bounds}.test.ts.
export type Language = "zh" | "en";
export const answer = (language: Language, input: VariableConsiderationInput, teaching = true) =>
  demoInterpretAnswer({
    ...variableConsiderationContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
export const everyAnswer = (input: VariableConsiderationInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/** The sample, then every fixed contrast, with its claims. */
export const answered = [
  ["sample", fa44Sample, fa44SampleClaims],
  ...Object.entries(fa44Cases).map(([name, { input, claims }]) => [name, input, claims]),
] as [string, VariableConsiderationInput, readonly [string, string]][];
