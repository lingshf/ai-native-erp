import {
  type SafetyStockContext,
  safetyStockClaimFigures,
  safetyStockClaimText,
  safetyStockFactsText,
  safetyStockMethodText,
  safetyStockTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<SafetyStockContext, "input" | "result">;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${safetyStockTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${safetyStockTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the method sentence, the safety stock and stockout claims. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = safetyStockClaimFigures(result, input);
  return [
    safetyStockFactsText(language, figures),
    safetyStockMethodText(language, figures),
    ...safetyStockClaimText(language, result.claims, figures),
  ].join(separator[language]);
}

/**
 * FAMA-93 (D1348): the demo interpretation of MA-43, quoting only the context's own figures. The
 * sentences are those safety-stock-claim-text.ts gives for `result.claims`, the same words the
 * page and the Copilot instruction use (S63 rule 31).
 */
export function demoSafetyStock(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
