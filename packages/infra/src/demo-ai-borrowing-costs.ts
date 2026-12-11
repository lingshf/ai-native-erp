import {
  type BorrowingCostsContext,
  type BorrowingCostsContextResult,
  borrowingCostsClaimText,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<BorrowingCostsContext, "input" | "result">;
type Figures = (result: BorrowingCostsContextResult) => string;
interface Words {
  readonly period: (input: Context["input"]) => string;
  readonly specific: Figures;
  /** Without general rows only the weighted excess is quoted. */
  readonly excessOnly: Figures;
  readonly general: Figures;
  readonly totals: Figures;
  readonly separator: string;
}

const words: Record<DemoLanguage, Words> = {
  zh: {
    period: (input) => `资本化期间为 ${input.start} 月至 ${input.end} 月。`,
    specific: (r) =>
      `专门借款全年利息 ${r.specificInterest} 元，闲置资金收益 ${r.idleIncome} 元，资本化 ${r.specificCapitalised} 元，费用化 ${r.specificExpensed} 元。`,
    excessOnly: (r) => `超过专门借款的支出加权平均数 ${r.weightedExcess} 元。`,
    general: (r) =>
      `一般借款利息 ${r.generalInterest} 元，资本化率 ${r.capitalisationRate}%，超过专门借款的支出加权平均数 ${r.weightedExcess} 元，资本化 ${r.generalCapitalised} 元，费用化 ${r.generalExpensed} 元。`,
    totals: (r) => `资本化合计 ${r.totalCapitalised} 元，费用化合计 ${r.totalExpensed} 元。`,
    separator: "",
  },
  en: {
    period: (input) => `Capitalisation period: months ${input.start} to ${input.end}.`,
    specific: (r) =>
      `Specific: interest ${r.specificInterest}, idle income ${r.idleIncome}, capitalised ${r.specificCapitalised}, expensed ${r.specificExpensed}.`,
    excessOnly: (r) => `Weighted expenditure above the specific borrowing: ${r.weightedExcess}.`,
    general: (r) =>
      `General: interest ${r.generalInterest}, capitalisation rate ${r.capitalisationRate}%, weighted excess expenditure ${r.weightedExcess}, capitalised ${r.generalCapitalised}, expensed ${r.generalExpensed}.`,
    totals: (r) => `Total capitalised ${r.totalCapitalised}, expensed ${r.totalExpensed}.`,
    separator: " ",
  },
};

const principles = {
  zh: "会计原理：专门借款资本化金额 = 资本化期间的利息 − 闲置资金收益；一般借款资本化金额 = 超过专门借款的累计支出加权平均数 × 资本化率（一般借款加权平均利率），不超过当期一般借款实际利息。非正常中断且连续超过 3 个月的，中断期间暂停资本化。本页只计算，不记账。",
  en: "Accounting principles: specific capitalised = the period's interest − idle income; general capitalised = expenditure above the specific borrowing, weighted by months, × the general weighted average rate, at most their interest. Abnormal interruptions over three months suspend capitalisation. Nothing is posted.",
};

/** The figures and claims in the task book's order: period, specific, general, totals. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const said = words[language];
  const claims = borrowingCostsClaimText(language, result.claims, result);
  const specific = result.claims.specific === "present" ? said.specific(result) : "";
  const general = result.capitalisationRate === null ? said.excessOnly : said.general;
  return [
    said.period(input),
    ...claims.period,
    specific,
    ...claims.specific,
    general(result),
    ...claims.general,
    said.totals(result),
  ]
    .filter(Boolean)
    .join(said.separator);
}

/**
 * FAMA-50 (D1149 ③): the demo interpretation of FA-25, quoting only the context's own figures.
 * Every claim is the sentence borrowing-costs-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S62 rule 31).
 */
export function demoBorrowingCosts(context: Context): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${sentences("zh", context)}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${sentences("en", context)}`,
      principles: principles.en,
    },
  };
}
