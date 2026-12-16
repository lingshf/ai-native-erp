import {
  type FinancialLeverageContext,
  type FinancialLeverageContextResult,
  financialLeverageClaimFigures,
  financialLeverageClaimText,
  financialLeveragePrinciple,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<FinancialLeverageContext, "input" | "result">;
type Plan = FinancialLeverageContextResult["equityPlan"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

interface Words {
  readonly facts: (r: FinancialLeverageContextResult, equity: string, debt: string) => string;
  readonly plan: (p: Plan) => string;
  /** EPS* before the choice sentence; the indifferent sentence already says it. */
  readonly indifferenceEps: (eps: string) => string;
  readonly separator: string;
}

/** Step 1 of the answer (D1258 回答顺序) and EPS* of step 3; each figure appears once. */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (r, equity, debt) =>
      `息税前利润 ${demoAmount(r.ebit)}，经营杠杆系数 ${demoAmount(r.operatingLeverage)}；方案甲（增发股票）${equity}；方案乙（增加债务）${debt}。`,
    plan: (p) =>
      `年利息 ${demoAmount(p.interest)}，普通股 ${demoAmount(p.shares)} 股，每股收益 ${demoAmount(p.eps)}`,
    indifferenceEps: (eps) => `无差别点处两方案的每股收益都是 ${eps}。`,
    separator: "",
  },
  en: {
    facts: (r, equity, debt) =>
      `EBIT ${demoAmount(r.ebit)}, DOL ${demoAmount(r.operatingLeverage)}. Plan A (new shares): ${equity}. Plan B (debt): ${debt}.`,
    plan: (p) =>
      `interest ${demoAmount(p.interest)}, ${demoAmount(p.shares)} shares, EPS ${demoAmount(p.eps)}`,
    indifferenceEps: (eps) => `At the indifference point both plans' EPS is ${eps}.`,
    separator: " ",
  },
};

// Step 4: the fixed principle's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${financialLeveragePrinciple("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${financialLeveragePrinciple("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the leverage claim, EPS* and the choice claim. */
function sentences(language: DemoLanguage, { result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const say = words[language];
  const figures = financialLeverageClaimFigures(result, demoAmount);
  const claims = financialLeverageClaimText(language, result.claims, figures);
  const indifferent = result.claims.choice === "indifferent";
  return [
    say.facts(result, say.plan(result.equityPlan), say.plan(result.debtPlan)),
    claims.leverage,
    indifferent ? "" : say.indifferenceEps(figures.indifferenceEps),
    claims.choice,
  ]
    .filter(Boolean)
    .join(say.separator);
}

/**
 * FAMA-65 (D1258): the demo interpretation of MA-27, quoting only the context's own figures. The
 * claims are the sentences financial-leverage-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoFinancialLeverage(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
