// FAMA-66 (D1261): the subsequent-events page's Chinese text and its text function; the English
// text is subsequent-events-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type SubsequentEventsKey, subsequentEventsEn } from "./subsequent-events-labels-en.ts";

export const subsequentEventsZh = {
  "sev.title": "资产负债表日后调整事项",
  "sev.results": "计算结果",
  "sev.description":
    "资产负债表日未决的诉讼，在财务报告批准报出前由法院判决（CAS 29）：判断是否属于调整事项，以及对报告年度报表调整多少；每个数字都可以手算复核。",
  "sev.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "sev.privacy":
    "发送给 AI：发送是否在资产负债表日已存在该状况、已确认的预计负债、判决赔偿额、所得税税率与法定盈余公积提取比例，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "sev.teachingTitle": "教学提示",
  "sev.teachingSummary":
    "资产负债表日已存在该状况的，判决属于调整事项：判决额与已确认预计负债的差额通过以前年度损益调整，再依次调整所得税费用、盈余公积与未分配利润。否则属于非调整事项，只在附注中披露。",
  "sev.inputs": "输入",
  "sev.assume.lawsuit":
    "一项资产负债表日未决的诉讼，企业已按最佳估计确认预计负债；财务报告批准报出前，法院判决确定赔偿额。",
  "sev.assume.tax":
    "假定判决在报告年度所得税汇算清缴之前，赔偿可在报告年度税前扣除；只给所得税费用的净影响。",
  "sev.assume.scope": "本页只回答是否调整、调整多少，不计算披露内容。",
  "sev.group.reportingDate": "资产负债表日",
  "sev.group.subsequent": "日后期间",
  "sev.conditionExisted": "资产负债表日已存在该状况",
  "sev.condition.choose": "请选择",
  "sev.condition.yes": "是",
  "sev.condition.no": "否",
  "sev.recognisedProvision": "已确认的预计负债",
  "sev.settlement": "判决确定的赔偿额",
  "sev.taxRate": "所得税税率（%）",
  "sev.reserveRate": "法定盈余公积提取比例（%）",
  "sev.sample": "载入教学样例 FA-34",
  "sev.explain": "解读日后调整事项",
  "sev.pending": "正在解读。",
  "sev.fixFields": "先修正输入",
  "sev.incomplete": "填完全部输入即显示结果。",
  "sev.stale": "输入已更改，请重新解读",
  "sev.issue.required": "请填写。",
  "sev.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "sev.issue.condition": "请选择是或否。",
  "sev.issue.range": "须在 {min} 到 {max} 之间。",
  "sev.effect": "日后调整事项对报告年度的影响",
  "sev.item": "项目",
  "sev.amount": "金额",
  "sev.signNote": "负数表示相反方向。",
  "sev.row.lossAdjustment": "营业外支出调增",
  "sev.row.taxExpenseReduction": "所得税费用调减",
  "sev.row.netProfitReduction": "净利润调减",
  "sev.row.surplusReserveReduction": "盈余公积调减",
  "sev.row.retainedEarningsReduction": "未分配利润调减",
} as const satisfies Record<SubsequentEventsKey, string>;

export type SubsequentEventsText = PageText<SubsequentEventsKey>;
export type { SubsequentEventsKey };

/** The page's text function: its own keys, else the shared label. */
export const subsequentEventsPageText = (language: Language): SubsequentEventsText =>
  pageText({ zh: subsequentEventsZh, en: subsequentEventsEn }, language);
