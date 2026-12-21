// FAMA-61 (D1233): the optimal cash balance page's Chinese text and its text function; the
// English text is optimal-cash-balance-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type OptimalCashBalanceKey,
  optimalCashBalanceEn,
} from "./optimal-cash-balance-labels-en.ts";

export const optimalCashBalanceZh = {
  "ocb.title": "最佳现金持有量",
  "ocb.results": "计算结果",
  "ocb.description":
    "按存货模式（鲍莫尔模型）求最佳现金持有量 C* = √(2TF/K)，并比较最佳与现行持有量的机会成本、交易成本与总成本，每个数字都可以手算复核。",
  "ocb.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证；不考虑所得税。",
  "ocb.privacy":
    "发送给 AI：发送你填的全年现金需求量、每次转换成本、机会成本率和现行现金持有量，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "ocb.teachingTitle": "教学提示",
  "ocb.teachingSummary":
    "C* 舍入一次到 0.01，四舍五入；机会成本、交易成本各舍入一次，总成本对两者的精确和舍入一次，所以可能与两项之和相差 0.01。",
  "ocb.inputs": "输入",
  "ocb.cashRequirement": "全年现金需求量 T",
  "ocb.conversionCost": "每次转换成本 F",
  "ocb.opportunityRate": "机会成本率 K（%）",
  "ocb.currentBalance": "现行现金持有量 C0",
  "ocb.assume.even": "一年的现金需求均匀发生；现金不足时立即出售有价证券补足，不允许短缺。",
  "ocb.assume.fixed": "每次转换的费用固定，与金额无关；有价证券的年收益率 K 已知。",
  "ocb.assume.scope": "不考虑所得税；本页只计算，不读账，不生成凭证。",
  "ocb.sample": "载入教学样例 MA-26",
  "ocb.explain": "解读最佳现金持有量",
  "ocb.pending": "正在解读。",
  "ocb.fixFields": "先修正输入",
  "ocb.incomplete": "填完全部输入即显示结果。",
  "ocb.stale": "输入已更改，请重新解读",
  "ocb.issue.required": "请填写。",
  "ocb.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "ocb.issue.range": "须在 {min} 到 {max} 之间。",
  "ocb.formula": "C* = √(2TF/K) ≈ {value}",
  "ocb.costs": "现金持有成本",
  "ocb.item": "项目",
  "ocb.optimal": "最佳",
  "ocb.current": "现行",
  "ocb.balanceRow": "现金持有量",
  "ocb.opportunityCostRow": "机会成本",
  "ocb.transactionCostRow": "交易成本",
  "ocb.totalCostRow": "总成本",
  "ocb.conversionsRow": "转换次数",
  "ocb.rounding": "总成本按精确值舍入，可能与两项之和相差 0.01。",
} as const satisfies Record<OptimalCashBalanceKey, string>;

export type OptimalCashBalanceText = PageText<OptimalCashBalanceKey>;
export type { OptimalCashBalanceKey };

/** The page's text function: its own keys, else the shared label. */
export const optimalCashBalanceText = (language: Language): OptimalCashBalanceText =>
  pageText({ zh: optimalCashBalanceZh, en: optimalCashBalanceEn }, language);
