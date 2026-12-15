import {
  type OptimalCashBalanceContext,
  optimalCashBalanceClaimFigures,
  optimalCashBalanceClaimText,
  optimalCashBalancePrinciple,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<OptimalCashBalanceContext, "input" | "result">;
type Column = Context["result"]["optimal"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** The typed amount or rate (field rules passed: at most two places) with two places, grouped. */
function typed(text: string): string {
  const [whole = "0", part = ""] = text.trim().split(".");
  return demoAmount(`${BigInt(whole)}.${part.padEnd(2, "0")}`);
}

interface Words {
  readonly inputs: (t: string, f: string, k: string) => string;
  readonly optimal: (column: Column) => string;
  readonly current: (column: Column) => string;
  readonly separator: string;
}

/** The figures before the claim, in the task book's answer order (D1233 回答顺序). */
const words: Record<DemoLanguage, Words> = {
  zh: {
    inputs: (t, f, k) => `全年现金需求 ${t}，每次转换成本 ${f}，机会成本率 ${k}%。`,
    optimal: (c) =>
      `C* = √(2TF/K) ≈ ${demoAmount(c.balance)}：机会成本 ${demoAmount(c.opportunityCost)}，交易成本 ${demoAmount(c.transactionCost)}，总成本 ${demoAmount(c.totalCost)}，转换次数 ${demoAmount(c.conversions)}。`,
    current: (c) =>
      `现行持有量 ${demoAmount(c.balance)}：总成本 ${demoAmount(c.totalCost)}，转换次数 ${demoAmount(c.conversions)}。`,
    separator: "",
  },
  en: {
    inputs: (t, f, k) => `T ${t}, F ${f}, K ${k}%.`,
    optimal: (c) =>
      `C* = √(2TF/K) ≈ ${demoAmount(c.balance)}: opportunity ${demoAmount(c.opportunityCost)}, transaction ${demoAmount(c.transactionCost)}, total ${demoAmount(c.totalCost)}, ${demoAmount(c.conversions)} conversions.`,
    current: (c) =>
      `C0 ${demoAmount(c.balance)}: total ${demoAmount(c.totalCost)}, ${demoAmount(c.conversions)} conversions.`,
    separator: " ",
  },
};

// The task book's last step of the answer: the teaching principle, then that nothing is posted.
const principles = {
  zh: `会计原理：${optimalCashBalancePrinciple("zh")}本页只计算，不记账。`,
  en: `Accounting principles: ${optimalCashBalancePrinciple("en")} Nothing is posted.`,
};

/** The answer in order: T, F and K, C* and its column, C0 and its column, then the claim. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const say = words[language];
  const figures = optimalCashBalanceClaimFigures(result, demoAmount);
  return [
    say.inputs(
      typed(input.cashRequirement),
      typed(input.conversionCost),
      typed(input.opportunityRate),
    ),
    say.optimal(result.optimal),
    say.current(result.current),
    optimalCashBalanceClaimText(language, result.claims, figures),
  ].join(say.separator);
}

/**
 * FAMA-61 (D1233): the demo interpretation of MA-26, quoting only the context's own figures. The
 * claim is the sentence optimal-cash-balance-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoOptimalCashBalance(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
