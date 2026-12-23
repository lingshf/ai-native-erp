// FAMA-91 (D1341): the working capital financing page's Chinese text and its text function; the
// English text is working-capital-financing-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type WorkingCapitalFinancingKey,
  workingCapitalFinancingEn,
} from "./working-capital-financing-labels-en.ts";

export const workingCapitalFinancingZh = {
  "wcf.title": "营运资本筹资策略",
  "wcf.description":
    "本页由长期资产、稳定性流动资产、波动性流动资产（高峰）与三项长期资金来源，计算营业低谷与营业高峰两个时点的资产合计、临时性负债、闲置资金与易变现率，并判断营运资本筹资策略的类型。",
  "wcf.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "wcf.privacy":
    "发送给 AI：发送长期资产、稳定性与波动性流动资产、股东权益、长期债务与经营性流动负债，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "wcf.teachingTitle": "教学提示",
  "wcf.inputs": "输入",
  "wcf.assume.units": "金额最多 2 位小数，不带符号。",
  "wcf.assets": "资产",
  "wcf.sources": "资金来源",
  "wcf.longTermAssets": "长期资产",
  "wcf.stableCurrentAssets": "稳定性流动资产",
  "wcf.volatileCurrentAssets": "波动性流动资产（高峰）",
  "wcf.equity": "股东权益",
  "wcf.longTermDebt": "长期债务",
  "wcf.operatingCurrentLiabilities": "经营性流动负债",
  "wcf.sample": "载入教学样例 MA-42",
  "wcf.explain": "解读营运资本筹资策略",
  "wcf.pending": "正在解读。",
  "wcf.outOfScope": "不在本页范围，先修改输入",
  "wcf.fixField": "先修正“{field}”。",
  "wcf.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "wcf.stale": "输入已更改，请重新解读",
  "wcf.issue.required": "请填写。",
  "wcf.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "wcf.issue.range": "须在 {min} 到 {max} 之间。",
  "wcf.rule.long_term_assets_not_covered":
    "长期资金来源小于长期资产，易变现率为负，超出本页范围，先修改输入",
  "wcf.rule.ratio_over_hundred": "低谷易变现率高于 100，超出本页范围，先修改输入",
  "wcf.results": "计算结果",
  "wcf.sourcesTable": "长期资金来源",
  "wcf.pointsTable": "营业低谷与高峰",
  "wcf.item": "项目",
  "wcf.amount": "金额",
  "wcf.trough": "低谷",
  "wcf.peak": "高峰",
  "wcf.row.totalSources": "长期资金来源合计",
  "wcf.row.operatingCurrentAssets": "经营性流动资产",
  "wcf.row.totalAssets": "资产合计",
  "wcf.row.lessSources": "减：长期资金来源",
  "wcf.row.temporaryDebt": "临时性负债",
  "wcf.row.idleFunds": "闲置资金",
  "wcf.row.ratio": "易变现率",
  "wcf.rounding": "易变现率由精确值舍入；显示为 1.00 时仍按精确值判断类型。",
  "wcf.simplified": "教学简化：",
  "wcf.simplified.points":
    "只取一个营业低谷与一个营业高峰：低谷的经营性流动资产 = 稳定性流动资产，高峰 = 稳定性 + 波动性流动资产；不做按月的资产序列；",
  "wcf.simplified.spontaneous": "经营性流动负债（应付账款等自发性负债）按教材计入长期资金来源；",
  "wcf.simplified.temporaryDebt":
    "临时性负债指短期金融负债（短期借款等），= 资产合计超出长期资金来源的部分；长期资金来源超出资产合计的部分为闲置资金；",
  "wcf.simplified.trough":
    "筹资策略类型只按营业低谷的易变现率判定：等于 1 为配合型，大于 1 为保守型，小于 1 为激进型；",
  "wcf.simplified.noAdvice": "本页只判断类型，不推荐采用哪种策略，也不计算筹资成本；",
  "wcf.simplified.exact": "易变现率由精确值舍入一次；显示为 1.00 时仍按精确值判断类型。",
} as const satisfies Record<WorkingCapitalFinancingKey, string>;

export type WorkingCapitalFinancingText = PageText<WorkingCapitalFinancingKey>;
export type { WorkingCapitalFinancingKey };

/** The page's text function: its own keys, else the shared label. */
export const workingCapitalFinancingPageText = (language: Language): WorkingCapitalFinancingText =>
  pageText({ zh: workingCapitalFinancingZh, en: workingCapitalFinancingEn }, language);
