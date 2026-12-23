import {
  type WorkingCapitalFinancingContext,
  workingCapitalFinancingClaimFigures,
  workingCapitalFinancingClaimText,
  workingCapitalFinancingFactsText,
  workingCapitalFinancingMethodText,
  workingCapitalFinancingTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<WorkingCapitalFinancingContext, "input" | "result">;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${workingCapitalFinancingTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${workingCapitalFinancingTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the method sentence, the strategy and peak claims. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = workingCapitalFinancingClaimFigures(result, input);
  return [
    workingCapitalFinancingFactsText(language, figures),
    workingCapitalFinancingMethodText(language, figures),
    ...workingCapitalFinancingClaimText(language, result.claims, figures),
  ].join(separator[language]);
}

/**
 * FAMA-91 (D1341): the demo interpretation of MA-42, quoting only the context's own figures. The
 * sentences are those working-capital-financing-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoWorkingCapitalFinancing(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
