import type { BudgetDraftContext } from "@erp/core/application";
import { reportGroups } from "@erp/core/domain";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

/**
 * FAMA-08 (D861, MA-4): the only budget-draft sentence the demo adapter accepts. Revenue is the
 * previous month × 1.10 and expense × 1.00, rounded half-up at each amount's own decimal places.
 */
export const demoBudgetDraftMatch = /^\s*按上月实际，收入增长 10%，费用持平[。.！!]?\s*$/u;
const revenueGroups: readonly string[] = reportGroups.REVENUE;

function scaled(net: string, percent: bigint): string {
  const negative = net.startsWith("-");
  const [whole = "0", fraction = ""] = net.slice(negative ? 1 : 0).split(".");
  const minor = (BigInt(`${whole}${fraction}`) * percent + 50n) / 100n;
  const digits = minor.toString().padStart(fraction.length + 1, "0");
  const cut = digits.length - fraction.length;
  const tail = fraction.length ? `.${digits.slice(cut)}` : "";
  return `${negative && minor > 0n ? "-" : ""}${digits.slice(0, cut)}${tail}`;
}

/** The model reply for `budget-draft`; `unsupported` is the demo's usual list of examples. */
export function demoBudgetDraftAnswer(
  prompt: string,
  context: BudgetDraftContext,
  unsupported: string,
): string {
  if (!demoBudgetDraftMatch.test(prompt))
    return JSON.stringify({ kind: "unsupported", reason: unsupported });
  const rows = context.accounts.map((account) => ({
    account: account.code,
    amount: scaled(account.previousNet, revenueGroups.includes(account.reportGroup) ? 110n : 100n),
  }));
  return JSON.stringify({
    kind: "budget",
    rows,
    explanation: "演示候选：收入类按上月实际增长 10%，费用类与上月实际持平，金额四舍五入。",
  });
}

/** FAMA-08 (D861): the fixed demo interpretation of budget against actual. */
export const demoBudget: Record<DemoLanguage, { text: string; principles: string }> = {
  zh: {
    text: "演示解读：这是演示模式的固定文字，不是对这组数字的真实分析。差异 = 实际 − 预算：收入高于预算、费用低于预算是有利差异，反之是不利差异，相等为持平。先看金额最大的差异，再问原因——是销量、价格还是用量变了，然后决定是改进经营还是修正预算。",
    principles:
      "管理会计原理：预算控制——预算是事前的计划，把实际与预算逐项比较、分析差异原因并采取行动，就是“计划—执行—检查—改进”的循环；差异本身不说明好坏的原因，只指出该去追问的地方。",
  },
  en: {
    text: "Demo interpretation: this is fixed demo text, not a real analysis of these numbers. Variance = actual − budget: revenue above budget or expense below budget is favourable, the opposite is unfavourable, and equal is even. Start with the largest variances and ask why — volume, price or usage — then decide whether to change operations or revise the budget.",
    principles:
      "Management accounting principles: budgetary control — a budget is the plan made in advance; comparing actual with budget line by line, finding the causes of variances and acting on them closes the plan–do–check–act loop. A variance does not explain itself; it points to where to ask.",
  },
};
