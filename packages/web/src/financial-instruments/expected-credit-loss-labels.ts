// FAMA-36 (D1070): the expected credit loss page's Chinese text and its text function; the English
// text is expected-credit-loss-labels-en.ts, beside it so each file stays within 250 lines.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type ExpectedCreditLossKey,
  expectedCreditLossEn,
} from "./expected-credit-loss-labels-en.ts";

export const expectedCreditLossZh = {
  "expectedCreditLoss.title": "债权投资减值（三阶段）",
  "expectedCreditLoss.description":
    "账面余额照 FA-15 的摊余成本表走，减值不改变它。阶段决定两件事：损失准备按 12 个月还是整个存续期计量（由你给出），以及下一期按什么计息：阶段 1、2 按账面余额，阶段 3 按摊余成本。",
  "expectedCreditLoss.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "expectedCreditLoss.teachingTitle": "教学提示",
  "expectedCreditLoss.teaching":
    "每行从左往右读：上期末阶段定计息基础；按账面余额的利息中没确认为收入的部分计入准备，本期信用减值损失是准备变动扣除这部分后的余额。",
  "expectedCreditLoss.inputs": "输入",
  "expectedCreditLoss.assumptionsTitle": "假设：",
  "expectedCreditLoss.assumption.notImpaired":
    "初始确认时不是已发生信用减值的资产（购入或源生的已发生信用减值的金融资产不在范围内），所以第 1 期按账面余额计息。",
  "expectedCreditLoss.assumption.coupons":
    "各期票面利息照常收到；违约、核销、展期与终止确认不在范围内。",
  "expectedCreditLoss.assumption.given": "预期信用损失由你给出，本页不估计违约概率与违约损失率。",
  "expectedCreditLoss.assumption.maturity": "只算到到期前一期，不处理到期收回。",
  "expectedCreditLoss.bond": "债券（与 FA-15 相同）",
  "expectedCreditLoss.assessmentBlock": "各期末评估",
  "expectedCreditLoss.field.faceValue": "面值",
  "expectedCreditLoss.field.couponRatePercent": "每期票面利率（%）",
  "expectedCreditLoss.field.periods": "期数",
  "expectedCreditLoss.field.price": "支付价款",
  "expectedCreditLoss.field.transactionCosts": "交易费用",
  "expectedCreditLoss.field.stage": "第 {period} 期末阶段",
  "expectedCreditLoss.field.expectedLoss": "第 {period} 期末预期信用损失",
  "expectedCreditLoss.stage.1": "1：信用风险未显著增加，12 个月预期信用损失",
  "expectedCreditLoss.stage.2": "2：显著增加，整个存续期",
  "expectedCreditLoss.stage.3": "3：已发生信用减值，整个存续期，下一期起按摊余成本计息",
  "expectedCreditLoss.periodCount": "已有 {count} 期评估，最多 {max} 期。",
  "expectedCreditLoss.addPeriod": "添加一期",
  "expectedCreditLoss.removePeriod": "删除最后一期",
  "expectedCreditLoss.addBlocked": "评估已到第 n − 1 = {max} 期：最后一期到期，本页不评估。",
  "expectedCreditLoss.onePeriod": "期数至少为 2，才能在到期前评估。",
  "expectedCreditLoss.openingNote":
    "期初损失准备按 0 处理，第一次评估在第 1 期末录入；这是样例的简化，初始确认时就应确认 12 个月的预期信用损失。",
  "expectedCreditLoss.sample": "填入教学样例 FA-18",
  "expectedCreditLoss.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "expectedCreditLoss.issue.invalid_integer": "请输入整数。",
  "expectedCreditLoss.issue.too_small": "不能小于 {min}。",
  "expectedCreditLoss.issue.too_large": "不能超过 {max}。",
  "expectedCreditLoss.issue.above_carrying": "不能超过该期末账面余额 {max}。",
  "expectedCreditLoss.issue.count_mismatch": "评估项数应为 1 至 n − 1（n 为期数，最多 {max} 项）。",
  "expectedCreditLoss.incomplete": "填完全部输入即显示结果。",
  "expectedCreditLoss.fixFields": "请先改正标出的字段。",
  "expectedCreditLoss.explain": "解读这项减值",
  "expectedCreditLoss.explainBlocked": "AI 只解读完整的输入。",
  "expectedCreditLoss.results": "结果",
  "expectedCreditLoss.initial": "初始计量（同 FA-15）",
  "expectedCreditLoss.measure.initialAmount": "初始入账金额（价款 + 交易费用）",
  "expectedCreditLoss.measure.couponCash": "每期票面利息",
  "expectedCreditLoss.measure.effectiveRatePercent": "实际利率（每期）",
  "expectedCreditLoss.scheduleTable": "减值表（第 1 期至第 m 期）",
  "expectedCreditLoss.column.period": "期",
  "expectedCreditLoss.column.stage": "期末阶段",
  "expectedCreditLoss.column.interestBasis": "计息基础按上期末阶段",
  "expectedCreditLoss.column.interestBasisAmount": "基础金额",
  "expectedCreditLoss.column.grossInterest": "按账面余额的利息",
  "expectedCreditLoss.column.interestIncome": "利息收入",
  "expectedCreditLoss.column.allowanceUnwinding": "计入准备的差额",
  "expectedCreditLoss.column.expectedLoss": "期末准备",
  "expectedCreditLoss.column.impairment": "信用减值损失",
  "expectedCreditLoss.column.closingGross": "期末账面余额",
  "expectedCreditLoss.column.amortisedCost": "期末摊余成本",
  "expectedCreditLoss.basis.grossCarrying": "按账面余额",
  "expectedCreditLoss.basis.amortisedCost": "按摊余成本",
  "expectedCreditLoss.scheduleNote":
    "计入准备的差额 = 按账面余额的利息 − 利息收入；信用减值损失 = 期末准备 − 期初准备 − 计入准备的差额，负数为转回。",
  "expectedCreditLoss.totals": "合计",
  "expectedCreditLoss.total.totalGrossInterest": "按账面余额的利息",
  "expectedCreditLoss.total.totalInterestIncome": "利息收入",
  "expectedCreditLoss.total.totalImpairment": "信用减值损失",
  "expectedCreditLoss.total.profitOrLoss": "损益",
  "expectedCreditLoss.total.closingGross": "期末账面余额",
  "expectedCreditLoss.total.closingLossAllowance": "期末损失准备",
  "expectedCreditLoss.total.closingAmortisedCost": "期末摊余成本",
  "expectedCreditLoss.totalsNote":
    "损益 = 按账面余额的利息合计 − 期末损失准备。给定相同的损失准备变动，计息基础的切换只改变利息收入与信用减值损失之间的划分。",
  "expectedCreditLoss.refusal.rate_below_zero":
    "无法求出实际利率：初始入账金额高于未折现现金流合计，实际利率为负，所以没有表与分录。",
  "expectedCreditLoss.refusal.rate_above_limit":
    "无法求出实际利率：初始入账金额远低于未折现现金流合计，实际利率超过每期 100%，所以没有表与分录。",
  "expectedCreditLoss.journal": "分录预览",
  "expectedCreditLoss.journalTable": "减值分录（不记账）",
  "expectedCreditLoss.column.step": "步骤",
  "expectedCreditLoss.column.account": "科目",
  "expectedCreditLoss.column.debit": "借方",
  "expectedCreditLoss.column.credit": "贷方",
  "expectedCreditLoss.step.firstInterest": "第 1 期计息",
  "expectedCreditLoss.step.firstImpairment": "第 1 期减值",
  "expectedCreditLoss.step.lastInterest": "第 {period} 期计息",
  "expectedCreditLoss.step.lastImpairment": "第 {period} 期减值",
  "expectedCreditLoss.account.interestReceivable": "应收利息",
  "expectedCreditLoss.account.debtInvestmentAdjustment": "债权投资—利息调整",
  "expectedCreditLoss.account.investmentIncome": "投资收益",
  "expectedCreditLoss.account.lossAllowance": "债权投资减值准备",
  "expectedCreditLoss.account.creditImpairmentLoss": "信用减值损失",
  "expectedCreditLoss.previewOnly":
    "仅预览，不记账；金额为零的行与分录不列出。初始确认与收到利息的分录见 FA-15。",
  "expectedCreditLoss.otherPeriods": "其余各期分录同理，见上表。",
  "expectedCreditLoss.principlesTitle": "会计原理",
  "expectedCreditLoss.principlesBasis":
    "计息基础看上期末阶段：一期的利息在期内赚取，所以期末才判定为阶段 3 时，下一期起才按摊余成本计息；阶段由 3 回到 2 或 1 时，同样下一期才恢复按账面余额计息。",
  "expectedCreditLoss.principlesScope":
    "购入或源生的已发生信用减值的金融资产按经信用调整的实际利率计息，不在本页。",
} as const satisfies Record<ExpectedCreditLossKey, string>;

export type ExpectedCreditLossText = PageText<ExpectedCreditLossKey>;
export type { ExpectedCreditLossKey };

/** The page's text function: its own keys, else the shared label. */
export const expectedCreditLossText = (language: Language): ExpectedCreditLossText =>
  pageText({ zh: expectedCreditLossZh, en: expectedCreditLossEn }, language);
