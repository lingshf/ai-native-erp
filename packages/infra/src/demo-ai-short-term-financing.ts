import {
  type ShortTermFinancingClaimFigures,
  type ShortTermFinancingContext,
  shortTermFinancingClaimFigures,
  shortTermFinancingClaimText,
  shortTermFinancingTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<ShortTermFinancingContext, "input" | "result">;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** Step 1 of the answer (D1319 演示回答): the five inputs, as the claim sentences quote them. */
const facts: Record<DemoLanguage, (f: ShortTermFinancingClaimFigures) => string> = {
  zh: (f) =>
    `现金折扣率 ${f.discountRate}%，折扣期 ${f.discountDays} 天，信用期 ${f.creditDays} 天，短期借款名义年利率 ${f.loanRate}%，补偿性余额比例 ${f.compensatingBalance}%。`,
  en: (f) =>
    `Cash discount ${f.discountRate}%, discount period ${f.discountDays} days, credit period ${f.creditDays} days, nominal loan rate ${f.loanRate}% a year, compensating balance ${f.compensatingBalance}%.`,
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${shortTermFinancingTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${shortTermFinancingTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the method sentence, then the financing claim. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = shortTermFinancingClaimFigures(result, input, demoAmount);
  const claims = shortTermFinancingClaimText(language, result.claims, figures);
  return [facts[language](figures), ...claims].join(separator[language]);
}

/**
 * FAMA-81 (D1319): the demo interpretation of MA-37, quoting only the context's own figures.
 * The method and claim sentences are those short-term-financing-claim-text.ts gives for
 * `result.claims`, the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoShortTermFinancing(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
