import {
  type SignificantFinancingContext,
  significantFinancingClaimFigures,
  significantFinancingClaimSentences,
  significantFinancingFactsText,
  significantFinancingTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<SignificantFinancingContext, "input" | "result">;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${significantFinancingTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${significantFinancingTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the method (without the expedient), both claims, the close. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const figures = significantFinancingClaimFigures(result, input, demoAmount);
  return [
    significantFinancingFactsText(language, figures),
    ...significantFinancingClaimSentences(language, result.claims, figures),
  ].join(separator[language]);
}

/**
 * FAMA-98 (D1364): the demo interpretation of FA-48, quoting only the context's own figures. The
 * sentences are those significant-financing-claim-text.ts gives for the timing and
 * `result.claims`, the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoSignificantFinancing(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
