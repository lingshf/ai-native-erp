import {
  type ContractCostsContext,
  contractCostsClaimFigures,
  contractCostsClaimText,
  contractCostsFactsText,
  contractCostsMethodText,
  contractCostsTeaching,
  contractCostsTotalText,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<ContractCostsContext, "input" | "result">;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${contractCostsTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${contractCostsTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the method, the expedient and impairment claims, the total. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = contractCostsClaimFigures(result, input, demoAmount);
  return [
    contractCostsFactsText(language, figures),
    contractCostsMethodText(language, figures),
    ...contractCostsClaimText(language, result.claims, figures),
    contractCostsTotalText(language, figures),
  ].join(separator[language]);
}

/**
 * FAMA-96 (D1361): the demo interpretation of FA-47, quoting only the context's own figures. The
 * sentences are those contract-costs-claim-text.ts gives for `result.claims`, the same words the
 * page and the Copilot instruction use (S63 rule 31).
 */
export function demoContractCosts(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
