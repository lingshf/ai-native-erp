import {
  type CustomerLoyaltyPointsContext,
  customerLoyaltyPointsClaimFigures,
  customerLoyaltyPointsClaimText,
  customerLoyaltyPointsFactsText,
  customerLoyaltyPointsMethodText,
  customerLoyaltyPointsTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<CustomerLoyaltyPointsContext, "input" | "result">;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${customerLoyaltyPointsTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${customerLoyaltyPointsTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the method sentence, the allocation and redemption claims. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = customerLoyaltyPointsClaimFigures(result, input, demoAmount);
  return [
    customerLoyaltyPointsFactsText(language, figures),
    customerLoyaltyPointsMethodText(language, figures),
    ...customerLoyaltyPointsClaimText(language, result.claims, figures),
  ].join(separator[language]);
}

/**
 * FAMA-92 (D1347): the demo interpretation of FA-45, quoting only the context's own figures. The
 * sentences are those customer-loyalty-points-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoCustomerLoyaltyPoints(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
