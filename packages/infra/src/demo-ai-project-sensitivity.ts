import {
  type ProjectSensitivityClaimFigures,
  type ProjectSensitivityContext,
  projectSensitivityClaimFigures,
  projectSensitivityClaimText,
  projectSensitivityTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<ProjectSensitivityContext, "input" | "result">;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** Step 1 of the answer (D1332 演示回答): the eight inputs, as the claim sentences quote them. */
const facts: Record<DemoLanguage, (f: ProjectSensitivityClaimFigures) => string> = {
  zh: (f) =>
    `初始投资 ${f.investment}，寿命 ${f.life} 年（直线折旧、无残值）；年销量 ${f.volume}，单价 ${f.price}，单位变动成本 ${f.unitVariableCost}，年固定付现成本 ${f.fixedCost}；所得税税率 ${f.taxRate}%，折现率 ${f.discountRate}%。`,
  en: (f) =>
    `Investment ${f.investment}, ${f.life} years, straight-line, no salvage; volume ${f.volume} a year, price ${f.price}, unit variable cost ${f.unitVariableCost}, fixed cash cost ${f.fixedCost} a year; tax ${f.taxRate}%, discount rate ${f.discountRate}%.`,
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${projectSensitivityTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${projectSensitivityTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the method and price sentences, the two claims. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = projectSensitivityClaimFigures(result, input, demoAmount);
  const claims = projectSensitivityClaimText(language, result.claims, figures);
  return [facts[language](figures), ...claims].join(separator[language]);
}

/**
 * FAMA-87 (D1332): the demo interpretation of MA-40, quoting only the context's own figures.
 * The method, price and claim sentences are those project-sensitivity-claim-text.ts gives for
 * `result.claims`, the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoProjectSensitivity(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
