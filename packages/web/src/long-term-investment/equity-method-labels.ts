// FAMA-30 (D1042): the equity-method page's Chinese text and its text function; the English text is
// equity-method-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "../management/page-text.ts";
import { type EquityMethodKey, equityMethodEn } from "./equity-method-labels-en.ts";

export const equityMethodZh = {
  "equityMethod.title": "长期股权投资（权益法）",
  "equityMethod.description":
    "权益法下，投资的账面价值跟着被投资单位的净资产走：按持股比例确认对方的净损益和其他综合收益，收到现金股利时冲减账面价值，而不是确认收益。",
  "equityMethod.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "equityMethod.teachingTitle": "教学提示",
  "equityMethod.teaching":
    "成本低于应享有的可辨认净资产公允价值份额，差额是负商誉，计入营业外收入；高于份额，差额是含在成本里的商誉。之后投资随被投资单位变动：加其他综合收益份额，减现金股利份额，再加净损益份额。",
  "equityMethod.inputs": "输入",
  "equityMethod.assumptionsTitle": "假设：",
  "equityMethod.assumption.influence":
    "投资方对被投资单位有重大影响或共同控制，持股 20 %–50 %（本页不判断是否有重大影响）。",
  "equityMethod.assumption.fairValue":
    "取得时被投资单位可辨认资产、负债的公允价值等于账面价值（不做公允价值调整，不调整净利润）。",
  "equityMethod.assumption.scope":
    "没有内部交易（不抵销未实现损益）；不计提减值；不涉及增资、减资、处置与核算方法转换。",
  "equityMethod.assumption.order":
    "一个会计年度：先取得，再按“其他综合收益 → 现金股利 → 净损益”的顺序确认。",
  "equityMethod.assumption.loss":
    "被投资单位发生净亏损时，以长期股权投资的账面价值减记至零为限，没有其他实质上构成净投资的长期权益，超出部分只在备查簿登记。",
  "equityMethod.block.acquisition": "取得投资",
  "equityMethod.block.year": "被投资单位本年",
  "equityMethod.field.cost": "初始投资成本（支付的价款）",
  "equityMethod.field.investeeFairNetAssets": "取得时被投资单位可辨认净资产公允价值",
  "equityMethod.field.ownershipPercent": "持股比例（%）",
  "equityMethod.field.investeeNetIncome": "被投资单位本年净利润（亏损为负）",
  "equityMethod.field.investeeOci": "被投资单位本年其他综合收益变动（减少为负）",
  "equityMethod.field.investeeDividends": "被投资单位本年宣告分派的现金股利",
  "equityMethod.sample": "填入教学样例 FA-12",
  "equityMethod.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "equityMethod.issue.too_small": "不能小于 {min}。",
  "equityMethod.issue.too_large": "不能超过 {max}。",
  "equityMethod.incomplete": "填完全部输入即显示结果。",
  "equityMethod.outOfRange": "现金股利与其他综合收益份额已超过投资账面价值，不在本页范围。",
  "equityMethod.explain": "解读这笔投资",
  "equityMethod.explainBlocked": "AI 只解读完整的结果。",
  "equityMethod.explainOutOfRange": "账面价值会低于零，没有结果可解读。",
  "equityMethod.results": "结果",
  "equityMethod.initial": "初始计量",
  "equityMethod.share": "应享有可辨认净资产公允价值份额（公允价值 × 持股比例）",
  "equityMethod.compare": "成本 {cost} 与份额 {share} 比较",
  "equityMethod.effect.bargain": "负商誉 {amount}：计入营业外收入，成本调为份额",
  "equityMethod.effect.implicit": "商誉 {amount}：含在投资成本中，不调整",
  "equityMethod.effect.none": "成本恰好等于份额：没有商誉，也没有负商誉",
  "equityMethod.initialCarrying": "初始账面价值",
  "equityMethod.rollTable": "账面价值滚动",
  "equityMethod.column.step": "步骤",
  "equityMethod.column.share": "份额",
  "equityMethod.column.carrying": "账面价值",
  "equityMethod.roll.initial": "初始",
  "equityMethod.roll.oci": "其他综合收益份额",
  "equityMethod.roll.dividends": "减：现金股利份额",
  "equityMethod.roll.netIncome": "确认的净损益份额",
  "equityMethod.roll.ending": "期末",
  "equityMethod.memorandum": "备查登记 {amount}",
  "equityMethod.excessLoss": "净亏损份额 {share} 以账面价值减记至零为限，超出的 {amount} 不入账。",
  "equityMethod.componentsTable": "期末账面价值明细",
  "equityMethod.component.cost": "投资成本",
  "equityMethod.component.incomeAdjustment": "损益调整",
  "equityMethod.component.oci": "其他综合收益",
  "equityMethod.column.amount": "金额",
  "equityMethod.profitImpact": "本年损益影响（负商誉 + 投资收益）",
  "equityMethod.costMethod": "成本法对照",
  "equityMethod.costMethodCarrying": "账面价值（= 成本）",
  "equityMethod.costMethodIncome": "投资收益（= 现金股利份额）",
  "equityMethod.costMethodNote":
    "成本法用于对子公司（控制）的投资；FA-13 合并报表会在工作底稿上把成本法调整为权益法。",
  "equityMethod.journal": "分录预览",
  "equityMethod.journalTable": "权益法分录（不记账）",
  "equityMethod.column.account": "科目",
  "equityMethod.column.debit": "借方科目",
  "equityMethod.column.credit": "贷方科目",
  "equityMethod.step.acquisition": "取得",
  "equityMethod.step.bargainGain": "负商誉",
  "equityMethod.step.oci": "其他综合收益",
  "equityMethod.step.dividends": "现金股利",
  "equityMethod.step.netIncome": "净损益",
  "equityMethod.account.ltiCost": "长期股权投资—投资成本",
  "equityMethod.account.bank": "银行存款",
  "equityMethod.account.nonOperatingIncome": "营业外收入",
  "equityMethod.account.ltiOci": "长期股权投资—其他综合收益",
  "equityMethod.account.oci": "其他综合收益",
  "equityMethod.account.dividendsReceivable": "应收股利",
  "equityMethod.account.ltiIncomeAdjustment": "长期股权投资—损益调整",
  "equityMethod.account.investmentIncome": "投资收益",
  "equityMethod.previewOnly": "仅预览，不记账；金额为零的分录不列出。",
  "equityMethod.principlesTitle": "会计原理",
  "equityMethod.principlesInfluence":
    "重大影响（通常持股 20 %–50 %）是参与被投资单位的财务和经营决策但不能控制，所以投资随对方的净资产变动。",
  "equityMethod.principlesDividends":
    "被投资单位实现利润时，投资方已按份额确认投资收益；现金股利只是收回其中一部分，所以冲减账面价值。",
  "equityMethod.principlesExcessLoss":
    "账面价值减记至零后的超额亏损只在备查簿登记，以后实现的利润先弥补它，再恢复确认收益。",
} as const satisfies Record<EquityMethodKey, string>;

export type EquityMethodText = PageText<EquityMethodKey>;
export type { EquityMethodKey };

/** The page's text function: its own keys, else the shared label. */
export const equityMethodText = (language: Language): EquityMethodText =>
  pageText({ zh: equityMethodZh, en: equityMethodEn }, language);
