import {
  type ManagerialStatementAnalysisClaimFigures,
  type ManagerialStatementAnalysisContext,
  managerialStatementAnalysisClaimFigures,
  managerialStatementAnalysisClaimText,
  managerialStatementAnalysisMethodText,
  managerialStatementAnalysisTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<ManagerialStatementAnalysisContext, "input" | "result">;
type Say = (f: ManagerialStatementAnalysisClaimFigures) => string;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** Step 1 of the answer (D1337 演示回答): the ten inputs, prior / this year, grouped. */
const facts: Record<DemoLanguage, Say> = {
  zh: (f) =>
    `上年 / 本年：营业收入 ${f.priorRevenue} / ${f.currentRevenue}，税后经营净利润 ${f.priorOperatingProfit} / ${f.currentOperatingProfit}，税后利息费用 ${f.priorInterest} / ${f.currentInterest}，净经营资产 ${f.priorNetOperatingAssets} / ${f.currentNetOperatingAssets}，净负债 ${f.priorNetDebt} / ${f.currentNetDebt}。`,
  en: (f) =>
    `Prior / this year: revenue ${f.priorRevenue} / ${f.currentRevenue}, NOPAT ${f.priorOperatingProfit} / ${f.currentOperatingProfit}, after-tax interest ${f.priorInterest} / ${f.currentInterest}, NOA ${f.priorNetOperatingAssets} / ${f.currentNetOperatingAssets}, net debt ${f.priorNetDebt} / ${f.currentNetDebt}.`,
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `管理会计原理：${managerialStatementAnalysisTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Management accounting principles: ${managerialStatementAnalysisTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the method sentence, the factor, spread and driver claims. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  // The default formatter groups with an ASCII "-" (D1334), as the page and instruction quote.
  const figures = managerialStatementAnalysisClaimFigures(result, input);
  return [
    facts[language](figures),
    managerialStatementAnalysisMethodText(language, figures),
    ...managerialStatementAnalysisClaimText(language, result.claims, figures),
  ].join(separator[language]);
}

/**
 * FAMA-89 (D1337): the demo interpretation of MA-41, quoting only the context's own figures. The
 * method and claim sentences are those managerial-statement-analysis-claim-text.ts gives for
 * `result.claims`, the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoManagerialStatementAnalysis(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
