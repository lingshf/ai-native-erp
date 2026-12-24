import {
  type UnequalLifeProjectsContext,
  unequalLifeProjectsClaimFigures,
  unequalLifeProjectsClaimText,
  unequalLifeProjectsCloseText,
  unequalLifeProjectsFactsText,
  unequalLifeProjectsMethodText,
  unequalLifeProjectsTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<UnequalLifeProjectsContext, "input" | "result">;

// The same opening as MA-44's (demo-ai-gradual-supply.ts), word for word (D1362).
const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${unequalLifeProjectsTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${unequalLifeProjectsTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the method, the choice and naive claims, the close. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = unequalLifeProjectsClaimFigures(result, input);
  return [
    unequalLifeProjectsFactsText(language, figures),
    unequalLifeProjectsMethodText(language, figures),
    ...unequalLifeProjectsClaimText(language, result.claims, figures),
    unequalLifeProjectsCloseText(language, figures),
  ].join(separator[language]);
}

/**
 * FAMA-97 (D1362): the demo interpretation of MA-45, quoting only the context's own figures. The
 * sentences are those unequal-life-projects-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoUnequalLifeProjects(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
