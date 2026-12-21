// FAMA-69 (D1271): the accounting-policy-change page's Chinese text and its text function; the
// English text is accounting-policy-change-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type AccountingPolicyChangeKey,
  accountingPolicyChangeEn,
} from "./accounting-policy-change-labels-en.ts";

export const accountingPolicyChangeZh = {
  "apc.title": "会计政策变更",
  "apc.results": "计算结果",
  "apc.description":
    "本年年初变更一项会计政策（CAS 28）：判断追溯调整法还是未来适用法，以及对年初留存收益与本年利润的影响；每个数字都可以手算复核。",
  "apc.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "apc.privacy":
    "发送给 AI：发送累积影响数能否切实可行地确定、三段税前利润差异、所得税税率与法定盈余公积提取比例，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "apc.teachingTitle": "教学提示",
  "apc.teachingSummary":
    "累积影响数能切实可行地确定时采用追溯调整法：视同新政策一直采用，以累积影响数调整本年年初留存收益，并调整比较报表的相关数字。不能确定时采用未来适用法：新政策只用于变更当期及以后，不计算累积影响数，年初留存收益不调整。",
  "apc.inputs": "输入",
  "apc.assume.change":
    "本年 1 月 1 日起变更一项会计政策，例如投资性房地产由成本模式改为公允价值模式（逐年差额可到“投资性房地产”页对照）。各段差异 = 新政策下税前利润 − 原政策下税前利润，正数表示利润更高。",
  "apc.assume.method":
    "累积影响数 = 上年以前各年与上年两段差异扣除所得税影响后的合计；本年差异不进累积影响数，计入本年损益。",
  "apc.assume.tax":
    "假定差异全部计入损益、所得税按单一税率计算；只给所得税影响的净额，不拆分应交所得税与递延所得税。",
  "apc.assume.scope":
    "未来适用法下第 1–5 行不计算，年初留存收益不调整，所以盈余公积与未分配利润两行为 0.00。",
  "apc.group.change": "政策变更",
  "apc.group.rates": "比例",
  "apc.practicable": "累积影响数能否切实可行地确定",
  "apc.practicable.choose": "请选择",
  "apc.practicable.yes": "能",
  "apc.practicable.no": "不能",
  "apc.earlierDifference": "上年以前各年税前利润差异（新 − 原）",
  "apc.priorDifference": "上年税前利润差异（新 − 原）",
  "apc.currentDifference": "本年税前利润差异（新 − 原）",
  "apc.taxRate": "所得税税率（%）",
  "apc.reserveRate": "法定盈余公积提取比例（%）",
  "apc.sample": "载入教学样例 FA-36",
  "apc.explain": "解读会计政策变更",
  "apc.pending": "正在解读。",
  "apc.fixField": "先修正“{field}”。",
  "apc.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "apc.stale": "输入已更改，请重新解读",
  "apc.issue.required": "请填写。",
  "apc.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "apc.issue.practicable": "请选择能或不能。",
  "apc.issue.range": "须在 {min} 到 {max} 之间。",
  "apc.effect": "会计政策变更的影响",
  "apc.item": "项目",
  "apc.amount": "金额",
  "apc.signNote": "正数表示调增、负数表示调减。",
  "apc.notComputed": "不计算",
  "apc.row.earlierTaxEffect": "上年以前各年所得税影响",
  "apc.row.priorOpeningAdjustment": "上年年初留存收益调整",
  "apc.row.priorTaxEffect": "上年所得税费用调整",
  "apc.row.priorNetProfitAdjustment": "上年净利润调整",
  "apc.row.cumulativeEffect": "累积影响数（本年年初留存收益调整）",
  "apc.row.surplusReserveAdjustment": "本年年初盈余公积调整",
  "apc.row.retainedEarningsAdjustment": "本年年初未分配利润调整",
  "apc.row.currentTaxEffect": "本年所得税费用影响",
  "apc.row.currentNetProfitEffect": "本年净利润影响",
} as const satisfies Record<AccountingPolicyChangeKey, string>;

export type AccountingPolicyChangeText = PageText<AccountingPolicyChangeKey>;
export type { AccountingPolicyChangeKey };

/** The page's text function: its own keys, else the shared label. */
export const accountingPolicyChangePageText = (language: Language): AccountingPolicyChangeText =>
  pageText({ zh: accountingPolicyChangeZh, en: accountingPolicyChangeEn }, language);
