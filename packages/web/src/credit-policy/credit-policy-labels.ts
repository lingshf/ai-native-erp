// FAMA-60 (D1232): the credit policy page's Chinese text and its text function; the English text
// is credit-policy-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type CreditPolicyKey, creditPolicyEn } from "./credit-policy-labels-en.ts";

export const creditPolicyZh = {
  "cp.title": "信用政策决策",
  "cp.results": "计算结果",
  "cp.description":
    "每个方案的边际贡献减去应收账款应计利息、坏账损失、现金折扣成本与收账费用得到税前损益，比较两个方案的税前损益决定信用政策，每个数字都可以手算复核。",
  "cp.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "cp.privacy":
    "发送给 AI：发送你填的变动成本率、资本成本率和两个方案的年赊销额、平均收现期、坏账损失率、现金折扣率、享受折扣的销售额比例、收账费用，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "cp.teachingTitle": "教学提示",
  "cp.teachingSummary":
    "边际贡献、应计利息、坏账损失与现金折扣成本各舍入一次到 0.01，四舍五入远离零；收账费用、税前损益与各项差额精确加减。",
  "cp.inputs": "输入",
  "cp.shared": "共用",
  "cp.current": "现行",
  "cp.proposed": "拟改",
  "cp.delta": "差额",
  "cp.variableCostRate": "变动成本率 v（%）",
  "cp.capitalCostRate": "资本成本率 k（%）",
  "cp.sales": "年赊销额 S",
  "cp.collectionDays": "平均收现期 D（天）",
  "cp.badDebtRate": "坏账损失率 b（%）",
  "cp.discountRate": "现金折扣率 d（%）",
  "cp.discountShare": "享受折扣的销售额比例 p（%）",
  "cp.collectionCost": "收账费用 C",
  "cp.sample": "载入教学样例 MA-25",
  "cp.explain": "解读信用政策决策",
  "cp.pending": "正在解读。",
  "cp.fixFields": "先修正输入",
  "cp.incomplete": "填完全部输入即显示结果。",
  "cp.stale": "输入已更改，请重新解读",
  "cp.issue.required": "请填写。",
  "cp.issue.invalid": "请输入数字，最多 2 位小数（天数为整数）、20 个字符。",
  "cp.issue.range": "须在 {min} 到 {max} 之间。",
  "cp.issue.shareWithoutDiscount": "没有现金折扣时，享受折扣的比例应为 0",
  "cp.comparison": "方案比较",
  "cp.item": "项目",
  "cp.contributionRow": "边际贡献",
  "cp.interestRow": "应收账款应计利息",
  "cp.badDebtsRow": "坏账损失",
  "cp.discountCostRow": "现金折扣成本",
  "cp.collectionCostRow": "收账费用",
  "cp.resultRow": "税前损益",
  "cp.assume.year": "一年按 360 天；平均收现期以整天数直接输入。",
  "cp.assume.interest": "应收账款应计利息是机会成本，不是实际支付的利息。",
  "cp.assume.scope": "不含增值税、所得税；不考虑存货与应付账款的变化；本页只计算。",
} as const satisfies Record<CreditPolicyKey, string>;

export type CreditPolicyText = PageText<CreditPolicyKey>;
export type { CreditPolicyKey };

/** The page's text function: its own keys, else the shared label. */
export const creditPolicyText = (language: Language): CreditPolicyText =>
  pageText({ zh: creditPolicyZh, en: creditPolicyEn }, language);
