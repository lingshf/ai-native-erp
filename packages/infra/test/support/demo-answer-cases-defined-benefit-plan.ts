import {
  type AiInterpretContext,
  calculateDefinedBenefitPlan,
  type DefinedBenefitPlanInput,
  definedBenefitPlanContextResult,
} from "@erp/core/application";
import { fa41Contrasts, fa41DefinedBenefitPlan } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-84 (D1326, D990): the `definedBenefitPlan` scope's cases for the demo answer length guard
// and the search's starts: the sample and the contrasts a, b, c, d′, e′, e2′, f, h, w1 and w2,
// plus a closing obligation of 1110 (no actuarial gain or loss), which together cover all three
// claim values and the three wordings of each remeasurement part. n1–n4
// are field errors and d, e, e2 and g whole-set rules: none reaches a model.

/** Claims never allowed in any answer (D1326 三端措辞 · 不说). */
export const NEVER =
  /设定提存|资产上限|净资产|过去服务成本|计划修改|缩减|结算|死亡率|离职率|薪酬增长|债券|分录|过账|借[：:]|贷[：:]|税|建议|defined contribution|asset ceiling|net (?:defined benefit )?asset|past service|amendment|curtailment|settlement|mortality|turnover|salary growth|bond|journal|posting|\btax|advi[cs]e|recommend/iu;

/** The context's result, recomputed as the scope does: the whitelist only. */
export function definedBenefitPlanResult(input: DefinedBenefitPlanInput) {
  const result = calculateDefinedBenefitPlan(input);
  if (result.status !== "calculated") throw new Error("FA-41 inputs are calculated");
  return definedBenefitPlanContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const definedBenefitPlanContext = (
  input: DefinedBenefitPlanInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "definedBenefitPlan",
    teaching: true,
    language,
    input,
    result: definedBenefitPlanResult(input),
  }) satisfies AiInterpretContext;

export const definedBenefitPlanAnswerCases: readonly AnswerCase[] = [
  { name: "FA-41", context: definedBenefitPlanContext(fa41DefinedBenefitPlan.inputs) },
  ...Object.entries(fa41Contrasts).map(([name, { inputs }]) => ({
    name: `FA-41 ${name}`,
    context: definedBenefitPlanContext(inputs),
  })),
  {
    name: "FA-41 closing obligation 1110",
    context: definedBenefitPlanContext({
      ...fa41DefinedBenefitPlan.inputs,
      closingObligation: "1110",
    }),
  },
];
