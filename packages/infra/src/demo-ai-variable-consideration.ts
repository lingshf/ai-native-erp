import {
  type VariableConsiderationContext,
  type VariableConsiderationInput,
  variableConsiderationClaimFiguresOf,
  variableConsiderationClaimText,
  variableConsiderationFieldText,
  variableConsiderationMethodName,
  type VariableConsiderationMethod,
  variableConsiderationTeaching,
  variableConsiderationText,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<VariableConsiderationContext, "input" | "result">;
type Result = Exclude<Context["result"], { status: unknown }>;
type Input = VariableConsiderationInput;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

type NumberField = Exclude<keyof Input, "method">;
/** A typed probability to two places, e.g. "20.00". */
const percent = (input: Input, field: NumberField) => variableConsiderationFieldText(input[field]);
/** A typed amount to two places, grouped. */
const amount = (input: Input, field: NumberField) => demoAmount(percent(input, field));
/** {m}: the chosen method's name. */
const method = (language: DemoLanguage, input: Input) =>
  variableConsiderationMethodName(
    language,
    variableConsiderationText(input.method) as VariableConsiderationMethod,
  );

/** Step 1 of the answer (D1340 演示回答): the nine inputs. */
const facts: Record<DemoLanguage, (input: Input) => string> = {
  zh: (i) =>
    `固定对价 ${amount(i, "fixedConsideration")}；可能结果 ${amount(i, "amount1")}（${percent(i, "probability1")}%）、${amount(i, "amount2")}（${percent(i, "probability2")}%）、${amount(i, "amount3")}（${percent(i, "probability3")}%）；方法：${method("zh", i)}；限制上限 ${amount(i, "constraintAmount")}。`,
  en: (i) =>
    `Fixed consideration ${amount(i, "fixedConsideration")}; outcomes ${amount(i, "amount1")} (${percent(i, "probability1")}%), ${amount(i, "amount2")} (${percent(i, "probability2")}%), ${amount(i, "amount3")} (${percent(i, "probability3")}%); method: ${method("en", i)}; constraint limit ${amount(i, "constraintAmount")}.`,
};

/** Step 2: the expected value, the most likely amount and the chosen estimate. */
const estimates: Record<DemoLanguage, (r: Result) => string> = {
  zh: (r) =>
    `期望值 ${demoAmount(r.expectedValue)}，最可能发生金额 ${demoAmount(r.mostLikely)}，按所选方法估计的可变对价为 ${demoAmount(r.estimate)}。`,
  en: (r) =>
    `Expected value ${demoAmount(r.expectedValue)}; most likely amount ${demoAmount(r.mostLikely)}; the chosen method estimates ${demoAmount(r.estimate)}.`,
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${variableConsiderationTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${variableConsiderationTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the estimates, then the two claims. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = variableConsiderationClaimFiguresOf(input, demoAmount);
  const claims = variableConsiderationClaimText(language, result.claims, figures);
  return [facts[language](input), estimates[language](result), ...claims].join(separator[language]);
}

/**
 * FAMA-90 (D1340): the demo interpretation of FA-44, quoting only the context's own figures. The
 * claim sentences are those variable-consideration-claim-text.ts gives for `result.claims`, the
 * same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoVariableConsideration(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
