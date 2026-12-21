// FAMA-71 (D1285): the bond-valuation page's Chinese text and its text function; the English text
// is bond-valuation-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type BondValuationKey, bondValuationEn } from "./bond-valuation-labels-en.ts";

export const bondValuationZh = {
  "bv.title": "债券价值评估",
  "bv.results": "计算结果",
  "bv.description":
    "评估每年付息、到期还本的固定利率债券：把各年利息和到期本金按折现率折成现值，再与面值和市场价格比较；每个数字都可以手算复核。",
  "bv.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "bv.privacy":
    "发送给 AI：发送面值、票面利率、折现率、期限与市场价格，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "bv.teachingTitle": "教学提示",
  "bv.teachingSummary":
    "债券价值是它未来现金流的现值。溢价、平价、折价比较价值与面值；值不值得购买比较价值与市场价格，两组判断互相独立。",
  "bv.inputs": "输入",
  "bv.assume.scope":
    "本页只评估每年付息一次、到期一次还本的固定利率债券，估值时点为发行日或刚付过息的付息日（剩余期限为整数年）。",
  "bv.assume.value":
    "债券价值 V = Σ(t = 1..n) M × c ÷ (1 + r)^t + M ÷ (1 + r)^n；折现率 r 是投资者要求的必要报酬率，票面利率 c 只决定每年利息 I = M × c。",
  "bv.assume.excluded": "不考虑交易费用与税收；不计算到期收益率。",
  "bv.group.terms": "债券条款与市场",
  "bv.faceValue": "面值",
  "bv.couponRate": "票面利率（%）",
  "bv.discountRate": "折现率（%）",
  "bv.years": "期限（年）",
  "bv.price": "市场价格",
  "bv.sample": "载入教学样例 MA-30",
  "bv.explain": "解读债券价值评估",
  "bv.pending": "正在解读。",
  "bv.fixField": "先修正“{field}”。",
  "bv.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "bv.stale": "输入已更改，请重新解读",
  "bv.issue.required": "请填写。",
  "bv.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "bv.issue.years": "请输入整数年。",
  "bv.issue.range": "须在 {min} 到 {max} 之间。",
  "bv.valuationTable": "估值明细",
  "bv.item": "项目",
  "bv.amount": "金额",
  "bv.signNote": "负数表示价值低于价格。",
  "bv.row.annualInterest": "每年利息",
  "bv.row.interestPresentValue": "利息现值",
  "bv.row.principalPresentValue": "本金现值",
  "bv.row.bondValue": "债券价值",
  "bv.row.price": "减：市场价格",
  "bv.row.valueLessPrice": "价值减价格",
  "bv.exact": "本页按精确折现计算，与查表结果可差几分。",
} as const satisfies Record<BondValuationKey, string>;

export type BondValuationText = PageText<BondValuationKey>;
export type { BondValuationKey };

/** The page's text function: its own keys, else the shared label. */
export const bondValuationPageText = (language: Language): BondValuationText =>
  pageText({ zh: bondValuationZh, en: bondValuationEn }, language);
