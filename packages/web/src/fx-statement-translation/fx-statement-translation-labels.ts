// FAMA-63 (D1251): the foreign-currency statement translation page's Chinese text and its text
// function; the English text is fx-statement-translation-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type FxStatementTranslationKey,
  fxStatementTranslationEn,
} from "./fx-statement-translation-labels-en.ts";

export const fxStatementTranslationZh = {
  "fst.title": "外币报表折算",
  "fst.results": "计算结果",
  "fst.description":
    "全资境外子公司的资产负债表按现行汇率法折算为人民币（CAS 19 第十二条）：各行按各自的汇率折算，不平衡的差额是外币报表折算差额，列在其他综合收益；每个数字都可以手算复核。",
  "fst.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "fst.privacy":
    "发送给 AI：发送境外子公司的外币报表数、上年折算后的人民币余额、三个汇率，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "fst.teachingTitle": "教学提示",
  "fst.teachingSummary":
    "资产、负债按期末汇率，实收资本按历史汇率，净利润按平均汇率折算；未分配利润用人民币滚动。各行汇率不同，折算后的资产负债表自己不平衡，差额就是外币报表折算差额，列在所有者权益的其他综合收益项目下。",
  "fst.inputs": "输入",
  "fst.assume.scope":
    "一家全资境外子公司、一种外币，只折算本年末一期；本年没有利润分配，没有其他所有者权益项目。",
  "fst.assume.tieOut": "本页不检查外币报表的未分配利润与本年净利润是否衔接。",
  "fst.assume.revaluation":
    "本页折算境外子公司的报表，差额列入其他综合收益；本公司外币货币性项目的期末调整见“汇率重估”页。",
  "fst.group.foreign": "境外子公司报表（外币）",
  "fst.group.opening": "上年折算后的余额（人民币）",
  "fst.group.rates": "汇率",
  "fst.totalAssets": "资产总计 A",
  "fst.totalLiabilities": "负债合计 L",
  "fst.paidInCapital": "实收资本 K",
  "fst.netProfit": "本年净利润 NP",
  "fst.openingRetainedEarnings": "期初未分配利润 RE₀",
  "fst.openingTranslationDifference": "期初外币报表折算差额 OCI₀",
  "fst.closingRate": "期末汇率 r_C",
  "fst.capitalRate": "实收资本的历史汇率 r_K",
  "fst.averageRate": "平均汇率 r_avg",
  "fst.sample": "载入教学样例 FA-32",
  "fst.explain": "解读外币报表折算",
  "fst.pending": "正在解读。",
  "fst.fixField": "先修正“{field}”。",
  "fst.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "fst.stale": "输入已更改，请重新解读",
  "fst.issue.required": "请填写。",
  "fst.issue.invalidAmount": "请输入数字，最多 2 位小数、20 个字符。",
  "fst.issue.invalidRate": "请输入汇率，最多 4 位小数、20 个字符。",
  "fst.issue.range": "须在 {min} 到 {max} 之间。",
  "fst.statement": "折算后的资产负债表",
  "fst.item": "项目",
  "fst.foreign": "外币",
  "fst.rate": "汇率",
  "fst.rmb": "人民币",
  "fst.none": "—",
  "fst.row.assets": "资产总计",
  "fst.row.liabilities": "负债合计",
  "fst.row.paidInCapital": "实收资本",
  "fst.row.retainedEarnings": "未分配利润",
  "fst.row.translationDifference": "其他综合收益（外币报表折算差额）",
  "fst.row.equity": "所有者权益合计",
  "fst.row.total": "负债和所有者权益合计",
  "fst.netProfitLine": "净利润 {netProfit} × 平均汇率 {rate} = {translated}",
  "fst.differenceLine": "本年外币报表折算差额 = 期末 {closing} − 期初 {opening} = {difference}",
} as const satisfies Record<FxStatementTranslationKey, string>;

export type FxStatementTranslationText = PageText<FxStatementTranslationKey>;
export type { FxStatementTranslationKey };

/** The page's text function: its own keys, else the shared label. */
export const fxStatementTranslationPageText = (language: Language): FxStatementTranslationText =>
  pageText({ zh: fxStatementTranslationZh, en: fxStatementTranslationEn }, language);
