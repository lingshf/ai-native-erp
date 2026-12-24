import {
  type AiInterpretContext,
  type SalesWithRightOfReturnInput,
  salesWithRightOfReturnTeaching,
} from "@erp/core/application";
import { fa46Contrasts, fa46SalesWithRightOfReturn } from "@erp/core/textbook";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import { salesWithRightOfReturnContext } from "./demo-answer-cases-sales-with-right-of-return.ts";

// FAMA-94 (D1352): the demo answer for a salesWithRightOfReturn input, shared by
// demo-ai-sales-with-right-of-return{,-bounds}.test.ts.
export type Language = "zh" | "en";
export const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
export const principles = {
  zh: `\n\n会计原理：${salesWithRightOfReturnTeaching("zh").join("")}本页只计算，不记账。`,
  en: `\n\nAccounting principles: ${salesWithRightOfReturnTeaching("en").join(" ")} Nothing is posted.`,
};
export const answer = (language: Language, input: SalesWithRightOfReturnInput, teaching = true) =>
  demoInterpretAnswer({
    ...salesWithRightOfReturnContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
export const everyAnswer = (input: SalesWithRightOfReturnInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/** The sample, then every fixed contrast, with its expected claims. */
export const answered = [
  ["sample", fa46SalesWithRightOfReturn] as const,
  ...Object.entries(fa46Contrasts),
].map(
  ([name, { inputs, expected }]) =>
    [name, inputs, [expected.claims.reestimate, expected.claims.settlement]] as [
      string,
      SalesWithRightOfReturnInput,
      readonly [string, string],
    ],
);
