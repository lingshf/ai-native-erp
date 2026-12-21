// FAMA-54 (D1183): the investment-property page's Chinese text and its text function; the English
// text is investment-property-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type InvestmentPropertyKey,
  investmentPropertyEn,
} from "./investment-property-labels-en.ts";

export const investmentPropertyZh = {
  "ip.title": "投资性房地产",
  "ip.results": "计算结果",
  "ip.description":
    "一项投资性房地产按成本模式（直线法折旧）与公允价值模式（不提折旧，公允价值变动计入损益）逐年对照，每个数字都可以手算复核。",
  "ip.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "ip.privacy":
    "发送给 AI：发送你填的成本、残值、年限与各年末公允价值和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "ip.teachingTitle": "教学提示",
  "ip.teachingSummary":
    "两种模式只差确认时点：到任一年末，公允价值模式累计计入损益的金额比成本模式多出的，恰为公允价值 − 成本模式账面价值。公允价值下降的年度直接减少当年损益，但累计仍可能高于成本模式。",
  "ip.inputs": "输入",
  "ip.assume.asset":
    "一项投资性房地产，取得当年年初开始计量，按年；取得成本同时是公允价值模式的起点。租金收入两种模式相同，不列。",
  "ip.assume.models":
    "成本模式：按取得成本 − 残值在使用年限内直线折旧；公允价值模式：不提折旧，每年公允价值变动计入当年损益。",
  "ip.assume.rounding":
    "每年折旧用累计舍入：第 k 年 = round(k·X / n) − round((k − 1)·X / n)，四舍五入。",
  "ip.cost": "取得成本 C",
  "ip.residual": "预计净残值 R",
  "ip.life": "使用年限 n（年）",
  "ip.years": "比较年数 m",
  "ip.fairValue": "第 {n} 年末公允价值",
  "ip.sample": "载入教学样例 FA-27",
  "ip.explain": "解读投资性房地产",
  "ip.pending": "正在解读。",
  "ip.fixFields": "先修正输入",
  "ip.incomplete": "填完全部输入即显示结果。",
  "ip.stale": "输入已更改，请重新解读",
  "ip.issue.required": "请填写公允价值。",
  "ip.issue.whole": "请输入整数。",
  "ip.issue.amount": "请输入数字，最多 2 位小数。",
  "ip.issue.range": "须在 {min} 到 {max} 之间。",
  "ip.issue.residual": "须不小于 0.00 且小于取得成本。",
  "ip.issue.exceedsLife": "不能超过使用年限。",
  "ip.schedule": "逐年对照",
  "ip.year": "年度",
  "ip.yearN": "第 {n} 年",
  "ip.total": "合计",
  "ip.costDepreciation": "成本模式折旧",
  "ip.costCarrying": "成本模式账面价值",
  "ip.fairValueCol": "公允价值",
  "ip.fairValueChange": "公允价值变动",
  "ip.difference": "损益差额",
  "ip.cumulative": "累计差额",
} as const satisfies Record<InvestmentPropertyKey, string>;

export type InvestmentPropertyText = PageText<InvestmentPropertyKey>;
export type { InvestmentPropertyKey };

/** The page's text function: its own keys, else the shared label. */
export const investmentPropertyText = (language: Language): InvestmentPropertyText =>
  pageText({ zh: investmentPropertyZh, en: investmentPropertyEn }, language);
