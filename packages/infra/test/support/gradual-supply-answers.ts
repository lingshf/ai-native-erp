// FAMA-95 (D1353): MA-44's demo answers for the demo-ai-gradual-supply tests — one answer, all four
// (both languages, with and without teaching) and the sample with every contrast by name.
import type { AiInterpretContext, GradualSupplyInput } from "@erp/core/application";
import { ma44Contrasts, ma44GradualSupply } from "@erp/core/textbook";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import { gradualSupplyContext } from "./demo-answer-cases-gradual-supply.ts";

export type Language = "zh" | "en";

export const answer = (language: Language, input: GradualSupplyInput, teaching = true) =>
  demoInterpretAnswer({
    ...gradualSupplyContext(input, language),
    teaching,
  } satisfies AiInterpretContext);

export const everyAnswer = (input: GradualSupplyInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

export const named = [
  ["sample", ma44GradualSupply.inputs],
  ...Object.entries(ma44Contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, GradualSupplyInput][];
