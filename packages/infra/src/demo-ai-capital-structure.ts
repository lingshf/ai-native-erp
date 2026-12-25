import {
  type CapitalStructureContext,
  capitalStructureClaimFigures,
  capitalStructureClaimText,
  capitalStructureCloseText,
  capitalStructureFactsText,
  capitalStructureMethodText,
  capitalStructureTeaching,
  capitalStructureTiedPlans,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<CapitalStructureContext, "input" | "result">;

// The same opening as MA-45's (demo-ai-unequal-life-projects.ts), word for word (D1365).
const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${capitalStructureTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${capitalStructureTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the method, the best and leverage claims, the close. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = capitalStructureClaimFigures(result, input);
  const tiedPlans = capitalStructureTiedPlans(input);
  return [
    capitalStructureFactsText(language, figures),
    capitalStructureMethodText(language, figures),
    ...capitalStructureClaimText(language, result.claims, figures, tiedPlans),
    capitalStructureCloseText(language, figures),
  ].join(separator[language]);
}

/**
 * FAMA-99 (D1365): the demo interpretation of MA-46, quoting only the context's own figures. The
 * sentences are those capital-structure-claim-text.ts gives for `result.claims` (a tie names the
 * plans recomputed from the input), the same words the page and the Copilot instruction use
 * (S63 rule 31).
 */
export function demoCapitalStructure(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
