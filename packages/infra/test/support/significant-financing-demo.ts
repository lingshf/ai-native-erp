import {
  type AiInterpretContext,
  type SignificantFinancingInput,
  significantFinancingTeaching,
} from "@erp/core/application";
import { fa48Contrasts, fa48SignificantFinancing } from "@erp/core/textbook";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import {
  sfcInput,
  significantFinancingContext,
} from "./demo-answer-cases-significant-financing.ts";

// FAMA-98 (D1364): the demo answer for a significantFinancing input, shared by
// demo-ai-significant-financing{,-bounds}.test.ts.
export type Language = "zh" | "en";
export const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
const teaching = (language: Language) => significantFinancingTeaching(language);
/** The task book's teaching table (中英教学段) as the answer closes with it. */
export const principles = {
  zh: `\n\n会计原理：${teaching("zh").join("")}本页只计算，不记账。`,
  en: `\n\nAccounting principles: ${teaching("en").join(" ")} Nothing is posted.`,
};
export const answer = (language: Language, input: SignificantFinancingInput, teaching = true) =>
  demoInterpretAnswer({
    ...significantFinancingContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
export const everyAnswer = (input: SignificantFinancingInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/** The sample, then every fixed contrast, with its timing and expected claims. */
export const answered = [
  ["sample", fa48SignificantFinancing] as const,
  ...Object.entries(fa48Contrasts),
].map(
  ([name, { inputs, expected }]) =>
    [name, sfcInput(inputs), [expected.claims.expedient, expected.claims.price]] as [
      string,
      SignificantFinancingInput,
      readonly [string, string],
    ],
);
