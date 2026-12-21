// FAMA-68 (D1265): the dividend-policy page's Chinese text and its text function; the English
// text is dividend-policy-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type DividendPolicyKey, dividendPolicyEn } from "./dividend-policy-labels-en.ts";

export const dividendPolicyZh = {
  "dvp.title": "股利政策",
  "dvp.results": "计算结果",
  "dvp.description":
    "同一组本年净利润与下年投资计划，比较剩余股利政策与固定股利支付率政策下本年的股利与留存；每个数字都可以手算复核。",
  "dvp.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "dvp.privacy":
    "发送给 AI：发送本年净利润、下年投资所需资金、目标资本结构中权益资金比例与固定股利支付率，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "dvp.teachingTitle": "教学提示",
  "dvp.teachingSummary":
    "剩余股利政策先按目标资本结构确定投资所需的权益资金，以净利润优先满足；有剩余才作为股利发放，没有剩余就不发股利，不足部分外部权益筹资。固定股利支付率政策每年按净利润的固定比例发放股利，股利随净利润变动。",
  "dvp.inputs": "输入",
  "dvp.assume.plan":
    "企业本年实现净利润 NI，下年有一项投资计划需资金 I，目标资本结构中权益资金占 e；比较两种股利政策下本年的股利与留存。",
  "dvp.assume.scope":
    "本页假定净利润非负、无以前年度未分配利润可动用、不考虑法定公积金的提取限制。",
  "dvp.group.plan": "利润与投资计划",
  "dvp.group.fixed": "固定股利支付率政策",
  "dvp.netIncome": "本年净利润",
  "dvp.investmentRequirement": "下年投资所需资金",
  "dvp.targetEquityRatio": "目标资本结构中权益资金比例（%）",
  "dvp.payoutRatio": "固定股利支付率（%）",
  "dvp.sample": "载入教学样例 MA-28",
  "dvp.explain": "解读股利政策",
  "dvp.pending": "正在解读。",
  "dvp.fixFields": "先修正输入",
  "dvp.incomplete": "填完全部输入即显示结果。",
  "dvp.stale": "输入已更改，请重新解读",
  "dvp.issue.required": "请填写。",
  "dvp.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "dvp.issue.range": "须在 {min} 到 {max} 之间。",
  "dvp.comparison": "股利政策对比",
  "dvp.item": "项目",
  "dvp.amount": "金额",
  "dvp.signNote": "差额为正表示剩余股利政策的股利多。",
  "dvp.row.equityNeed": "投资所需权益资金",
  "dvp.row.residualDividend": "剩余股利政策：股利",
  "dvp.row.residualRetained": "剩余股利政策：留存收益",
  "dvp.row.externalEquity": "剩余股利政策：需外部权益筹资",
  "dvp.row.fixedDividend": "固定股利支付率政策：股利",
  "dvp.row.fixedRetained": "固定股利支付率政策：留存收益",
  "dvp.row.difference": "两种政策的股利差额",
  "dvp.oneYear": "本页只算本年，不涉及跨年的股利波动。",
} as const satisfies Record<DividendPolicyKey, string>;

export type DividendPolicyText = PageText<DividendPolicyKey>;
export type { DividendPolicyKey };

/** The page's text function: its own keys, else the shared label. */
export const dividendPolicyPageText = (language: Language): DividendPolicyText =>
  pageText({ zh: dividendPolicyZh, en: dividendPolicyEn }, language);
