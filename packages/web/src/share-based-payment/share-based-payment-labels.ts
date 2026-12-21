// FAMA-58 (D1217): the share-based payment page's Chinese text and its text function; the English
// text is share-based-payment-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type ShareBasedPaymentKey, shareBasedPaymentEn } from "./share-based-payment-labels-en.ts";

export const shareBasedPaymentZh = {
  "sbp.title": "股份支付",
  "sbp.results": "计算结果",
  "sbp.description":
    "以权益结算、只附服务期限条件的股票期权：按每年末的预计可行权人数算累计成本与当期费用，再做行权分录，每个数字都可以手算复核。",
  "sbp.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "sbp.privacy":
    "发送给 AI：发送你填的期权公允价值、每人份数、授予人数、等待期年数、各年末离职人数、行权价、每股面值、行权人数和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "sbp.teachingTitle": "教学提示",
  "sbp.teachingSummary":
    "每年的累计成本舍入一次到 0.01，四舍五入远离零；当期费用是精确的差额，所以各年费用之和等于实际可行权人数的总成本。以后年度预计人数下降时，只有当年费用为负。",
  "sbp.inputs": "输入",
  "sbp.assume.scope":
    "本页只有服务期限条件，不提供市场条件、非市场业绩条件与可行权期内的分次行权。",
  "sbp.assume.fairValue": "授予日公允价值直接输入；授予日后公允价值变动不调整成本。",
  "sbp.assume.identity": "各年费用之和等于实际可行权人数的总成本。",
  "sbp.grant": "授予",
  "sbp.years": "等待期各年末",
  "sbp.exercise": "行权",
  "sbp.fairValue": "授予日每份期权公允价值 FV",
  "sbp.optionsPerPerson": "每人授予份数 Q",
  "sbp.grantees": "授予人数 G",
  "sbp.vestingYears": "等待期年数 n",
  "sbp.yearEnd": "第 {k} 年末",
  "sbp.left": "第 {k} 年末累计实际离职人数 L{k}",
  "sbp.expected": "第 {k} 年末预计等待期内离职总人数 P{k}",
  "sbp.actual": "可行权日按实际人数",
  "sbp.exercisePrice": "行权价 X（元/股）",
  "sbp.parValue": "每股面值",
  "sbp.exercisedPersons": "行权人数 M",
  "sbp.sample": "载入教学样例 FA-29",
  "sbp.explain": "解读股份支付",
  "sbp.pending": "正在解读。",
  "sbp.fixFields": "先修正输入",
  "sbp.incomplete": "填完全部输入即显示结果。",
  "sbp.stale": "输入已更改，请重新解读",
  "sbp.issue.required": "请填写。",
  "sbp.issue.invalidAmount": "请输入数字，最多 2 位小数、20 个字符。",
  "sbp.issue.invalidCount": "请输入整数，最多 20 个字符。",
  "sbp.issue.range": "须在 {min} 到 {max} 之间。",
  "sbp.issue.aboveGrantees": "不能超过授予人数。",
  "sbp.issue.leftDecreasing": "累计离职人数不能少于上年。",
  "sbp.issue.expectedBelowLeft": "预计离职总人数不能少于已离职人数。",
  "sbp.issue.exercisedOverVested": "行权人数不能超过实际可行权人数。",
  "sbp.issue.premiumNegative": "行权价与公允价值之和低于面值，不在本页范围。",
  "sbp.year": "年",
  "sbp.vesting": "预计 / 实际可行权人数",
  "sbp.cumulative": "累计成本",
  "sbp.expense": "当期费用",
  "sbp.total": "合计",
  "sbp.yearLabel": "第 {k} 年",
  "sbp.entries": "分录预览",
  "sbp.entry": "分录",
  "sbp.side": "借贷",
  "sbp.account": "科目",
  "sbp.amount": "金额",
  "sbp.debit": "借",
  "sbp.credit": "贷",
  "sbp.exerciseEntry": "行权 {shares} 股",
  "sbp.account.expense": "管理费用",
  "sbp.account.reserve": "资本公积—其他资本公积",
  "sbp.account.cash": "银行存款",
  "sbp.account.capital": "股本",
  "sbp.account.premium": "资本公积—股本溢价",
  "sbp.remaining": "行权后其他资本公积余额 {amount}",
  "sbp.previewOnly": "分录只是预览，不生成凭证。",
} as const satisfies Record<ShareBasedPaymentKey, string>;

export type ShareBasedPaymentText = PageText<ShareBasedPaymentKey>;
export type { ShareBasedPaymentKey };

/** The page's text function: its own keys, else the shared label. */
export const shareBasedPaymentPageText = (language: Language): ShareBasedPaymentText =>
  pageText({ zh: shareBasedPaymentZh, en: shareBasedPaymentEn }, language);
