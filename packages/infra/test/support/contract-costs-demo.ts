import {
  type AiInterpretContext,
  type ContractCostsInput,
  contractCostsTeaching,
} from "@erp/core/application";
import { fa47ContractCosts, fa47Contrasts } from "@erp/core/textbook";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import { contractCostsContext } from "./demo-answer-cases-contract-costs.ts";

// FAMA-96 (D1361): the demo answer for a contractCosts input, shared by
// demo-ai-contract-costs{,-bounds}.test.ts.
export type Language = "zh" | "en";
export const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
export const principles = {
  zh: `\n\n会计原理：${contractCostsTeaching("zh").join("")}本页只计算，不记账。`,
  en: `\n\nAccounting principles: ${contractCostsTeaching("en").join(" ")} Nothing is posted.`,
};
export const answer = (language: Language, input: ContractCostsInput, teaching = true) =>
  demoInterpretAnswer({
    ...contractCostsContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
export const everyAnswer = (input: ContractCostsInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/** The sample, then every fixed contrast, with its expected claims. */
export const answered = [
  ["sample", fa47ContractCosts] as const,
  ...Object.entries(fa47Contrasts),
].map(
  ([name, { inputs, expected }]) =>
    [name, inputs, [expected.claims.expedient, expected.claims.impairment]] as [
      string,
      ContractCostsInput,
      readonly [string, string],
    ],
);
