import {
  type PortfolioRiskClaimFigures,
  type PortfolioRiskContext,
  portfolioRiskClaimFigures,
  portfolioRiskClaimText,
  portfolioRiskTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<PortfolioRiskContext, "input" | "result">;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** Step 1 of the answer (D1322 演示回答): the six inputs, as the claim sentences quote them. */
const facts: Record<DemoLanguage, (f: PortfolioRiskClaimFigures) => string> = {
  zh: (f) =>
    `证券 A 预期报酬率 ${f.returnA}%、标准差 ${f.stdDevA}%，证券 B 预期报酬率 ${f.returnB}%、标准差 ${f.stdDevB}%，投资于 A 的比例 ${f.weightA}%，相关系数 ${f.correlation}。`,
  en: (f) =>
    `A: expected return ${f.returnA}%, standard deviation ${f.stdDevA}%; B: expected return ${f.returnB}%, standard deviation ${f.stdDevB}%; share in A ${f.weightA}%, correlation ${f.correlation}.`,
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${portfolioRiskTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${portfolioRiskTeaching("en").join(" ")} Nothing is posted.`,
};

/**
 * The answer in order: the facts, the method sentence, then the diversification claim. Every
 * figure is at most 100.00 and the correlation keeps its ASCII minus, as typed (D1322).
 */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const figures = portfolioRiskClaimFigures(result, input);
  const claims = portfolioRiskClaimText(language, result.claims, figures);
  return [facts[language](figures), ...claims].join(separator[language]);
}

/**
 * FAMA-83 (D1322): the demo interpretation of MA-38, quoting only the context's own figures.
 * The method and claim sentences are those portfolio-risk-claim-text.ts gives for
 * `result.claims`, the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoPortfolioRisk(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
