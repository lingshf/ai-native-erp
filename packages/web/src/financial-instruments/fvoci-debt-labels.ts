// FAMA-34 (D1059): the FVOCI debt page's Chinese text and its text function; the English text is
// fvoci-debt-labels-en.ts, beside it so each file stays within 250 lines.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type FvociDebtKey, fvociDebtEn } from "./fvoci-debt-labels-en.ts";

export const fvociDebtZh = {
  "fvociDebt.title": "其他债权投资（FVOCI）",
  "fvociDebt.description":
    "其他债权投资的利息收入与摊余成本和债权投资完全相同；每期末把账面价值调到公允价值，公允价值与摊余成本之差累计在其他综合收益里；出售时，这笔累计额转入投资收益。",
  "fvociDebt.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "fvociDebt.teachingTitle": "教学提示",
  "fvociDebt.teaching":
    "先按债权投资算出每期摊余成本，再看公允价值：累计其他综合收益 = 公允价值 − 摊余成本。出售时累计额整笔转入投资收益，所以总收益只取决于出售价款与摊余成本。",
  "fvociDebt.inputs": "输入",
  "fvociDebt.assumptionsTitle": "假设：",
  "fvociDebt.assumption.bond":
    "同债权投资：每期末按面值 × 票面利率收息，到期还本；票面利率是每期利率；购入日即计息起点。",
  "fvociDebt.assumption.fairValue":
    "各期末公允价值由你给出，本页不估值；处置发生在第 d 期期末、当期收息之后，处置日公允价值取出售价款。",
  "fvociDebt.assumption.scope": "不计提减值（FIN-4），不做分类判断，不记账。",
  "fvociDebt.bond": "债券",
  "fvociDebt.disposalBlock": "公允价值与处置",
  "fvociDebt.field.faceValue": "面值",
  "fvociDebt.field.couponRatePercent": "每期票面利率（%）",
  "fvociDebt.field.periods": "期数",
  "fvociDebt.field.price": "支付价款",
  "fvociDebt.field.transactionCosts": "交易费用",
  "fvociDebt.field.disposalPeriod": "处置期（第几期期末出售）",
  "fvociDebt.field.fairValue": "第 {period} 期期末公允价值",
  "fvociDebt.field.disposalPrice": "出售价款",
  "fvociDebt.noFairValues": "处置前没有期末公允价值。",
  "fvociDebt.sample": "填入教学样例 FA-16",
  "fvociDebt.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "fvociDebt.issue.invalid_integer": "请输入整数。",
  "fvociDebt.issue.too_small": "不能小于 {min}。",
  "fvociDebt.issue.too_large": "不能超过 {max}。",
  "fvociDebt.issue.count_mismatch": "期末公允价值的项数应为处置期 − 1。",
  "fvociDebt.incomplete": "填完全部输入即显示结果。",
  "fvociDebt.explain": "解读这项其他债权投资",
  "fvociDebt.explainBlocked": "AI 只解读完整的输入。",
  "fvociDebt.results": "结果",
  "fvociDebt.initial": "初始计量",
  "fvociDebt.measure.initialAmount": "初始入账金额（价款 + 交易费用）",
  "fvociDebt.measure.interestAdjustment": "利息调整（初始入账金额 − 面值）",
  "fvociDebt.measure.couponCash": "每期票面利息",
  "fvociDebt.measure.effectiveRatePercent": "实际利率（每期）",
  "fvociDebt.scheduleTable": "摊余成本与公允价值表（第 1 期至处置期）",
  "fvociDebt.column.period": "期次",
  "fvociDebt.column.opening": "期初摊余成本",
  "fvociDebt.column.interestIncome": "利息收入",
  "fvociDebt.column.amortisation": "利息调整摊销",
  "fvociDebt.column.closing": "期末摊余成本",
  "fvociDebt.column.fairValue": "公允价值",
  "fvociDebt.column.fairValueChange": "本期变动",
  "fvociDebt.column.accumulatedOci": "累计其他综合收益",
  "fvociDebt.scheduleNote":
    "累计其他综合收益 = 公允价值 − 摊余成本；本期变动 = 本期累计 − 上期累计。处置期一行的公允价值取出售价款。",
  "fvociDebt.totalInterestIncome": "第 1 期至处置期合计利息收入",
  "fvociDebt.disposal": "处置（第 {period} 期期末）",
  "fvociDebt.disposal.price": "出售价款（处置日公允价值）",
  "fvociDebt.disposal.amortisedCost": "处置日摊余成本",
  "fvociDebt.disposal.carryingAmount": "处置时账面价值（重估后 = 价款）",
  "fvociDebt.disposal.ociReclassified": "其他综合收益转入投资收益",
  "fvociDebt.disposal.totalGain": "处置总收益（价款 − 摊余成本）",
  "fvociDebt.disposalNote":
    "处置日先按价款重估再终止确认；总收益 = 价款 − 摊余成本，与中间各期公允价值无关。",
  "fvociDebt.refusal.rate_below_zero":
    "无法求出实际利率：初始入账金额 {initialAmount} 高于未折现现金流合计 {undiscounted}，实际利率为负，所以没有表与分录。",
  "fvociDebt.refusal.rate_above_limit":
    "无法求出实际利率：初始入账金额 {initialAmount} 远低于未折现现金流合计 {undiscounted}，实际利率超过每期 100%，所以没有表与分录。",
  "fvociDebt.journal": "分录预览",
  "fvociDebt.journalTable": "其他债权投资分录（不记账）",
  "fvociDebt.column.step": "步骤",
  "fvociDebt.column.account": "科目",
  "fvociDebt.column.debit": "借方",
  "fvociDebt.column.credit": "贷方",
  "fvociDebt.step.initialRecognition": "初始确认",
  "fvociDebt.step.firstInterest": "第 1 期计息",
  "fvociDebt.step.firstCoupon": "第 1 期收息",
  "fvociDebt.step.firstFairValueChange": "第 1 期末公允价值变动",
  "fvociDebt.step.disposalFairValueChange": "处置日重估",
  "fvociDebt.step.disposal": "终止确认",
  "fvociDebt.step.ociReclassification": "其他综合收益转出",
  "fvociDebt.account.fvociDebtCost": "其他债权投资—成本",
  "fvociDebt.account.fvociDebtAdjustment": "其他债权投资—利息调整",
  "fvociDebt.account.fvociDebtFairValueChange": "其他债权投资—公允价值变动",
  "fvociDebt.account.interestReceivable": "应收利息",
  "fvociDebt.account.investmentIncome": "投资收益",
  "fvociDebt.account.bank": "银行存款",
  "fvociDebt.account.otherComprehensiveIncome": "其他综合收益",
  "fvociDebt.previewOnly": "仅预览，不记账；金额为零的行与分录不列出。",
  "fvociDebt.otherPeriods": "其余各期分录同理，见上表。",
  "fvociDebt.principlesTitle": "会计原理",
  "fvociDebt.principlesClassification":
    "以公允价值计量且其变动计入其他综合收益的债务工具：利息收入按实际利率法确认，与摊余成本计量完全相同；只是资产负债表上按公允价值列示。",
  "fvociDebt.principlesAccumulated":
    "累计法：每期末先算累计其他综合收益 = 公允价值 − 摊余成本，本期变动 = 本期累计 − 上期累计，公允价值变动不进损益。",
  "fvociDebt.principlesReclassification":
    "处置：先按价款重估，再终止确认；累计其他综合收益整笔转入投资收益，所以总收益 = 价款 − 摊余成本。",
  "fvociDebt.principlesEquity":
    "对比 FIN-3：指定为 FVOCI 的权益工具出售时累计额转入留存收益，不转损益；本页的债务工具要转入投资收益。",
  "fvociDebt.principlesScope": "减值（FIN-4）、权益工具与记账不在本页。",
} as const satisfies Record<FvociDebtKey, string>;

export type FvociDebtText = PageText<FvociDebtKey>;
export type { FvociDebtKey };

/** The page's text function: its own keys, else the shared label. */
export const fvociDebtText = (language: Language): FvociDebtText =>
  pageText({ zh: fvociDebtZh, en: fvociDebtEn }, language);
