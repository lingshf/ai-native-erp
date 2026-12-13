// FG27-A (D1185): the cash forecast page's Chinese text and its text function; the English text is
// cash-forecast-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type CashForecastKey, cashForecastEn } from "./cash-forecast-labels-en.ts";

export const cashForecastZh = {
  "cf.title": "现金预测",
  "cf.description":
    "按当前应收应付未结项的到期日与你给的假设，把现金排到未来各周。只读：不生成凭证，不保存。",
  "cf.note":
    "预测不是实际现金，也不是现金流量表：只读当前未结项与现金科目余额，按假设排到未来各周；不造凭证、不保存。",
  "cf.cutoff": "按 {cutoff} 日终的账面数据预测；之后已过账的收付不在内。",
  "cf.fx": "外币项目按截止日本位币余额计入，不预测汇率。",
  "cf.teachingTitle": "教学提示",
  "cf.teaching":
    "短期现金预算用来提前看到哪几周付款多于收款，以便及早安排。假设改变，结论也会随之改变。",
  "cf.assumptions": "假设",
  "cf.month": "起算月",
  "cf.weeks": "周数",
  "cf.arDelay": "收款延迟天数（应收）",
  "cf.apDelay": "付款延迟天数（应付）",
  "cf.overdue": "逾期项",
  "cf.overdue.firstWeek": "计入第 1 周",
  "cf.overdue.exclude": "不计入，单列",
  "cf.issue.required": "必填。",
  "cf.issue.month": "请按 YYYY-MM 填写。",
  "cf.issue.monthRange": "月份超出范围。",
  "cf.issue.integer": "请输入整数。",
  "cf.issue.range": "须在 {min} 到 {max} 之间。",
  "cf.refresh": "刷新",
  "cf.generatedAt": "刷新时点：{time}",
  "cf.snapshot": "快照 {fingerprint}",
  "cf.updated": "数据已更新",
  "cf.result": "预测结果",
  "cf.explain": "解读现金预测",
  "cf.pending": "正在解读。",
  "cf.fixFields": "先修正假设",
  "cf.calculating": "计算中",
  "cf.noResult": "暂无可解读的预测",
  "cf.staleAnswer": "假设或数据已更改，请重新解读",
  "cf.staleBooks": "账面已变化，请刷新后再解读",
  "cf.amountRange": "有金额超出可显示范围（±999,999,999,999.99），不显示预测。",
  "cf.period": "起算月的上一月不是公司已有期间。",
  "cf.empty": "没有可排期的未结项",
  "cf.opening": "期初现金",
  "cf.weeksTable": "各周预测",
  "cf.week": "第 {n} 周",
  "cf.col.week": "周",
  "cf.col.dates": "起止日期",
  "cf.col.inflow": "流入",
  "cf.col.outflow": "流出",
  "cf.col.net": "净额",
  "cf.col.balance": "周末余额",
  "cf.belowZero": "低于零",
  "cf.outsideTable": "未排进各周的金额",
  "cf.unscheduled": "未排期（贷项、预收预付）",
  "cf.excluded": "逾期未计入",
  "cf.beyond": "超出范围",
  "cf.lowest": "最低余额：第 {week} 周 {balance}。",
  "cf.gap.some": "按当前假设，第 {week} 周末预计余额为 {balance}，低于零；共有 {count} 周低于零。",
  "cf.gap.none": "按当前假设，预测期内各周末预计余额都不低于零，最低为第 {week} 周的 {balance}。",
  "cf.omitted": "另有逾期、超出范围或未排期金额没有排进各周，见下表。",
} as const satisfies Record<CashForecastKey, string>;

export type CashForecastText = PageText<CashForecastKey>;
export type { CashForecastKey };

/** The page's text function: its own keys, else the shared label. */
export const cashForecastText = (language: Language): CashForecastText =>
  pageText({ zh: cashForecastZh, en: cashForecastEn }, language);
