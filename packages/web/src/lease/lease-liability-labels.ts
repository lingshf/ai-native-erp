// FAMA-32 (D1047): the lease-liability page's Chinese text and its text function; the English text
// is lease-liability-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "../management/page-text.ts";
import { type LeaseLiabilityKey, leaseLiabilityEn } from "./lease-liability-labels-en.ts";

export const leaseLiabilityZh = {
  "leaseLiability.title": "租赁负债（承租人）",
  "leaseLiability.description":
    "承租人按尚未支付的租赁付款额的现值确认租赁负债，再加上已付款和初始直接费用确认使用权资产；之后每期按期初负债乘以利率确认利息，付款先冲利息再减本金。",
  "leaseLiability.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "leaseLiability.teachingTitle": "教学提示",
  "leaseLiability.teaching":
    "租赁负债是未来付款按利率折回今天的价值；期初付款的那一期当天就付清，不进负债，而是直接计入使用权资产。",
  "leaseLiability.inputs": "输入",
  "leaseLiability.assumptionsTitle": "假设：",
  "leaseLiability.assumption.fixed":
    "每期固定付款；没有可变付款、续租或购买选择权、余值担保、租赁激励与复原成本。",
  "leaseLiability.assumption.rate": "期数与每期利率由你给出；利率是每期利率，不做年、月换算。",
  "leaseLiability.assumption.timing": "付款时点由你选择“期末”或“期初”，没有默认值。",
  "leaseLiability.assumption.scope":
    "本页不判断是否属于短期或低价值租赁，不计提使用权资产折旧，不记账。",
  "leaseLiability.field.payment": "每期付款额",
  "leaseLiability.field.periods": "期数",
  "leaseLiability.field.ratePercent": "每期利率（%）",
  "leaseLiability.field.timing": "付款时点",
  "leaseLiability.field.initialDirectCosts": "初始直接费用",
  "leaseLiability.timing.end": "期末付款",
  "leaseLiability.timing.start": "期初付款",
  "leaseLiability.unpaidPeriods": "尚未支付的期数：",
  "leaseLiability.unpaidUnknown": "填好期数并选择付款时点后显示",
  "leaseLiability.sample": "填入教学样例 FA-14",
  "leaseLiability.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "leaseLiability.issue.invalid_integer": "请输入整数。",
  "leaseLiability.issue.invalid_timing": "请选择期末付款或期初付款。",
  "leaseLiability.issue.too_small": "不能小于 {min}。",
  "leaseLiability.issue.too_large": "不能超过 {max}。",
  "leaseLiability.incomplete": "填完全部输入并选择付款时点即显示结果。",
  "leaseLiability.explain": "解读这项租赁",
  "leaseLiability.explainBlocked": "AI 只解读完整的结果。",
  "leaseLiability.results": "结果",
  "leaseLiability.initial": "初始计量",
  "leaseLiability.measure.leaseLiability": "租赁负债（尚未支付付款额的现值）",
  "leaseLiability.measure.paidAtCommencement": "加：租赁期开始日已支付的付款额",
  "leaseLiability.measure.initialDirectCosts": "加：初始直接费用",
  "leaseLiability.measure.rightOfUseAsset": "使用权资产",
  "leaseLiability.scheduleTable": "租赁负债摊销表",
  "leaseLiability.column.period": "期次",
  "leaseLiability.column.periodStart": "未付期次（第 1 行为合同第 2 期）",
  "leaseLiability.column.opening": "期初余额",
  "leaseLiability.column.interest": "利息",
  "leaseLiability.column.payment": "付款",
  "leaseLiability.column.closing": "期末余额",
  "leaseLiability.scheduleNote":
    "每期余额按剩余付款的现值舍入到分，利息 = 期末 − 期初 + 付款；最后一期不倒挤。",
  "leaseLiability.noUnpaid":
    "没有尚未支付的付款：唯一一期已在开始日付清，租赁负债为零，没有摊销表。",
  "leaseLiability.totalInterest": "合计利息（付款总额 − 租赁负债）",
  "leaseLiability.journal": "分录预览",
  "leaseLiability.journalTable": "租赁分录（不记账）",
  "leaseLiability.column.step": "步骤",
  "leaseLiability.column.account": "科目",
  "leaseLiability.column.debit": "借方",
  "leaseLiability.column.credit": "贷方",
  "leaseLiability.step.initialRecognition": "初始确认",
  "leaseLiability.step.firstInterest": "第 1 期利息",
  "leaseLiability.step.firstPayment": "第 1 期付款",
  "leaseLiability.account.rightOfUseAsset": "使用权资产",
  "leaseLiability.account.leaseLiability": "租赁负债",
  "leaseLiability.account.bank": "银行存款",
  "leaseLiability.account.financeCost": "财务费用",
  "leaseLiability.previewOnly": "仅预览，不记账；金额为零的行与分录不列出。",
  "leaseLiability.principlesTitle": "会计原理",
  "leaseLiability.principlesOnBalance":
    "租赁上表：承租人取得了在租赁期内使用资产的权利，同时承担了支付租金的义务，所以确认使用权资产与租赁负债。",
  "leaseLiability.principlesInterest":
    "租赁负债按现值计量，之后用实际利率法摊销：未舍入时每期利息 = 期初余额 × 每期利率，付款先冲利息，剩下的减少本金。",
  "leaseLiability.principlesTiming":
    "期初付款时，第一笔付款在开始日就付清，不计入负债而直接计入使用权资产，所以负债更小、利息更少。",
  "leaseLiability.principlesAnchor":
    "每期余额都按剩余付款的现值舍入到分，显示的利息由余额变动推出，与期初余额 × 利率舍入后的值至多差一分，所以利息总体下降、个别期可比上一期多一分；舍入误差不会逐期累积，因此最后一期不需要倒挤，利息也不会出现负数。",
  "leaseLiability.principlesScope": "短期 / 低价值豁免、使用权资产折旧与记账不在本页。",
} as const satisfies Record<LeaseLiabilityKey, string>;

export type LeaseLiabilityText = PageText<LeaseLiabilityKey>;
export type { LeaseLiabilityKey };

/** The page's text function: its own keys, else the shared label. */
export const leaseLiabilityText = (language: Language): LeaseLiabilityText =>
  pageText({ zh: leaseLiabilityZh, en: leaseLiabilityEn }, language);
