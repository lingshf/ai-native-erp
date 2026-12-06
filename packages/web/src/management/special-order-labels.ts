// FAMA-19 (D945): the special order page's text, downloaded with its lazy chunk. The entry adds only
// the navigation label `shell.specialOrder` (D949).
import { type PageText, pageText } from "./page-text.ts";
import type { Language } from "../ui/labels.ts";

export const specialOrderEn = {
  "specialOrder.title": "Special order decision",
  "specialOrder.description":
    "Incremental analysis: compare only the revenues and costs that differ between accepting and rejecting the order.",
  "specialOrder.noJournal":
    "This page only calculates; it reads nothing from the books and creates no journal.",
  "specialOrder.teachingTitle": "Teaching note",
  "specialOrder.teaching":
    "Incremental profit = order revenue − order variable cost − specific fixed cost − opportunity cost. Accept when it is positive.",
  "specialOrder.inputs": "Inputs",
  "specialOrder.assumptions":
    "Assumptions: one product; the unit variable cost and the fixed cost do not change within capacity; the order is accepted whole; units beyond the spare capacity displace regular sales.",
  "specialOrder.block.regular": "Regular business",
  "specialOrder.block.order": "Special order",
  "specialOrder.field.capacityUnits": "Normal capacity (units)",
  "specialOrder.field.regularUnits": "Regular sales (units)",
  "specialOrder.field.regularPrice": "Regular unit price",
  "specialOrder.field.unitVariableCost": "Unit variable cost",
  "specialOrder.field.fixedCost": "Total fixed cost",
  "specialOrder.field.orderUnits": "Order quantity (units)",
  "specialOrder.field.orderPrice": "Order unit price",
  "specialOrder.field.specificFixedCost": "Specific fixed cost (added for this order)",
  "specialOrder.sample": "Load teaching sample MA-9",
  "specialOrder.issue.invalid_integer": "Enter a whole number of 0 or more.",
  "specialOrder.issue.invalid_decimal": "Enter a number of 0 or more with up to 2 decimals.",
  "specialOrder.issue.too_large.units": "Too large (at most 1,000,000,000).",
  "specialOrder.issue.too_large.amount": "Too large (at most 1,000,000,000,000).",
  "specialOrder.issue.regular_exceeds_capacity": "Regular sales cannot exceed normal capacity.",
  "specialOrder.issue.zero_order_units": "The order needs at least 1 unit.",
  "specialOrder.issue.order_exceeds_capacity": "The order cannot exceed normal capacity.",
  "specialOrder.incomplete": "Fill in all eight fields; the result appears once valid.",
  "specialOrder.explain": "Ask AI to interpret this decision",
  "specialOrder.explainBlocked": "Correct the inputs to ask AI.",
  "specialOrder.results": "Incremental analysis and decision",
  "specialOrder.spare":
    "Spare capacity {spare} units; the order fits, displacing no regular sales.",
  "specialOrder.displaced":
    "The order goes {displaced} units beyond the spare capacity of {spare} and displaces regular sales.",
  "specialOrder.incrementalTable": "Incremental analysis",
  "specialOrder.column.item": "Item",
  "specialOrder.column.amount": "Amount",
  "specialOrder.row.revenue": "Incremental revenue",
  "specialOrder.row.revenueBasis": "Order units × order price",
  "specialOrder.row.variableCost": "Incremental variable cost",
  "specialOrder.row.variableCostBasis": "Order units × unit variable cost",
  "specialOrder.row.specificFixedCost": "Specific fixed cost",
  "specialOrder.row.specificFixedCostBasis": "Fixed cost added only for this order",
  "specialOrder.row.opportunityCost": "Opportunity cost",
  "specialOrder.row.opportunityCostBasis":
    "Displaced units × regular unit contribution margin (the margin given up)",
  "specialOrder.row.profit": "Incremental profit",
  "specialOrder.row.profitBasis": "Revenue − variable cost − specific cost − opportunity cost",
  "specialOrder.negativeOpportunity":
    "A negative opportunity cost means the displaced regular sales were losing money anyway.",
  "specialOrder.decision": "Decision",
  "specialOrder.decision.accept": "Accept",
  "specialOrder.decision.reject": "Reject",
  "specialOrder.decision.indifferent": "Indifferent",
  "specialOrder.decisionNote.indifferent":
    "Profit is the same whether or not the order is accepted.",
  "specialOrder.minimumPrice": "Minimum acceptable price {price}",
  "specialOrder.rounding": "The minimum acceptable price is rounded.",
  "specialOrder.profitTable": "Profit with and without the order",
  "specialOrder.column.without": "Reject",
  "specialOrder.column.with": "Accept",
  "specialOrder.column.difference": "Difference",
  "specialOrder.row.fixedCost": "Fixed cost",
  "specialOrder.irrelevant": "Irrelevant cost: the same in both columns",
  "specialOrder.row.operatingProfit": "Profit",
  "specialOrder.principlesTitle": "Accounting principles",
  "specialOrder.principlesRelevant":
    "Relevant costs differ between the options: the order's variable cost and any fixed cost added for it.",
  "specialOrder.principlesOpportunity":
    "Opportunity cost is the contribution margin given up on regular sales the order displaces; it is never booked, yet it decides the case.",
  "specialOrder.principlesIrrelevant":
    "Fixed cost that does not change within capacity is the same either way, so it is irrelevant to the decision.",
} as const;

export const specialOrderZh = {
  "specialOrder.title": "特殊订单决策",
  "specialOrder.description": "差量分析：只比较接受与不接受之间有差别的收入和成本。",
  "specialOrder.noJournal": "本页只计算，不读公司账簿，也不生成凭证。",
  "specialOrder.teachingTitle": "教学提示",
  "specialOrder.teaching":
    "差量利润 = 订单收入 − 订单变动成本 − 专属成本 − 机会成本；大于 0 就接受。",
  "specialOrder.inputs": "输入",
  "specialOrder.assumptions":
    "假设：单一产品；单位变动成本与固定成本在产能内不变；订单必须整单接受；超出剩余产能的部分挤占正常销售。",
  "specialOrder.block.regular": "正常经营",
  "specialOrder.block.order": "特殊订单",
  "specialOrder.field.capacityUnits": "正常生产能力（件）",
  "specialOrder.field.regularUnits": "正常销量（件）",
  "specialOrder.field.regularPrice": "正常单价",
  "specialOrder.field.unitVariableCost": "单位变动成本",
  "specialOrder.field.fixedCost": "固定成本总额",
  "specialOrder.field.orderUnits": "特殊订单数量（件）",
  "specialOrder.field.orderPrice": "特殊订单单价",
  "specialOrder.field.specificFixedCost": "专属成本（为该订单新增的固定成本）",
  "specialOrder.sample": "载入教学样例 MA-9",
  "specialOrder.issue.invalid_integer": "请输入不小于 0 的整数。",
  "specialOrder.issue.invalid_decimal": "请输入不小于 0、最多 2 位小数的数字。",
  "specialOrder.issue.too_large.units": "超出上限（不超过 1,000,000,000）。",
  "specialOrder.issue.too_large.amount": "超出上限（不超过 1,000,000,000,000）。",
  "specialOrder.issue.regular_exceeds_capacity": "正常销量不能超过正常生产能力。",
  "specialOrder.issue.zero_order_units": "订单数量至少 1 件。",
  "specialOrder.issue.order_exceeds_capacity": "订单数量不能超过正常生产能力。",
  "specialOrder.incomplete": "填好全部八项，结果随即显示。",
  "specialOrder.explain": "让 AI 解读这项决策",
  "specialOrder.explainBlocked": "改正输入后才能让 AI 解读。",
  "specialOrder.results": "差量分析与决定",
  "specialOrder.spare": "剩余产能 {spare} 件，订单在剩余产能之内，不挤占正常销售。",
  "specialOrder.displaced":
    "订单超出剩余产能 {displaced} 件（剩余产能 {spare} 件），挤占正常销售。",
  "specialOrder.incrementalTable": "差量分析",
  "specialOrder.column.item": "项目",
  "specialOrder.column.amount": "金额",
  "specialOrder.row.revenue": "差量收入",
  "specialOrder.row.revenueBasis": "订单数量 × 订单单价",
  "specialOrder.row.variableCost": "差量变动成本",
  "specialOrder.row.variableCostBasis": "订单数量 × 单位变动成本",
  "specialOrder.row.specificFixedCost": "专属成本",
  "specialOrder.row.specificFixedCostBasis": "只为该订单新增的固定成本",
  "specialOrder.row.opportunityCost": "机会成本",
  "specialOrder.row.opportunityCostBasis": "被挤占销量 × 正常单位边际贡献（失去的边际贡献）",
  "specialOrder.row.profit": "差量利润",
  "specialOrder.row.profitBasis": "差量收入 − 差量变动成本 − 专属成本 − 机会成本",
  "specialOrder.negativeOpportunity": "机会成本为负，表示挤占的正常销售本来就亏损。",
  "specialOrder.decision": "决定",
  "specialOrder.decision.accept": "接受",
  "specialOrder.decision.reject": "拒绝",
  "specialOrder.decision.indifferent": "无差别",
  "specialOrder.decisionNote.indifferent": "接受与否利润相同。",
  "specialOrder.minimumPrice": "最低可接受单价 {price}",
  "specialOrder.rounding": "最低可接受单价已四舍五入。",
  "specialOrder.profitTable": "利润对照",
  "specialOrder.column.without": "不接受",
  "specialOrder.column.with": "接受",
  "specialOrder.column.difference": "差额",
  "specialOrder.row.fixedCost": "固定成本",
  "specialOrder.irrelevant": "无关成本：两栏相同",
  "specialOrder.row.operatingProfit": "利润",
  "specialOrder.principlesTitle": "会计原理",
  "specialOrder.principlesRelevant":
    "相关成本是两个方案之间有差别的成本：订单的变动成本，以及为订单新增的专属成本。",
  "specialOrder.principlesOpportunity":
    "机会成本是订单挤占正常销售而失去的边际贡献；它不入账，却常常决定结论。",
  "specialOrder.principlesIrrelevant":
    "在产能内不变的固定成本，接受与不接受都一样，是无关成本，不影响决定。",
} as const satisfies Record<keyof typeof specialOrderEn, string>;

export type SpecialOrderKey = keyof typeof specialOrderEn;
export type SpecialOrderText = PageText<SpecialOrderKey>;

/** The page's text function: its own keys, else the shared label. */
export const specialOrderText = (language: Language): SpecialOrderText =>
  pageText({ zh: specialOrderZh, en: specialOrderEn }, language);
