// FAMA-50 (D1149): the borrowing costs page's Chinese text and its text function; the English
// text is borrowing-costs-labels-en.ts, beside it so each file stays within 250 lines.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type BorrowingCostsKey, borrowingCostsEn } from "./borrowing-costs-labels-en.ts";

export const borrowingCostsZh = {
  "bc.title": "借款费用资本化",
  "bc.description":
    "按资本化期间与暂停月份，把专门借款利息减闲置资金收益、一般借款按资本化率计算的金额（以实际利息为限）计入资产成本，其余费用化，每个数字都可以手算复核。",
  "bc.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "bc.privacy":
    "发送给 AI：发送你填的资本化期间、中断、专门借款、一般借款、支出和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "bc.teachingTitle": "教学提示",
  "bc.teachingSummary":
    "专门借款：资本化期间的利息减去闲置资金收益资本化，其余月份的利息费用化。一般借款：累计支出超过专门借款的部分按月加权，乘以资本化率（各笔利息之和 ÷ 本金之和），以实际利息为限。非正常中断连续超过 3 个月的，中断各月暂停资本化；正常中断照常资本化（CAS 17 第十一条）。",
  "bc.inputs": "输入",
  "bc.assume.months":
    "只算一个会计年度，以月为单位（一个月 = 1/12 年）；资产支出都在当月月初支付。",
  "bc.assume.borrowings":
    "专门借款 1 月 1 日借入、全年未还；一般借款各笔也全年占用。闲置资金收益只计资本化期间内的部分。",
  "bc.assume.start":
    "资本化开始的三个条件（资产支出、借款费用已发生，购建活动已开始；CAS 17 第五条）由你判断后填写开始月，本页不判断。",
  "bc.period": "资本化期间",
  "bc.start": "开始月",
  "bc.end": "结束月",
  "bc.interruption": "中断（可选）",
  "bc.interruptionNote": "起月与止月同时填或同时空，须在资本化期间内。",
  "bc.from": "中断起月",
  "bc.to": "中断止月",
  "bc.abnormal": "非正常中断",
  "bc.specific": "专门借款",
  "bc.specificNote": "本金为 0 表示没有专门借款。",
  "bc.principal": "本金",
  "bc.rate": "年利率 %",
  "bc.idleYield": "闲置资金月收益率 %",
  "bc.general": "一般借款",
  "bc.generalRow": "借款 {n}",
  "bc.addGeneral": "增加一般借款",
  "bc.removeGeneral": "删除借款 {n}",
  "bc.noGeneral": "没有一般借款。",
  "bc.expenditures": "资产支出",
  "bc.expenditureRow": "支出 {n}",
  "bc.addExpenditure": "增加支出行",
  "bc.removeExpenditure": "删除支出 {n}",
  "bc.field.principal": "本金",
  "bc.field.rate": "年利率 %",
  "bc.field.month": "月份",
  "bc.field.amount": "金额",
  "bc.sample": "载入 FA-25",
  "bc.results": "借款费用资本化",
  "bc.explain": "解读借款费用资本化",
  "bc.pending": "正在解读。",
  "bc.fixFields": "先修正输入",
  "bc.incomplete": "填完全部输入即显示结果。",
  "bc.stale": "输入已更改，请重新解读",
  "bc.issue.required": "请填写。",
  "bc.issue.invalid": "请输入数字，最多 2 位小数。",
  "bc.issue.month": "须为 {min} 到 {max} 的整数。",
  "bc.issue.range": "须在 {min} 到 {max} 之间。",
  "bc.issue.orderEnd": "结束月不能早于开始月。",
  "bc.issue.orderTo": "止月不能早于起月。",
  "bc.issue.outside": "须在资本化期间（开始月至结束月）内。",
  "bc.issue.idleRate": "月收益率 × 12 不能超过专门借款年利率。",
  "bc.notApplicable": "不适用",
  "bc.none": "无",
  "bc.months": "{k} 个月",
  "bc.monthList": "{months} 月",
  "bc.totals": "合计",
  "bc.figure.capitalisedMonths": "资本化月数",
  "bc.figure.suspendedMonths": "暂停资本化月份",
  "bc.figure.specificInterest": "全年利息",
  "bc.figure.periodInterest": "资本化期间利息",
  "bc.figure.idleIncome": "闲置资金收益",
  "bc.figure.specificCapitalised": "专门借款资本化",
  "bc.figure.specificExpensed": "专门借款费用化",
  "bc.figure.generalInterest": "一般借款利息",
  "bc.figure.rate": "资本化率",
  "bc.figure.weightedExcess": "超过专门借款的支出加权平均数",
  "bc.figure.generalCapitalised": "一般借款资本化",
  "bc.figure.generalExpensed": "一般借款费用化",
  "bc.figure.totalCapitalised": "资本化合计",
  "bc.figure.totalExpensed": "费用化合计",
} as const satisfies Record<BorrowingCostsKey, string>;

export type BorrowingCostsText = PageText<BorrowingCostsKey>;
export type { BorrowingCostsKey };

/** The page's text function: its own keys, else the shared label. */
export const borrowingCostsText = (language: Language): BorrowingCostsText =>
  pageText({ zh: borrowingCostsZh, en: borrowingCostsEn }, language);
