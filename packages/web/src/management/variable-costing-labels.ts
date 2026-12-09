// FAMA-39 (D1090): the variable and absorption costing page's Chinese text and its text function;
// the English text is variable-costing-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "./page-text.ts";
import { type VariableCostingKey, variableCostingEn } from "./variable-costing-labels-en.ts";

export const variableCostingZh = {
  "variableCosting.title": "变动成本法与完全成本法",
  "variableCosting.description":
    "同一组数量与成本给出两个营业利润：变动成本法把本期固定制造费用全部计入当期，完全成本法让它随产品进入存货。完全成本法利润减变动成本法利润，逐分等于期末存货中的固定制造费用减期初存货中的固定制造费用。",
  "variableCosting.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "variableCosting.privacy":
    "✦ 解读只发送你填的九项输入与本页计算结果，不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "variableCosting.teachingTitle": "教学提示",
  "variableCosting.teachingSummary":
    "两法利润差额 = 期末存货中的固定制造费用 − 期初存货中的固定制造费用；哪种方法利润更高，只看这个差额的正负。",
  "variableCosting.principlesTitle": "会计原理",
  "variableCosting.teachingFormulas":
    "变动成本法：营业利润 = 收入 − 变动销货成本 − 变动销售及管理费用 − 本期固定制造费用 − 固定销售及管理费用。完全成本法：销货成本 = 变动销货成本 + 本期固定制造费用 + 期初存货中的固定制造费用 − 期末存货中的固定制造费用。期末存货中的固定制造费用 = 期末来自期初的件数 × 期初单位固定制造费用 + 本期固定制造费用 × 期末来自本期的件数 ÷ 本期完工件数，只舍入一次。",
  "variableCosting.inputs": "输入",
  "variableCosting.assumptionsTitle": "假设：",
  "variableCosting.assumption.fifo": "先进先出：先发出期初存货，再发出本期完工的产品。",
  "variableCosting.assumption.beginningCost": "期初存货的单位变动生产成本与本期相同。",
  "variableCosting.assumption.scope": "单一产品、一个期间，不考虑在产品。",
  "variableCosting.block.amounts": "价格与成本",
  "variableCosting.block.units": "数量",
  "variableCosting.field.unitPrice": "单价",
  "variableCosting.field.unitVariableProductionCost": "单位变动生产成本",
  "variableCosting.field.fixedManufacturingOverhead": "本期固定制造费用",
  "variableCosting.field.unitVariableSellingAdmin": "单位变动销售及管理费用",
  "variableCosting.field.fixedSellingAdmin": "固定销售及管理费用",
  "variableCosting.field.beginningUnits": "期初存货量（件）",
  "variableCosting.field.beginningFixedOverheadPerUnit": "期初存货单位固定制造费用",
  "variableCosting.field.productionUnits": "本期产量（件）",
  "variableCosting.field.salesUnits": "本期销量（件）",
  "variableCosting.sample": "填入教学样例 MA-16",
  "variableCosting.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "variableCosting.issue.invalid_integer": "请输入整数。",
  "variableCosting.issue.too_small": "不能小于 {min}。",
  "variableCosting.issue.too_large": "不能超过 {max}。",
  "variableCosting.issue.not_applicable": "期初存货量为 0 时须为 0.00。",
  "variableCosting.issue.aboveAvailable": "不能超过期初存货量与本期产量之和。",
  "variableCosting.incomplete": "填完全部输入即显示结果。",
  "variableCosting.fixFields": "先修正输入。",
  "variableCosting.explain": "解读两法利润差额",
  "variableCosting.explainBlocked": "AI 只解读完整的输入。",
  "variableCosting.stale": "结果已更新，请重新解读。",
  "variableCosting.results": "结果",
  "variableCosting.measure.variableProfit": "变动成本法营业利润",
  "variableCosting.measure.absorptionProfit": "完全成本法营业利润",
  "variableCosting.measure.difference": "差额（完全成本法 − 变动成本法）",
  "variableCosting.direction.absorptionHigher": "完全成本法利润高 {amount}。",
  "variableCosting.direction.variableHigher": "变动成本法利润高 {amount}。",
  "variableCosting.direction.equal": "本例两法利润相同：差额为 0.00。",
  "variableCosting.variableTable": "变动成本法（贡献式）利润表",
  "variableCosting.absorptionTable": "完全成本法（职能式）利润表",
  "variableCosting.column.item": "项目",
  "variableCosting.column.amount": "金额",
  "variableCosting.line.revenue": "销售收入",
  "variableCosting.line.variableCostOfGoodsSold": "变动销货成本",
  "variableCosting.line.variableSellingAdmin": "变动销售及管理费用",
  "variableCosting.line.contributionMargin": "边际贡献",
  "variableCosting.line.fixedManufacturingOverhead": "固定制造费用",
  "variableCosting.line.fixedSellingAdmin": "固定销售及管理费用",
  "variableCosting.line.operatingProfit": "营业利润",
  "variableCosting.line.costOfGoodsSold": "销货成本",
  "variableCosting.line.grossProfit": "毛利",
  "variableCosting.reconciliationTable": "差额从哪里来",
  "variableCosting.check.difference": "完全成本法利润 − 变动成本法利润",
  "variableCosting.check.endingFixed": "期末存货中的固定制造费用",
  "variableCosting.check.beginningFixed": "期初存货中的固定制造费用",
  "variableCosting.check.retainedCurrentFixed": "本期留存在期末存货中的固定制造费用",
  "variableCosting.check.releasedFixed": "期初存货释放进销货成本的固定制造费用",
  "variableCosting.check.identity": "差额 = 期末 − 期初 = 本期留存 − 期初释放，逐分相等。",
  "variableCosting.endingUnits":
    "期末存货 {units} 件（来自期初 {fromBeginning} 件，来自本期 {fromCurrent} 件）。",
  "variableCosting.unitFixed": "本期单位固定制造费用 {value}（仅显示，不参与计算）。",
} as const satisfies Record<VariableCostingKey, string>;

export type VariableCostingText = PageText<VariableCostingKey>;
export type { VariableCostingKey };

/** The page's text function: its own keys, else the shared label. */
export const variableCostingText = (language: Language): VariableCostingText =>
  pageText({ zh: variableCostingZh, en: variableCostingEn }, language);
