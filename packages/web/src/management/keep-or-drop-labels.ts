// FAMA-23 (D980): the keep-or-drop page's text, downloaded with its lazy chunk. The entry adds only
// the navigation label `shell.keepOrDrop`.
import { type PageText, pageText } from "./page-text.ts";
import type { Language } from "../ui/labels.ts";

export const keepOrDropEn = {
  "keepOrDrop.title": "Keep or drop a product line",
  "keepOrDrop.description":
    "Compare the segment margin lost by dropping with what dropping saves and earns; allocated common fixed cost is still incurred after dropping.",
  "keepOrDrop.noJournal":
    "This page only calculates; it reads nothing from the books and creates no journal.",
  "keepOrDrop.teachingTitle": "Teaching note",
  "keepOrDrop.teaching":
    "Change on dropping = income from the freed capacity − segment margin. Drop only when it is positive.",
  "keepOrDrop.inputs": "Inputs",
  "keepOrDrop.assumptions":
    "Assumptions: dropping does not change the other products' sales; the avoidable fixed cost disappears in full; total common fixed cost does not change; the freed capacity has one known use.",
  "keepOrDrop.block.product": "The product",
  "keepOrDrop.block.alternative": "Use of the capacity after dropping",
  "keepOrDrop.block.others": "Other products",
  "keepOrDrop.field.revenue": "Product revenue",
  "keepOrDrop.field.variableCost": "Product variable cost",
  "keepOrDrop.field.avoidableFixedCost": "Avoidable fixed cost (gone if dropped)",
  "keepOrDrop.field.allocatedFixedCost": "Allocated common fixed cost (stays if dropped)",
  "keepOrDrop.field.alternativeIncome": "Income from the freed capacity (such as rent)",
  "keepOrDrop.field.otherProductsProfit": "Other products' operating profit",
  "keepOrDrop.sample": "Load teaching sample MA-11",
  "keepOrDrop.issue.invalid_decimal": "Enter a number of 0 or more with up to 2 decimals.",
  "keepOrDrop.issue.invalid_signed": "Enter a number with up to 2 decimals.",
  "keepOrDrop.issue.too_large": "Too large (at most 1,000,000,000,000).",
  "keepOrDrop.issue.too_small": "Too small (at least −1,000,000,000,000).",
  "keepOrDrop.incomplete": "Fill in all six fields; the result appears once valid.",
  "keepOrDrop.explain": "Ask AI to interpret this decision",
  "keepOrDrop.explainBlocked": "Correct the inputs to ask AI.",
  "keepOrDrop.results": "Product profit and decision",
  "keepOrDrop.productTable": "Product profit",
  "keepOrDrop.column.item": "Item",
  "keepOrDrop.column.amount": "Amount",
  "keepOrDrop.row.revenue": "Revenue",
  "keepOrDrop.row.revenueBasis": "The product's sales",
  "keepOrDrop.row.variableCost": "Variable cost",
  "keepOrDrop.row.variableCostBasis": "Disappears with the product",
  "keepOrDrop.row.contributionMargin": "Contribution margin",
  "keepOrDrop.row.contributionMarginBasis": "Revenue − variable cost",
  "keepOrDrop.row.avoidableFixedCost": "Avoidable fixed cost",
  "keepOrDrop.row.avoidableFixedCostBasis": "Saved if the product is dropped",
  "keepOrDrop.row.segmentMargin": "Segment margin",
  "keepOrDrop.row.segmentMarginBasis":
    "Contribution margin − avoidable fixed cost: lost if dropped",
  "keepOrDrop.row.allocatedFixedCost": "Allocated common fixed cost",
  "keepOrDrop.row.allocatedFixedCostBasis": "Still incurred after dropping",
  "keepOrDrop.row.operatingProfit": "Operating profit (full cost)",
  "keepOrDrop.row.operatingProfitBasis":
    "Includes the allocation still incurred after dropping; for contrast only",
  "keepOrDrop.decision": "Decision",
  "keepOrDrop.decision.keep": "Keep",
  "keepOrDrop.decision.drop": "Drop",
  "keepOrDrop.decision.indifferent": "Indifferent",
  "keepOrDrop.decisionNote.indifferent": "Company profit is the same either way.",
  "keepOrDrop.change": "Change in company profit on dropping {change}",
  "keepOrDrop.companyTable": "Company profit",
  "keepOrDrop.column.keep": "Keep",
  "keepOrDrop.column.drop": "Drop",
  "keepOrDrop.row.companyProfit": "Company operating profit",
  "keepOrDrop.principlesTitle": "Accounting principles",
  "keepOrDrop.principlesSegment":
    "Segment margin is what the product itself earns: its contribution margin less the fixed cost that goes with it. Dropping gives it up.",
  "keepOrDrop.principlesAvoidable":
    "Avoidable fixed cost disappears with the product; allocated common fixed cost is unavoidable and moves to the other products, so it does not affect the decision.",
  "keepOrDrop.principlesOpportunity":
    "Income the freed capacity could earn is an opportunity cost of keeping: dropping is better only when it exceeds the segment margin.",
} as const;

export const keepOrDropZh = {
  "keepOrDrop.title": "亏损产品是否停产",
  "keepOrDrop.description":
    "比较停产后失去的专属利润与省下、换来的收益；分摊进来的共同固定成本停产后照样发生。",
  "keepOrDrop.noJournal": "本页只计算，不读公司账簿，也不生成凭证。",
  "keepOrDrop.teachingTitle": "教学提示",
  "keepOrDrop.teaching": "停产影响 = 腾出产能的收益 − 专属利润；大于 0 才应停产。",
  "keepOrDrop.inputs": "输入",
  "keepOrDrop.assumptions":
    "假设：停产不影响其他产品的销量；可避免的专属固定成本停产后全部消失；共同固定成本总额不变；腾出产能的用途只有一种，收益已知。",
  "keepOrDrop.block.product": "该产品",
  "keepOrDrop.block.alternative": "停产后的替代用途",
  "keepOrDrop.block.others": "其余产品",
  "keepOrDrop.field.revenue": "该产品销售收入",
  "keepOrDrop.field.variableCost": "该产品变动成本总额",
  "keepOrDrop.field.avoidableFixedCost": "可避免的专属固定成本（停产后不再发生）",
  "keepOrDrop.field.allocatedFixedCost": "分摊的共同固定成本（停产后照样发生）",
  "keepOrDrop.field.alternativeIncome": "停产后腾出产能的收益（如出租）",
  "keepOrDrop.field.otherProductsProfit": "其余产品的营业利润",
  "keepOrDrop.sample": "载入教学样例 MA-11",
  "keepOrDrop.issue.invalid_decimal": "请输入不小于 0、最多 2 位小数的数字。",
  "keepOrDrop.issue.invalid_signed": "请输入最多 2 位小数的数字。",
  "keepOrDrop.issue.too_large": "超出上限（不超过 1,000,000,000,000）。",
  "keepOrDrop.issue.too_small": "低于下限（不低于 −1,000,000,000,000）。",
  "keepOrDrop.incomplete": "填好全部六项，结果随即显示。",
  "keepOrDrop.explain": "让 AI 解读这项决策",
  "keepOrDrop.explainBlocked": "改正输入后才能让 AI 解读。",
  "keepOrDrop.results": "产品损益与决定",
  "keepOrDrop.productTable": "产品损益",
  "keepOrDrop.column.item": "项目",
  "keepOrDrop.column.amount": "金额",
  "keepOrDrop.row.revenue": "销售收入",
  "keepOrDrop.row.revenueBasis": "该产品的销售额",
  "keepOrDrop.row.variableCost": "变动成本",
  "keepOrDrop.row.variableCostBasis": "随产品一起消失",
  "keepOrDrop.row.contributionMargin": "边际贡献",
  "keepOrDrop.row.contributionMarginBasis": "销售收入 − 变动成本",
  "keepOrDrop.row.avoidableFixedCost": "可避免的专属固定成本",
  "keepOrDrop.row.avoidableFixedCostBasis": "停产后可以省下",
  "keepOrDrop.row.segmentMargin": "专属利润",
  "keepOrDrop.row.segmentMarginBasis": "边际贡献 − 可避免的专属固定成本：停产后失去",
  "keepOrDrop.row.allocatedFixedCost": "分摊的共同固定成本",
  "keepOrDrop.row.allocatedFixedCostBasis": "停产后仍发生",
  "keepOrDrop.row.operatingProfit": "营业利润（完全成本）",
  "keepOrDrop.row.operatingProfitBasis": "含停产后仍发生的分摊，只作对照",
  "keepOrDrop.decision": "决定",
  "keepOrDrop.decision.keep": "继续生产",
  "keepOrDrop.decision.drop": "停产",
  "keepOrDrop.decision.indifferent": "无差别",
  "keepOrDrop.decisionNote.indifferent": "停产与否公司利润相同。",
  "keepOrDrop.change": "停产影响（停产后公司利润的变化）{change}",
  "keepOrDrop.companyTable": "公司利润",
  "keepOrDrop.column.keep": "继续生产",
  "keepOrDrop.column.drop": "停产",
  "keepOrDrop.row.companyProfit": "公司营业利润",
  "keepOrDrop.principlesTitle": "会计原理",
  "keepOrDrop.principlesSegment":
    "专属利润是产品自身赚到的钱：边际贡献减去随它发生的专属固定成本。停产就失去这部分。",
  "keepOrDrop.principlesAvoidable":
    "可避免的专属固定成本随产品消失；分摊的共同固定成本不可避免，停产后转由其余产品承担，不影响决定。",
  "keepOrDrop.principlesOpportunity":
    "腾出产能可获得的收益是继续生产的机会成本：只有它超过专属利润时，停产才更好。",
} as const satisfies Record<keyof typeof keepOrDropEn, string>;

export type KeepOrDropKey = keyof typeof keepOrDropEn;
export type KeepOrDropText = PageText<KeepOrDropKey>;

/** The page's text function: its own keys, else the shared label. */
export const keepOrDropText = (language: Language): KeepOrDropText =>
  pageText({ zh: keepOrDropZh, en: keepOrDropEn }, language);
