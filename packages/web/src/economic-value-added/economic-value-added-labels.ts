// FAMA-57 (D1213): the economic value added page's Chinese text and its text function; the
// English text is economic-value-added-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type EconomicValueAddedKey,
  economicValueAddedEn,
} from "./economic-value-added-labels-en.ts";

export const economicValueAddedZh = {
  "eva.title": "经济增加值",
  "eva.results": "计算结果",
  "eva.description":
    "净利润加回税后的利息与研究开发费用调整项得到税后净营业利润，再减去调整后资本的资本成本，得到经济增加值，每个数字都可以手算复核。",
  "eva.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "eva.privacy":
    "发送给 AI：发送你填的净利润、利息支出、研究开发费用调整项、所得税税率、平均所有者权益、平均带息负债、平均在建工程、资本成本率和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "eva.teachingTitle": "教学提示",
  "eva.teachingSummary":
    "税后调整额与资本成本各舍入一次到 0.01，四舍五入远离零；税后净营业利润、调整后资本与经济增加值精确加减。投入资本回报率用已舍入的税后净营业利润计算，舍入到 0.01 个百分点，只作对照。",
  "eva.inputs": "输入",
  "eva.assume.direct":
    "研究开发费用调整项直接输入当期费用化的研发支出，利息支出直接输入财务费用中的利息支出；本页不区分资本化与费用化。",
  "eva.assume.average": "所有者权益、带息负债与在建工程都直接输入平均值，本页不由期初期末计算。",
  "eva.assume.sign": "价值是否创造只看经济增加值的符号，不比较显示的投入资本回报率与资本成本率。",
  "eva.assume.scope": "简化口径：不做非经常性收益、无息流动负债、商誉、递延税项等其他会计调整。",
  "eva.profit": "利润调整",
  "eva.capital": "资本占用",
  "eva.rate": "资本成本率",
  "eva.netProfit": "净利润 NI",
  "eva.interest": "利息支出 I",
  "eva.rdAdjust": "研究开发费用调整项 R",
  "eva.taxRate": "所得税税率 T（%）",
  "eva.equity": "平均所有者权益 E",
  "eva.debt": "平均带息负债 D",
  "eva.construction": "平均在建工程 C",
  "eva.costRate": "资本成本率 W（%）",
  "eva.sample": "载入教学样例 MA-24",
  "eva.explain": "解读经济增加值",
  "eva.pending": "正在解读。",
  "eva.fixFields": "先修正输入",
  "eva.incomplete": "填完全部输入即显示结果。",
  "eva.stale": "输入已更改，请重新解读",
  "eva.issue.required": "请填写。",
  "eva.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "eva.issue.range": "须在 {min} 到 {max} 之间。",
  "eva.issue.capitalNotPositive": "调整后资本必须大于零。",
  "eva.item": "项目",
  "eva.amount": "金额",
  "eva.adjustmentRow": "调整额（税后）",
  "eva.nopatRow": "税后净营业利润",
  "eva.capitalRow": "调整后资本",
  "eva.chargeRow": "资本成本",
  "eva.evaRow": "经济增加值",
  "eva.roicRow": "投入资本回报率",
  "eva.roicHidden": "投入资本回报率超出显示范围，不显示",
} as const satisfies Record<EconomicValueAddedKey, string>;

export type EconomicValueAddedText = PageText<EconomicValueAddedKey>;
export type { EconomicValueAddedKey };

/** The page's text function: its own keys, else the shared label. */
export const economicValueAddedText = (language: Language): EconomicValueAddedText =>
  pageText({ zh: economicValueAddedZh, en: economicValueAddedEn }, language);
