// FAMA-08 (D846, D861): the budget vs actual page's text, downloaded with its lazy chunk. The entry
// adds only the navigation label `shell.budget`; the AI draft panel's words live in its own chunk.
import { type Language, label } from "../ui/labels.ts";

export const budgetEn = {
  "budget.title": "Budget vs actual",
  "budget.description":
    "Enter each revenue and expense account's budget for a month and compare it with the posted actual.",
  "budget.teachingTitle": "Teaching note",
  "budget.teaching":
    "Variance = actual − budget; variance rate = variance ÷ budget. Revenue above budget, or expense below it, is favourable; the opposite is unfavourable; no variance is even. Actuals are the month's adjusted net activity, without closing entries.",
  "budget.month": "Month",
  "budget.group": "Report group",
  "budget.allGroups": "All groups",
  "budget.group.sales": "Sales revenue",
  "budget.group.otherRevenue": "Other revenue",
  "budget.group.costOfSales": "Cost of sales",
  "budget.group.operatingExpense": "Operating expenses",
  "budget.group.otherExpense": "Other expenses",
  "budget.account": "Account",
  "budget.budget": "Budget",
  "budget.actual": "Actual",
  "budget.variance": "Variance",
  "budget.rate": "Variance rate (%)",
  "budget.verdict": "Assessment",
  "budget.verdict.favourable": "Favourable",
  "budget.verdict.unfavourable": "Unfavourable",
  "budget.verdict.even": "Even",
  "budget.none": "—",
  "budget.revenue": "Total revenue",
  "budget.expense": "Total expenses",
  "budget.profit": "Profit",
  "budget.inactive": "Not budgetable (inactive or contra); budget counts as 0.",
  "budget.empty": "No revenue or expense account to show.",
  "budget.savedBasis":
    "Variance, rate and assessment use the saved budget; save to update them. Revision {revision}.",
  "budget.save": "Save budget",
  "budget.saving": "Saving…",
  "budget.saved": "Saved. Revision {revision}.",
  "budget.aiCandidate": "AI candidate (not saved)",
  "budget.aiFilled":
    "AI filled {count} budget cells. Check them; nothing is stored until you save.",
  "budget.aiDraft": "AI draft budget",
  "budget.explain": "AI interpret the variance",
  "budget.explainAfterSave": "Save first: AI interprets only the saved budget.",
  "budget.leave": "The budget has unsaved changes. Leave and discard them?",
  "budget.conflict":
    "This month's budget was changed elsewhere. Your entries are still here; reload to see the latest budget, then enter again.",
  "budget.reload": "Reload",
  "budget.invalid": "The budget was not saved:",
  "budget.rule.not_budget_account":
    "{account}: not an active, non-contra revenue or expense account.",
  "budget.rule.duplicate": "{account}: listed twice.",
  "budget.rule.amount":
    "{account}: enter an amount ≥ 0 with no more decimals than the company currency.",
  "budget.rule.too_many_rows": "At most 500 accounts can be budgeted in one month.",
} as const;

export const budgetZh = {
  "budget.title": "预算与实际",
  "budget.description": "按月录入每个收入、费用科目的预算，与已过账的实际数对比。",
  "budget.teachingTitle": "教学说明",
  "budget.teaching":
    "差异 = 实际 − 预算；差异率 = 差异 ÷ 预算。收入高于预算、费用低于预算为有利，反之为不利，差异为 0 为持平。实际取该月调整后净发生额，不含结账凭证。",
  "budget.month": "月份",
  "budget.group": "报表分组",
  "budget.allGroups": "全部分组",
  "budget.group.sales": "营业收入",
  "budget.group.otherRevenue": "其他收入",
  "budget.group.costOfSales": "营业成本",
  "budget.group.operatingExpense": "经营费用",
  "budget.group.otherExpense": "其他费用",
  "budget.account": "科目",
  "budget.budget": "预算",
  "budget.actual": "实际",
  "budget.variance": "差异",
  "budget.rate": "差异率（%）",
  "budget.verdict": "判定",
  "budget.verdict.favourable": "有利",
  "budget.verdict.unfavourable": "不利",
  "budget.verdict.even": "持平",
  "budget.none": "—",
  "budget.revenue": "收入合计",
  "budget.expense": "费用合计",
  "budget.profit": "利润",
  "budget.inactive": "不可预算（已停用或备抵科目），预算按 0 计。",
  "budget.empty": "没有可列出的收入、费用科目。",
  "budget.savedBasis": "差异、差异率与判定按已保存的预算计算，保存后更新。修订号 {revision}。",
  "budget.save": "保存预算",
  "budget.saving": "正在保存…",
  "budget.saved": "已保存，修订号 {revision}。",
  "budget.aiCandidate": "AI 候选（未保存）",
  "budget.aiFilled": "AI 已填入 {count} 个预算格。请核对；保存之前不会入库。",
  "budget.aiDraft": "AI 起草预算",
  "budget.explain": "AI 解读差异",
  "budget.explainAfterSave": "请先保存：AI 只解读已保存的预算。",
  "budget.leave": "预算有未保存的修改。确定离开并放弃这些修改吗？",
  "budget.conflict":
    "该月预算已在别处被修改。你的输入仍保留在表中；重新载入可看到最新预算，然后再录入。",
  "budget.reload": "重新载入",
  "budget.invalid": "预算未保存：",
  "budget.rule.not_budget_account": "{account}：不是启用的、非备抵的收入或费用科目。",
  "budget.rule.duplicate": "{account}：重复。",
  "budget.rule.amount": "{account}：请输入不小于 0、小数位不超过本位币的金额。",
  "budget.rule.too_many_rows": "一个月至多为 500 个科目编制预算。",
} as const satisfies Record<keyof typeof budgetEn, string>;

export type BudgetKey = keyof typeof budgetEn;
/** Shared labels this page shows as they are. */
type SharedKey = "master.loading" | "master.retry" | "master.error";
type Params = Readonly<Record<string, string | number>>;
export type BudgetText = (key: BudgetKey | SharedKey, params?: Params) => string;

const resources = { zh: budgetZh, en: budgetEn } as const;
const fill = (text: string, params: Params) =>
  text.replace(/\{([^{}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`));
const isBudgetKey = (key: string): key is BudgetKey => key in budgetEn;

/** The page's text function: its own keys, else the shared label. */
export function budgetText(language: Language): BudgetText {
  return (key, params = {}) =>
    isBudgetKey(key) ? fill(resources[language][key], params) : label(language, key);
}
