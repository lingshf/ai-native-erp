// FAMA-70 (D1278): the funding-need-forecast page's Chinese text and its text function; the
// English text is funding-need-forecast-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type FundingNeedForecastKey,
  fundingNeedForecastEn,
} from "./funding-need-forecast-labels-en.ts";

export const fundingNeedForecastZh = {
  "fnf.title": "资金需要量预测",
  "fnf.results": "计算结果",
  "fnf.description":
    "按销售百分比法预测下年的外部融资额：经营资产与经营负债随销售收入同比例变动，融资总需求先由可动用的金融资产和留存收益增加满足；每个数字都可以手算复核。",
  "fnf.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "fnf.privacy":
    "发送给 AI：发送基期与预计销售收入、基期经营资产与经营负债、预计销售净利率、股利支付率与可动用的金融资产，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "fnf.teachingTitle": "教学提示",
  "fnf.teachingSummary":
    "销售百分比法假设经营资产、经营负债与销售收入保持基期的百分比不变。融资总需求等于净经营资产的增加，先由可动用的金融资产和留存收益增加满足，不足部分才需要外部融资。",
  "fnf.inputs": "输入",
  "fnf.assume.method":
    "经营资产增加 = A0 ÷ S0 × ΔS，经营负债（自发性负债，如应付账款、应付职工薪酬）增加 = L0 ÷ S0 × ΔS；两者之差为融资总需求。",
  "fnf.assume.funding":
    "外部融资额 = 融资总需求 − 可动用的金融资产 − 预计销售收入 × 预计销售净利率 × （1 − 股利支付率）；为正需外部融资，为负表示资金剩余。",
  "fnf.assume.scope":
    "假定预计销售净利率、股利支付率不变；金融资产与金融负债不随销售变动；不考虑通货膨胀与规模经济。没有可动用的金融资产时填 0。",
  "fnf.group.sales": "销售与经营资产负债",
  "fnf.group.funding": "利润留存与金融资产",
  "fnf.baseSales": "基期销售收入",
  "fnf.forecastSales": "预计销售收入",
  "fnf.operatingAssets": "基期经营资产",
  "fnf.operatingLiabilities": "基期经营负债",
  "fnf.netProfitMargin": "预计销售净利率（%）",
  "fnf.payoutRatio": "股利支付率（%）",
  "fnf.financialAssets": "可动用的金融资产",
  "fnf.sample": "载入教学样例 MA-29",
  "fnf.explain": "解读资金需要量预测",
  "fnf.pending": "正在解读。",
  "fnf.outOfScope": "不在本页范围，先修改输入",
  "fnf.fixFields": "先修正输入",
  "fnf.incomplete": "填完全部输入即显示结果。",
  "fnf.stale": "输入已更改，请重新解读",
  "fnf.issue.required": "请填写。",
  "fnf.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "fnf.issue.range": "须在 {min} 到 {max} 之间。",
  "fnf.rule.growth_too_large": "预计销售收入超过基期的 2 倍，超出本页的销售百分比法假设",
  "fnf.forecast": "资金需要量预测",
  "fnf.item": "项目",
  "fnf.amount": "金额",
  "fnf.signNote": "负数表示减少。",
  "fnf.row.salesChange": "销售收入增加",
  "fnf.row.operatingAssetIncrease": "经营资产增加",
  "fnf.row.operatingLiabilityIncrease": "经营负债增加",
  "fnf.row.totalFinancingNeed": "融资总需求（净经营资产增加）",
  "fnf.row.financialAssets": "减：可动用的金融资产",
  "fnf.row.retainedEarningsIncrease": "减：留存收益增加",
  "fnf.row.externalFinancing": "外部融资额（负数为资金剩余）",
  "fnf.oneYear": "本页只预测下一年的资金需要量。",
} as const satisfies Record<FundingNeedForecastKey, string>;

export type FundingNeedForecastText = PageText<FundingNeedForecastKey>;
export type { FundingNeedForecastKey };

/** The page's text function: its own keys, else the shared label. */
export const fundingNeedForecastPageText = (language: Language): FundingNeedForecastText =>
  pageText({ zh: fundingNeedForecastZh, en: fundingNeedForecastEn }, language);
