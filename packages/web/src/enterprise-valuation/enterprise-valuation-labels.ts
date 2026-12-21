// FAMA-73 (D1299): the enterprise-valuation page's Chinese text and its text function; the
// English text is enterprise-valuation-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type EnterpriseValuationKey,
  enterpriseValuationEn,
} from "./enterprise-valuation-labels-en.ts";

export const enterpriseValuationZh = {
  "ev.title": "企业价值评估",
  "ev.results": "计算结果",
  "ev.description":
    "用实体现金流量折现模型评估企业价值：把 3 年预测期现金流量与永续增长终值按加权平均资本成本折现，再减去净债务得到股权价值；每个数字都可以手算复核。",
  "ev.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "ev.privacy":
    "发送给 AI：发送第 1 至 3 年实体现金流量、加权平均资本成本、永续增长率与净债务，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "ev.teachingTitle": "教学提示",
  "ev.teachingSummary":
    "企业价值是未来实体现金流量的现值。预测 3 年，加上此后各年的终值，都按加权平均资本成本折现，再减去净债务就是股权价值。",
  "ev.inputs": "输入",
  "ev.assume.scope":
    "本页用实体现金流量折现模型估计企业价值：预测期 3 年，第 3 年以后实体现金流量按固定比率 g 永续增长，估值时点为第 1 年初。",
  "ev.assume.entity":
    "企业实体价值 E 为第 1 至 3 年实体现金流量与第 3 年末终值按加权平均资本成本 w 折成的现值之和。终值 TV = F3 × (1 + g) ÷ (w − g)，要求 w > g。",
  "ev.assume.equity":
    "股权价值 Q = E − 净债务 ND。净债务为负表示金融资产多于金融负债，股权价值随之高于实体价值。",
  "ev.assume.excluded": "不计算股权现金流量模型、相对价值法；不处理预测期多于 3 年、负增长。",
  "ev.group.forecast": "现金流量预测",
  "ev.group.discount": "折现与债务",
  "ev.fcf1": "第 1 年实体现金流量",
  "ev.fcf2": "第 2 年实体现金流量",
  "ev.fcf3": "第 3 年实体现金流量",
  "ev.wacc": "加权平均资本成本（%）",
  "ev.growthRate": "永续增长率（%）",
  "ev.netDebt": "净债务",
  "ev.sample": "载入教学样例 MA-32",
  "ev.explain": "解读企业价值评估",
  "ev.pending": "正在解读。",
  "ev.outOfScope": "不在本页范围，先修改输入",
  "ev.fixField": "先修正“{field}”。",
  "ev.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "ev.stale": "输入已更改，请重新解读",
  "ev.issue.required": "请填写。",
  "ev.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "ev.issue.range": "须在 {min} 到 {max} 之间。",
  "ev.rule.growth_not_below_wacc": "永续增长率不低于加权平均资本成本，永续增长模型不适用",
  "ev.valuationTable": "估值明细",
  "ev.item": "项目",
  "ev.amount": "金额",
  "ev.signNote": "负数带负号。",
  "ev.row.presentValue1": "第 1 年现值",
  "ev.row.presentValue2": "第 2 年现值",
  "ev.row.presentValue3": "第 3 年现值",
  "ev.row.forecastPresentValue": "预测期现值合计",
  "ev.row.terminalValue": "终值",
  "ev.row.terminalPresentValue": "终值现值",
  "ev.row.entityValue": "企业实体价值",
  "ev.row.netDebt": "减：净债务",
  "ev.row.equityValue": "股权价值",
  "ev.exact": "终值现值按精确终值计算；用表中已舍入的终值重算可能有出入。",
} as const satisfies Record<EnterpriseValuationKey, string>;

export type EnterpriseValuationText = PageText<EnterpriseValuationKey>;
export type { EnterpriseValuationKey };

/** The page's text function: its own keys, else the shared label. */
export const enterpriseValuationPageText = (language: Language): EnterpriseValuationText =>
  pageText({ zh: enterpriseValuationZh, en: enterpriseValuationEn }, language);
