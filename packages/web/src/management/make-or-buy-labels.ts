// FAMA-21 (D959): the make-or-buy page's text, downloaded with its lazy chunk. The entry adds only
// the navigation label `shell.makeOrBuy` (D956).
import { type PageText, pageText } from "./page-text.ts";
import type { Language } from "../ui/labels.ts";

export const makeOrBuyEn = {
  "makeOrBuy.title": "Make or buy decision",
  "makeOrBuy.description":
    "Compare only the costs that differ between making and buying; allocated fixed cost occurs under both options.",
  "makeOrBuy.noJournal":
    "This page only calculates; it reads nothing from the books and creates no journal.",
  "makeOrBuy.teachingTitle": "Teaching note",
  "makeOrBuy.teaching":
    "Relevant cost of making = variable cost + avoidable fixed cost + opportunity cost. Buy when the purchase cost is lower.",
  "makeOrBuy.inputs": "Inputs",
  "makeOrBuy.assumptions":
    "Assumptions: the required units fit existing capacity; the unit variable cost does not change; buying removes all of the avoidable fixed cost; the idle capacity has one known use.",
  "makeOrBuy.block.make": "Cost of making",
  "makeOrBuy.block.buy": "Buying",
  "makeOrBuy.block.idle": "Idle capacity",
  "makeOrBuy.field.requiredUnits": "Required units",
  "makeOrBuy.field.directMaterials": "Direct materials per unit",
  "makeOrBuy.field.directLabor": "Direct labour per unit",
  "makeOrBuy.field.variableOverhead": "Variable overhead per unit",
  "makeOrBuy.field.avoidableFixedCost": "Avoidable fixed cost (gone if bought)",
  "makeOrBuy.field.allocatedFixedCost": "Allocated common fixed cost (stays if bought)",
  "makeOrBuy.field.purchasePrice": "Purchase price per unit",
  "makeOrBuy.field.idleCapacityIncome": "Income from idle capacity if bought (such as rent)",
  "makeOrBuy.sample": "Load teaching sample MA-10",
  "makeOrBuy.issue.invalid_integer": "Enter a whole number of 1 or more.",
  "makeOrBuy.issue.invalid_decimal": "Enter a number of 0 or more with up to 2 decimals.",
  "makeOrBuy.issue.zero_units": "At least 1 unit is required.",
  "makeOrBuy.issue.too_large.units": "Too large (at most 1,000,000,000).",
  "makeOrBuy.issue.too_large.amount": "Too large (at most 1,000,000,000,000).",
  "makeOrBuy.incomplete": "Fill in all eight fields; the result appears once valid.",
  "makeOrBuy.explain": "Ask AI to interpret this decision",
  "makeOrBuy.explainBlocked": "Correct the inputs to ask AI.",
  "makeOrBuy.results": "Relevant costs and decision",
  "makeOrBuy.relevantTable": "Relevant costs",
  "makeOrBuy.column.item": "Item",
  "makeOrBuy.column.make": "Make",
  "makeOrBuy.column.buy": "Buy",
  "makeOrBuy.row.variableCost": "Variable cost",
  "makeOrBuy.row.variableCostBasis": "Required units × (materials + labour + variable overhead)",
  "makeOrBuy.row.avoidableFixedCost": "Avoidable fixed cost",
  "makeOrBuy.row.avoidableFixedCostBasis": "Incurred only when the part is made",
  "makeOrBuy.row.opportunityCost": "Opportunity cost",
  "makeOrBuy.row.opportunityCostBasis":
    "Earned only once the part is bought, so counted with making",
  "makeOrBuy.row.purchaseCost": "Purchase cost",
  "makeOrBuy.row.purchaseCostBasis": "Required units × purchase price",
  "makeOrBuy.row.relevantCost": "Relevant cost",
  "makeOrBuy.row.relevantCostBasis": "The sum of each column",
  "makeOrBuy.notApplicable": "Not incurred",
  "makeOrBuy.decision": "Decision",
  "makeOrBuy.decision.make": "Make",
  "makeOrBuy.decision.buy": "Buy",
  "makeOrBuy.decision.indifferent": "Indifferent",
  "makeOrBuy.decisionNote.indifferent": "Making and buying cost the same.",
  "makeOrBuy.difference": "Difference (buy − make) {difference}",
  "makeOrBuy.maximumPrice": "Highest acceptable purchase price {price}",
  "makeOrBuy.rounding": "Unit prices are rounded.",
  "makeOrBuy.fullTable": "Full cost comparison",
  "makeOrBuy.column.amount": "Amount",
  "makeOrBuy.row.allocatedFixedCost": "Allocated common fixed cost",
  "makeOrBuy.irrelevant": "Irrelevant cost: incurred whether made or bought",
  "makeOrBuy.row.fullCost": "Full cost of making",
  "makeOrBuy.row.fullUnitCost": "Full unit cost",
  "makeOrBuy.row.purchasePrice": "Purchase price per unit",
  "makeOrBuy.fullNote":
    "The full unit cost includes irrelevant cost, so it cannot be compared directly with the purchase price.",
  "makeOrBuy.principlesTitle": "Accounting principles",
  "makeOrBuy.principlesRelevant":
    "Relevant costs differ between the options: the variable cost of making and the fixed cost avoided by buying.",
  "makeOrBuy.principlesOpportunity":
    "Opportunity cost is the income the idle capacity earns only once the part is bought; making gives it up, so it is counted with making.",
  "makeOrBuy.principlesIrrelevant":
    "Allocated common fixed cost occurs whether the part is made or bought, so it is irrelevant to the decision.",
} as const;

export const makeOrBuyZh = {
  "makeOrBuy.title": "自制或外购决策",
  "makeOrBuy.description": "只比较自制与外购之间有差别的成本；分摊进来的固定成本两种方案都会发生。",
  "makeOrBuy.noJournal": "本页只计算，不读公司账簿，也不生成凭证。",
  "makeOrBuy.teachingTitle": "教学提示",
  "makeOrBuy.teaching":
    "自制相关成本 = 变动成本 + 可避免的专属固定成本 + 机会成本；外购成本更低就外购。",
  "makeOrBuy.inputs": "输入",
  "makeOrBuy.assumptions":
    "假设：需要量在现有产能内；单位变动成本不变；外购时可避免的固定成本全部消失；闲置产能的用途只有一种，收益已知。",
  "makeOrBuy.block.make": "自制成本",
  "makeOrBuy.block.buy": "外购",
  "makeOrBuy.block.idle": "闲置产能",
  "makeOrBuy.field.requiredUnits": "需要量（件）",
  "makeOrBuy.field.directMaterials": "单位直接材料",
  "makeOrBuy.field.directLabor": "单位直接人工",
  "makeOrBuy.field.variableOverhead": "单位变动制造费用",
  "makeOrBuy.field.avoidableFixedCost": "可避免的专属固定成本（外购后不再发生）",
  "makeOrBuy.field.allocatedFixedCost": "分摊的共同固定成本（外购后照样发生）",
  "makeOrBuy.field.purchasePrice": "外购单价",
  "makeOrBuy.field.idleCapacityIncome": "外购后闲置产能的收益（如出租）",
  "makeOrBuy.sample": "载入教学样例 MA-10",
  "makeOrBuy.issue.invalid_integer": "请输入不小于 1 的整数。",
  "makeOrBuy.issue.invalid_decimal": "请输入不小于 0、最多 2 位小数的数字。",
  "makeOrBuy.issue.zero_units": "需要量至少 1 件。",
  "makeOrBuy.issue.too_large.units": "超出上限（不超过 1,000,000,000）。",
  "makeOrBuy.issue.too_large.amount": "超出上限（不超过 1,000,000,000,000）。",
  "makeOrBuy.incomplete": "填好全部八项，结果随即显示。",
  "makeOrBuy.explain": "让 AI 解读这项决策",
  "makeOrBuy.explainBlocked": "改正输入后才能让 AI 解读。",
  "makeOrBuy.results": "相关成本与决定",
  "makeOrBuy.relevantTable": "相关成本",
  "makeOrBuy.column.item": "项目",
  "makeOrBuy.column.make": "自制",
  "makeOrBuy.column.buy": "外购",
  "makeOrBuy.row.variableCost": "变动成本",
  "makeOrBuy.row.variableCostBasis": "需要量 × (直接材料 + 直接人工 + 变动制造费用)",
  "makeOrBuy.row.avoidableFixedCost": "可避免的专属固定成本",
  "makeOrBuy.row.avoidableFixedCostBasis": "只有自制才发生",
  "makeOrBuy.row.opportunityCost": "机会成本",
  "makeOrBuy.row.opportunityCostBasis": "外购后才能获得，计入自制一栏",
  "makeOrBuy.row.purchaseCost": "外购成本",
  "makeOrBuy.row.purchaseCostBasis": "需要量 × 外购单价",
  "makeOrBuy.row.relevantCost": "相关成本合计",
  "makeOrBuy.row.relevantCostBasis": "各栏相加",
  "makeOrBuy.notApplicable": "不发生",
  "makeOrBuy.decision": "决定",
  "makeOrBuy.decision.make": "自制",
  "makeOrBuy.decision.buy": "外购",
  "makeOrBuy.decision.indifferent": "无差别",
  "makeOrBuy.decisionNote.indifferent": "自制与外购成本相同。",
  "makeOrBuy.difference": "差额（外购 − 自制）{difference}",
  "makeOrBuy.maximumPrice": "最高可接受外购单价 {price}",
  "makeOrBuy.rounding": "单价已四舍五入。",
  "makeOrBuy.fullTable": "完全成本对照",
  "makeOrBuy.column.amount": "金额",
  "makeOrBuy.row.allocatedFixedCost": "分摊的共同固定成本",
  "makeOrBuy.irrelevant": "无关成本：自制或外购都会发生",
  "makeOrBuy.row.fullCost": "自制完全成本",
  "makeOrBuy.row.fullUnitCost": "完全单位成本",
  "makeOrBuy.row.purchasePrice": "外购单价",
  "makeOrBuy.fullNote": "完全单位成本含无关成本，不能直接与外购单价比较。",
  "makeOrBuy.principlesTitle": "会计原理",
  "makeOrBuy.principlesRelevant":
    "相关成本是两个方案之间有差别的成本：自制的变动成本，以及外购后可避免的专属固定成本。",
  "makeOrBuy.principlesOpportunity":
    "机会成本是外购后闲置产能才能获得的收益；自制就放弃了它，所以计入自制一栏。",
  "makeOrBuy.principlesIrrelevant":
    "分摊的共同固定成本无论自制还是外购都照样发生，是无关成本，不影响决定。",
} as const satisfies Record<keyof typeof makeOrBuyEn, string>;

export type MakeOrBuyKey = keyof typeof makeOrBuyEn;
export type MakeOrBuyText = PageText<MakeOrBuyKey>;

/** The page's text function: its own keys, else the shared label. */
export const makeOrBuyText = (language: Language): MakeOrBuyText =>
  pageText({ zh: makeOrBuyZh, en: makeOrBuyEn }, language);
