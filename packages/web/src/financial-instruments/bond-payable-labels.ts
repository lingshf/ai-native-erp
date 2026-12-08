// FAMA-37 (D1077): the convertible bond page's Chinese text and its text function; the English text
// is bond-payable-labels-en.ts, beside it so each file stays within 250 lines.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type BondPayableKey, bondPayableEn } from "./bond-payable-labels-en.ts";

export const bondPayableZh = {
  "bondPayable.title": "可转换公司债券（发行方）",
  "bondPayable.description":
    "发行价款先拆成两部分：按不附转换权的类似债券的市场利率折现得到负债成分，余额是权益成分。负债成分按实际利率摊销，到转股时与权益成分一起结转为股本和资本公积。",
  "bondPayable.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "bondPayable.teachingTitle": "教学提示",
  "bondPayable.teaching":
    "权益成分为 0 时就是普通应付债券，与 FA-15 的债权投资互为镜像。转股时转换权已行使，权益成分不再单独存在，随负债成分一起结转为股本和资本公积。",
  "bondPayable.inputs": "输入",
  "bondPayable.assumptionsTitle": "假设：",
  "bondPayable.assumption.timing":
    "每期末付息；转股发生在第 c 期末、当期利息已付之后，全部一次转股。",
  "bondPayable.assumption.expense": "利息费用全部计入财务费用（不资本化）。",
  "bondPayable.assumption.costs": "不考虑发行费用。",
  "bondPayable.assumption.mirror": "普通应付债券 = 权益成分为 0 的情形，与 FA-15 互为镜像。",
  "bondPayable.block.bond": "债券",
  "bondPayable.block.split": "拆分依据",
  "bondPayable.block.conversion": "转股",
  "bondPayable.marketNote": "取不附转换权的类似债券的利率。",
  "bondPayable.field.faceValue": "面值",
  "bondPayable.field.couponRatePercent": "每期票面利率（%）",
  "bondPayable.field.periods": "期数",
  "bondPayable.field.marketRatePercent": "每期市场利率（%）",
  "bondPayable.field.proceeds": "发行价款",
  "bondPayable.field.conversionPeriod": "转股期 c（第 c 期末）",
  "bondPayable.field.shareCapital": "转股股本面值 S",
  "bondPayable.sample": "填入教学样例 FA-19",
  "bondPayable.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "bondPayable.issue.invalid_integer": "请输入整数。",
  "bondPayable.issue.too_small": "不能小于 {min}。",
  "bondPayable.issue.too_large": "不能超过 {max}。",
  "bondPayable.incomplete": "填完全部输入即显示结果。",
  "bondPayable.fixFields": "请先改正标出的字段。",
  "bondPayable.explain": "解读这只可转债",
  "bondPayable.explainBlocked": "AI 只解读完整的输入。",
  "bondPayable.results": "结果",
  "bondPayable.section.split": "拆分",
  "bondPayable.section.amortisation": "摊销",
  "bondPayable.section.conversion": "转股",
  "bondPayable.measure.liabilityComponent": "负债成分",
  "bondPayable.measure.equityComponent": "权益成分（其他权益工具）",
  "bondPayable.measure.interestAdjustment": "初始利息调整",
  "bondPayable.measure.couponCash": "每期票面利息",
  "bondPayable.measure.marketRatePercent": "每期市场利率",
  "bondPayable.measure.totalInterestExpense": "至转股的利息费用合计",
  "bondPayable.measure.carryingAtConversion": "转股时摊余成本",
  "bondPayable.measure.interestAdjustmentAtConversion": "转股时剩余利息调整",
  "bondPayable.measure.shareCapital": "股本",
  "bondPayable.measure.capitalReserve": "资本公积（股本溢价）",
  "bondPayable.side.debit": "借方 {amount}",
  "bondPayable.side.credit": "贷方 {amount}",
  "bondPayable.scheduleTable": "摊余成本表（第 1 期至第 c 期）",
  "bondPayable.column.period": "期",
  "bondPayable.column.opening": "期初摊余成本",
  "bondPayable.column.interestExpense": "利息费用",
  "bondPayable.column.coupon": "票面利息",
  "bondPayable.column.amortisation": "利息调整摊销",
  "bondPayable.column.closing": "期末摊余成本",
  "bondPayable.scheduleNote":
    "利息费用按期初摊余成本 × 市场利率，不是票面利率。表中摊余成本是剩余现金流的现值舍入到分，所以显示的利息费用 = 舍入后的期末 − 期初 + 票面利息，不用显示的期初摊余成本直接相乘。",
  "bondPayable.refusal.noEquity":
    "没有权益成分：这相当于不附转换权的普通债券，按 FA-15 的镜像处理。",
  "bondPayable.refusal.splitFails":
    "价款低于负债成分，拆分不成立：请检查市场利率（是否为不附转换权的类似债券的利率）、票面利率、期数与发行价款。",
  "bondPayable.refusal.shareCapitalExceeds":
    "股本面值高于转股时摊余成本 {carrying} 与权益成分 {equity} 之和，资本公积会为负：请减少股本面值。",
  "bondPayable.journal": "分录预览",
  "bondPayable.journalTable": "分录（不记账）",
  "bondPayable.column.step": "步骤",
  "bondPayable.column.account": "科目",
  "bondPayable.column.debit": "借方",
  "bondPayable.column.credit": "贷方",
  "bondPayable.step.issue": "发行",
  "bondPayable.step.firstInterest": "第 1 期计息",
  "bondPayable.step.firstCoupon": "第 1 期付息",
  "bondPayable.step.conversion": "第 {period} 期末转股",
  "bondPayable.account.bank": "银行存款",
  "bondPayable.account.bondFace": "应付债券—面值",
  "bondPayable.account.bondAdjustment": "应付债券—利息调整",
  "bondPayable.account.otherEquityInstruments": "其他权益工具",
  "bondPayable.account.financeCosts": "财务费用",
  "bondPayable.account.interestPayable": "应付利息",
  "bondPayable.account.shareCapital": "股本",
  "bondPayable.account.capitalReserve": "资本公积—股本溢价",
  "bondPayable.previewOnly": "仅预览，不记账；金额为零的行不列出。",
  "bondPayable.otherPeriods": "其余各期利息分录同理，见上表。",
  "bondPayable.noInterestEntry": "第 1 期利息费用与票面利息都为 0，没有利息分录。",
  "bondPayable.principlesTitle": "会计原理",
  "bondPayable.principlesSplit":
    "拆分：发行方先按不附转换权的类似债券的市场利率计量负债成分，发行价款扣除负债成分后的余额才是权益成分。",
  "bondPayable.principlesEffective":
    "实际利率法：利息费用按精确的期初摊余成本 × 市场利率，不是票面利息；舍入到分后，表中利息费用 = 期末 − 期初 + 票面利息，与票面利息的差额摊销利息调整。",
  "bondPayable.principlesConversion":
    "转股：转换权已行使，权益成分随负债成分一起结转；股本按面值，其余计入资本公积—股本溢价。",
  "bondPayable.principlesMirror":
    "不附转换权的普通应付债券就是权益成分为 0 的情形，与 FA-15 的债权投资互为镜像。",
} as const satisfies Record<BondPayableKey, string>;

export type BondPayableText = PageText<BondPayableKey>;
export type { BondPayableKey };

/** The page's text function: its own keys, else the shared label. */
export const bondPayableText = (language: Language): BondPayableText =>
  pageText({ zh: bondPayableZh, en: bondPayableEn }, language);
