// FAMA-47 (D1136): the cash budget page's Chinese text and its text function; the English text
// is cash-budget-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type CashKey, cashBudgetEn } from "./cash-budget-labels-en.ts";
import { type PageText, pageText } from "./page-text.ts";

export const cashBudgetZh = {
  "cash.title": "季度现金预算",
  "cash.description":
    "把四个季度的销售收现、采购付现和各项支出汇总成现金预算：融资前余额低于最低现金余额时借款，有余时先借先还、连本带息归还，每个数字都可以手算复核。",
  "cash.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "cash.privacy":
    "发送给 AI：发送你填的四个季度销售与支出、收付比例、现金与借款条件和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "cash.teachingTitle": "教学提示",
  "cash.teachingSummary":
    "现金预算看的是现金什么时候进出，而不是收入和费用：赊销要等收现，赊购要等付现。借款只为守住最低现金余额，借最小的整数倍；归还时先借先还，利息随本金一起付，还完后余额仍不得低于最低余额。",
  "cash.assumptions":
    "假定：借款在季初借入、还款在季末归还；利息只在还本时随本金支付，借入季到还款季首尾都计；不考虑税、折旧等非现金项目与一年以上的融资。",
  "cash.inputs": "输入",
  "cash.group.sales": "销售与收现",
  "cash.group.purchases": "采购与付现",
  "cash.group.spending": "其他支出",
  "cash.group.financing": "现金与融资条件",
  "cash.quarter": "第 {n} 季",
  "cash.field.sales": "销售额",
  "cash.field.collectRate": "当季收现比例（%）",
  "cash.field.openingReceivables": "期初应收账款（第 1 季收回）",
  "cash.field.purchaseRate": "采购额占当季销售额（%）",
  "cash.field.payRate": "当季付现比例（%）",
  "cash.field.openingPayables": "期初应付账款（第 1 季支付）",
  "cash.field.otherExpenses": "其他现金费用",
  "cash.field.capitalSpending": "资本支出",
  "cash.field.dividends": "股利",
  "cash.field.openingCash": "期初现金",
  "cash.field.minimumCash": "最低现金余额",
  "cash.field.borrowUnit": "借款单位",
  "cash.field.interestRate": "季利率（%）",
  "cash.sample": "载入教学样例 MA-19",
  "cash.issue.required": "请填写。",
  "cash.issue.invalid": "请输入数字，最多 2 位小数。",
  "cash.issue.too_large": "不能超过 999,999,999.99。",
  "cash.issue.out_of_range.amount": "须在 0.00 到 999,999,999.99 之间。",
  "cash.issue.out_of_range.borrowUnit": "须在 0.01 到 999,999,999.99 之间。",
  "cash.issue.out_of_range.rate": "须在 0 到 100 之间。",
  "cash.results": "现金预算",
  "cash.explain": "解读现金预算",
  "cash.incomplete": "填完全部输入即显示结果。",
  "cash.fixFields": "先修正输入",
  "cash.pending": "正在解读。",
  "cash.stale": "输入已更改，请重新解读",
  "cash.column.item": "项目",
  "cash.column.year": "全年",
  "cash.row.collections": "收现",
  "cash.row.payments": "采购付现",
  "cash.row.disbursements": "支出合计",
  "cash.row.beforeFinancing": "融资前余额",
  "cash.row.borrowed": "借款（季初）",
  "cash.row.repaid": "还本（季末）",
  "cash.row.interest": "付息",
  "cash.row.ending": "期末现金",
  "cash.negative": "红色为融资前余额为负。",
  "cash.repayments": "逐笔还款",
  "cash.repayment": "第 {n} 季还第 {from} 季借款 {principal}，利息 {interest}（{quarters} 个季度）",
  "cash.noRepayment": "全年没有还款。",
  "cash.yearEnd": "年末余额",
  "cash.closingReceivables": "期末应收账款",
  "cash.closingPayables": "期末应付账款",
  "cash.outstanding": "第 {n} 季借款未还本金",
  "cash.accrued": "其中应计未付利息（只显示，不计入现金）",
  "cash.noOutstanding": "年末借款已全部还清。",
  "cash.noLoan": "年末无未还借款。",
  "cash.identities": "三条恒等式",
  "cash.identity.receivables":
    "期末应收 {closing} = 期初应收 {opening} + 全年销售 {sales} − 全年收现 {collections}",
  "cash.identity.payables":
    "期末应付 {closing} = 期初应付 {opening} + 全年采购 {purchases} − 全年付现 {payments}",
  "cash.identity.cash":
    "期末现金 {closing} = 期初现金 {opening} + 收现 {collections} − 支出 {disbursements} + 借款 {borrowed} − 还本 {repaid} − 付息 {interest}",
} as const satisfies Record<CashKey, string>;

export type CashText = PageText<CashKey>;
export type { CashKey };

/** The page's text function: its own keys, else the shared label. */
export const cashBudgetText = (language: Language): CashText =>
  pageText({ zh: cashBudgetZh, en: cashBudgetEn }, language);
