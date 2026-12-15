import {
  type CreditPolicyContext,
  creditPolicyClaimFigures,
  creditPolicyClaimText,
  creditPolicyItems,
  creditPolicyPrinciple,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<CreditPolicyContext, "input" | "result">;
type Plan = Context["input"]["current"];
type Item = (typeof creditPolicyItems)[number];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** The typed rate or amount (field rules passed: at most two places) with two places, grouped. */
function typed(text: string): string {
  const [whole = "0", part = ""] = text.trim().split(".");
  return demoAmount(`${BigInt(whole)}.${part.padEnd(2, "0")}`);
}

interface Words {
  readonly rates: (v: string, k: string) => string;
  readonly plan: (name: "current" | "proposed", plan: Plan, profit: string) => string;
  readonly largest: (said: readonly string[]) => string;
  readonly items: Readonly<Record<Item, string>>;
  readonly separator: string;
}

/** The figures before the claim, in the task book's answer order (D1232 回答顺序). */
const words: Record<DemoLanguage, Words> = {
  zh: {
    rates: (v, k) => `变动成本率 ${v}%，资本成本率 ${k}%。`,
    plan: (name, plan, profit) =>
      `${name === "current" ? "现行" : "拟改"}方案：年赊销额 ${typed(plan.sales)}，平均收现期 ${BigInt(plan.collectionDays.trim())} 天，税前损益 ${profit}。`,
    largest: (said) => `增减最大的两项：${said.join("，")}。`,
    items: {
      contribution: "边际贡献",
      interest: "应收账款应计利息",
      badDebts: "坏账损失",
      discountCost: "现金折扣成本",
      collectionCost: "收账费用",
      result: "税前损益",
    },
    separator: "",
  },
  en: {
    rates: (v, k) => `Variable cost rate ${v}%; capital cost rate ${k}%.`,
    plan: (name, plan, profit) =>
      `${name === "current" ? "Current" : "Proposed"}: sales ${typed(plan.sales)}, ${BigInt(plan.collectionDays.trim())} days, pre-tax profit ${profit}.`,
    largest: (said) => `Largest changes: ${said.join("; ")}.`,
    items: {
      contribution: "contribution",
      interest: "interest on receivables",
      badDebts: "bad debts",
      discountCost: "discount cost",
      collectionCost: "collection cost",
      result: "pre-tax profit",
    },
    separator: " ",
  },
};

// The task book's last step of the answer: the teaching principle, then that nothing is posted.
const principles = {
  zh: `会计原理：${creditPolicyPrinciple("zh")}本页只计算，不记账。`,
  en: `Accounting principles: ${creditPolicyPrinciple("en")} Nothing is posted.`,
};

const size = (amount: string) => BigInt(amount.replace(/[-.]/gu, ""));

/** The two rows whose difference is largest in size; ties keep the table's order. */
function largestTwo(delta: Context["result"]["delta"]): Item[] {
  const rows = creditPolicyItems.filter((item) => item !== "result");
  return [...rows]
    .sort((a, b) => {
      const [x, y] = [size(delta[a]), size(delta[b])];
      return x === y ? rows.indexOf(a) - rows.indexOf(b) : x < y ? 1 : -1;
    })
    .slice(0, 2);
}

/** The answer in order: v and k, each plan, the two largest changes, then the claim. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const say = words[language];
  const largest = largestTwo(result.delta).map(
    (item) => `${say.items[item]} ${demoAmount(result.delta[item])}`,
  );
  return [
    say.rates(typed(input.variableCostRate), typed(input.capitalCostRate)),
    say.plan("current", input.current, demoAmount(result.current.result)),
    say.plan("proposed", input.proposed, demoAmount(result.proposed.result)),
    say.largest(largest),
    creditPolicyClaimText(language, result.claims, creditPolicyClaimFigures(result, demoAmount)),
  ].join(say.separator);
}

/**
 * FAMA-60 (D1232): the demo interpretation of MA-25, quoting only the context's own figures. The
 * claim is the sentence credit-policy-claim-text.ts gives for `result.claims`, the same words the
 * page and the Copilot instruction use (S63 rule 31).
 */
export function demoCreditPolicy(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
