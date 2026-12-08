// FAMA-33 (D1055): the debt-investment page's Chinese text and its text function; the English text
// is debt-investment-labels-en.ts, beside it so each file stays within 250 lines.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type DebtInvestmentKey, debtInvestmentEn } from "./debt-investment-labels-en.ts";

export const debtInvestmentZh = {
  "debtInvestment.title": "债权投资（摊余成本）",
  "debtInvestment.description":
    "按支付价款加交易费用确认债权投资的初始入账金额，求出使未来现金流现值恰好等于它的实际利率，再按实际利率法逐期确认利息收入、摊销利息调整，到期摊余成本等于面值。",
  "debtInvestment.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "debtInvestment.teachingTitle": "教学提示",
  "debtInvestment.teaching":
    "折价买入时实际利率高于票面利率，每期利息收入多于票面利息，差额让摊余成本逐期升到面值；溢价时相反。",
  "debtInvestment.inputs": "输入",
  "debtInvestment.assumptionsTitle": "假设：",
  "debtInvestment.assumption.fixed":
    "每期末按面值 × 票面利率收息，到期一次收回面值；购入日即计息起点，没有已到期未领取的利息。",
  "debtInvestment.assumption.rate":
    "票面利率是每期利率，不做年、月换算；实际利率由本页求出，精确到每期 0 %–100 % 之间。",
  "debtInvestment.assumption.scope":
    "本页不做金融资产分类判断，不计提减值，不按公允价值计量，不记账。",
  "debtInvestment.field.faceValue": "面值",
  "debtInvestment.field.couponRatePercent": "每期票面利率（%）",
  "debtInvestment.field.periods": "期数",
  "debtInvestment.field.price": "支付价款",
  "debtInvestment.field.transactionCosts": "交易费用",
  "debtInvestment.sample": "填入教学样例 FA-15",
  "debtInvestment.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "debtInvestment.issue.invalid_integer": "请输入整数。",
  "debtInvestment.issue.too_small": "不能小于 {min}。",
  "debtInvestment.issue.too_large": "不能超过 {max}。",
  "debtInvestment.incomplete": "填完全部输入即显示结果。",
  "debtInvestment.explain": "解读这项债权投资",
  "debtInvestment.explainBlocked": "AI 只解读完整的输入。",
  "debtInvestment.results": "结果",
  "debtInvestment.initial": "初始计量",
  "debtInvestment.measure.initialAmount": "初始入账金额（价款 + 交易费用）",
  "debtInvestment.measure.interestAdjustment": "利息调整（初始入账金额 − 面值）",
  "debtInvestment.measure.couponCash": "每期票面利息",
  "debtInvestment.measure.effectiveRatePercent": "实际利率（每期）",
  "debtInvestment.scheduleTable": "摊余成本摊销表",
  "debtInvestment.column.period": "期次",
  "debtInvestment.column.opening": "期初摊余成本",
  "debtInvestment.column.interestIncome": "利息收入",
  "debtInvestment.column.coupon": "票面利息",
  "debtInvestment.column.amortisation": "利息调整摊销",
  "debtInvestment.column.closing": "期末摊余成本",
  "debtInvestment.scheduleNote":
    "每期余额按剩余现金流以实际利率折现后舍入到分，利息收入 = 期末 − 期初 + 票面利息；最后一期不倒挤。",
  "debtInvestment.totalInterestIncome": "合计利息收入（票面利息合计 + 面值 − 初始入账金额）",
  "debtInvestment.refusal.rate_below_zero":
    "无法求出实际利率：初始入账金额 {initialAmount} 高于未折现现金流合计 {undiscounted}，实际利率为负，所以没有摊销表与分录。",
  "debtInvestment.refusal.rate_above_limit":
    "无法求出实际利率：初始入账金额 {initialAmount} 远低于未折现现金流合计 {undiscounted}，实际利率超过每期 100%，所以没有摊销表与分录。",
  "debtInvestment.journal": "分录预览",
  "debtInvestment.journalTable": "债权投资分录（不记账）",
  "debtInvestment.column.step": "步骤",
  "debtInvestment.column.account": "科目",
  "debtInvestment.column.debit": "借方",
  "debtInvestment.column.credit": "贷方",
  "debtInvestment.step.initialRecognition": "初始确认",
  "debtInvestment.step.firstInterest": "第 1 期计息",
  "debtInvestment.step.firstCoupon": "第 1 期收息",
  "debtInvestment.account.debtInvestmentCost": "债权投资—成本",
  "debtInvestment.account.debtInvestmentAdjustment": "债权投资—利息调整",
  "debtInvestment.account.interestReceivable": "应收利息",
  "debtInvestment.account.investmentIncome": "投资收益",
  "debtInvestment.account.bank": "银行存款",
  "debtInvestment.previewOnly": "仅预览，不记账；金额为零的行与分录不列出。",
  "debtInvestment.principlesTitle": "会计原理",
  "debtInvestment.principlesAmortisedCost":
    "摊余成本：以摊余成本计量的债权投资按初始入账金额起算，每期加上利息收入、减去收到的票面利息。",
  "debtInvestment.principlesMethod":
    "实际利率法：实际利率使未来现金流的现值恰好等于初始入账金额；折价逐期借记利息调整摊完，溢价逐期贷记。",
  "debtInvestment.principlesAnchor":
    "教材常把实际利率取整（如 10%）并在最后一期倒挤尾差；本页按精确实际利率，每期余额取剩余现金流的现值舍入到分，误差不累积，最后一期无需倒挤。",
  "debtInvestment.principlesScope": "分类判断、减值、公允价值计量与记账不在本页。",
} as const satisfies Record<DebtInvestmentKey, string>;

export type DebtInvestmentText = PageText<DebtInvestmentKey>;
export type { DebtInvestmentKey };

/** The page's text function: its own keys, else the shared label. */
export const debtInvestmentText = (language: Language): DebtInvestmentText =>
  pageText({ zh: debtInvestmentZh, en: debtInvestmentEn }, language);
