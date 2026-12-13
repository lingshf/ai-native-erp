import {
  type CostOfCapitalContext,
  costOfCapitalClaimFigures,
  costOfCapitalClaimText,
  costOfCapitalEquityWeight,
  costOfCapitalPrinciple,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<CostOfCapitalContext, "input" | "result">;
type Result = Context["result"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** The figures before the claims: the two estimates, the debt and weights, the two WACCs. */
const figures: Record<DemoLanguage, (result: Result, equityWeight: string) => string> = {
  zh: (r, equity) =>
    `股权资本成本：CAPM 估计 ${r.equityCapm}%，股利增长模型估计 ${r.equityDdm}%。` +
    `税后债务成本 ${r.afterTaxDebt}%，债务权重 ${r.debtWeight}%，股权权重 ${equity}%。` +
    `WACC：按 CAPM ${r.waccCapm}%，按股利增长模型 ${r.waccDdm}%。`,
  en: (r, equity) =>
    `Cost of equity: CAPM ${r.equityCapm}%, dividend growth ${r.equityDdm}%. ` +
    `After-tax debt ${r.afterTaxDebt}%; weights: debt ${r.debtWeight}%, equity ${equity}%. ` +
    `WACC: CAPM ${r.waccCapm}%, dividend growth ${r.waccDdm}%.`,
};
const separator = { zh: "", en: " " };

// The task book's last step of the answer: the fixed note, then that nothing is posted.
const principles = {
  zh: `会计原理：${costOfCapitalPrinciple("zh")}本页只计算，不记账。`,
  en: `Accounting principles: ${costOfCapitalPrinciple("en")} Nothing is posted.`,
};

/** The answer in the task book's order: figures, the debt claim, the estimates claim. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const claims = costOfCapitalClaimText(
    language,
    result.claims,
    costOfCapitalClaimFigures(result, input),
  );
  const shown = figures[language](result, costOfCapitalEquityWeight(result.debtWeight));
  return [shown, claims.debt, claims.equityGap].join(separator[language]);
}

/**
 * FAMA-56 (D1195): the demo interpretation of MA-23, quoting only the context's own figures.
 * Every claim is the sentence cost-of-capital-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoCostOfCapital(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
