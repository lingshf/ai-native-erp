// FAMA-67 (D1263): the error-correction page's Chinese text and its text function; the English
// text is error-correction-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type ErrorCorrectionKey, errorCorrectionEn } from "./error-correction-labels-en.ts";

export const errorCorrectionZh = {
  "erc.title": "前期差错更正",
  "erc.results": "计算结果",
  "erc.description":
    "本年发现上一年度的一项费用差错（CAS 28）：判断追溯重述还是本期更正，以及对所得税、净利润与年初留存收益的影响；每个数字都可以手算复核。",
  "erc.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "erc.privacy":
    "发送给 AI：发送差错是否重要、原已确认的费用、应确认的费用、所得税税率与法定盈余公积提取比例，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "erc.teachingTitle": "教学提示",
  "erc.teachingSummary":
    "重要的前期差错追溯重述：费用差额通过以前年度损益调整，再依次调整所得税费用、年初盈余公积与年初未分配利润，并重述比较报表的相关数字。不重要的前期差错计入本期损益，年初留存收益不调整。",
  "erc.inputs": "输入",
  "erc.assume.error":
    "本年发现上一年度（上年报表已报出）的一项费用差错，例如漏提折旧：原已确认的费用 B，按正确做法应确认 C。",
  "erc.assume.tax": "假定该费用可在税前扣除；只给所得税费用的净影响。",
  "erc.assume.scope":
    "本期更正时年初留存收益不调整，盈余公积在年末按本年净利润另行提取（FA-17），本页不计算，所以盈余公积与未分配利润两行为 0.00。",
  "erc.group.error": "差错",
  "erc.group.rates": "比例",
  "erc.material": "差错是否重要",
  "erc.material.choose": "请选择",
  "erc.material.yes": "是",
  "erc.material.no": "否",
  "erc.recordedExpense": "原已确认的费用",
  "erc.correctExpense": "应确认的费用",
  "erc.taxRate": "所得税税率（%）",
  "erc.reserveRate": "法定盈余公积提取比例（%）",
  "erc.sample": "载入教学样例 FA-35",
  "erc.explain": "解读前期差错更正",
  "erc.pending": "正在解读。",
  "erc.fixFields": "先修正输入",
  "erc.incomplete": "填完全部输入即显示结果。",
  "erc.stale": "输入已更改，请重新解读",
  "erc.issue.required": "请填写。",
  "erc.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "erc.issue.material": "请选择是或否。",
  "erc.issue.range": "须在 {min} 到 {max} 之间。",
  "erc.effect": "前期差错更正的影响",
  "erc.item": "项目",
  "erc.amount": "金额",
  "erc.signNote": "负数表示相反方向。",
  "erc.row.expenseAdjustment": "费用调增",
  "erc.row.taxExpenseReduction": "所得税费用调减",
  "erc.row.netProfitReduction": "净利润调减",
  "erc.row.surplusReserveReduction": "年初盈余公积调减",
  "erc.row.retainedEarningsReduction": "年初未分配利润调减",
} as const satisfies Record<ErrorCorrectionKey, string>;

export type ErrorCorrectionText = PageText<ErrorCorrectionKey>;
export type { ErrorCorrectionKey };

/** The page's text function: its own keys, else the shared label. */
export const errorCorrectionPageText = (language: Language): ErrorCorrectionText =>
  pageText({ zh: errorCorrectionZh, en: errorCorrectionEn }, language);
