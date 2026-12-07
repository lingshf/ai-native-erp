// FAMA-24 (D993): the product mix page's text, downloaded with its lazy chunk. The entry adds only
// the navigation label `shell.productMix`.
import { type PageText, pageText } from "./page-text.ts";
import type { Language } from "../ui/labels.ts";

export const productMixEn = {
  "productMix.title": "Product mix under a constrained resource",
  "productMix.description":
    "When a resource is scarce, first make the products that earn the most contribution per hour of it.",
  "productMix.noJournal":
    "This page only calculates; it reads nothing from the books or the stock ledger and creates no journal.",
  "productMix.assumptions":
    "Assumptions: one constrained resource, measured in hours; output is in whole units and never exceeds demand; fixed costs do not change with the mix.",
  "productMix.teachingTitle": "Teaching note",
  "productMix.teaching":
    "Contribution per hour = (price − unit variable cost) ÷ hours one unit takes. Rank the products by it and give each, in turn, as many whole units as demand and the hours left allow.",
  "productMix.inputs": "Inputs",
  "productMix.sample": "Load teaching sample MA-12",
  "productMix.capacity": "Hours of the constrained resource available",
  "productMix.fixedCosts": "Fixed costs",
  "productMix.products": "Products",
  "productMix.label": "Product",
  "productMix.unitPrice": "Unit price",
  "productMix.unitVariableCost": "Unit variable cost",
  "productMix.resourcePerUnit": "Constrained resource one unit takes (hours)",
  "productMix.maxDemand": "Maximum demand (units)",
  "productMix.actions": "Actions",
  "productMix.rowN": "product {row}",
  "productMix.fieldOf": "{row}: {field}",
  "productMix.addRow": "Add a product",
  "productMix.remove": "Remove",
  "productMix.removeRow": "Remove {row}",
  "productMix.maxRows": "At most 8 products.",
  "productMix.issue.invalid_label": "Enter a name of 1 to 40 characters that is not only spaces.",
  "productMix.issue.invalid_decimal": "Enter a number of 0 or more with up to 2 decimals.",
  "productMix.issue.invalid_integer": "Enter a whole number of 0 or more.",
  "productMix.issue.too_large": "Too large (at most {limit}).",
  "productMix.issue.too_small": "Enter a number greater than 0.",
  "productMix.issue.products_out_of_range": "Enter 1 to 8 products.",
  "productMix.incomplete": "Fill in every field; the result appears once valid.",
  "productMix.results": "Ranking, production plan, profit and contrast",
  "productMix.rankingTable": "Ranking by contribution per hour",
  "productMix.unitContribution": "Unit contribution",
  "productMix.contributionPerHour": "Contribution per hour",
  "productMix.rank": "Rank",
  "productMix.notRanked": "Not ranked",
  "productMix.planTable": "Production plan",
  "productMix.quantity": "Units",
  "productMix.hoursUsed": "Hours used",
  "productMix.contribution": "Contribution",
  "productMix.demand": "Demand",
  "productMix.demandMet": "Demand met",
  "productMix.demandUnmet": "Demand not met",
  "productMix.notProduced": "Not produced: unit contribution is not positive",
  "productMix.profit": "Profit",
  "productMix.totalContribution": "Total contribution",
  "productMix.idleHours": "Idle hours",
  "productMix.nextPerHour": "Next product's contribution per hour (approximate)",
  "productMix.extraHour": "What one more hour actually adds",
  "productMix.allMet":
    "Every product with a positive contribution has its demand met; one more hour adds no contribution.",
  "productMix.noneRanked":
    "No product has a positive unit contribution, so none is ranked or produced; one more hour adds no contribution.",
  "productMix.notPositive": "Products whose unit contribution is not positive are not produced.",
  "productMix.extraHourZero": "One more hour is not enough to make one more unit.",
  "productMix.contrast": "Contrast: ranked by unit contribution",
  "productMix.contrastLine":
    "Ranked by unit contribution: profit {byUnit}; ranked by contribution per hour: profit {byHour}",
  "productMix.contrastUnits": "Units ranked by unit contribution: {units}",
  "productMix.difference": "Difference",
  "productMix.notOptimal":
    "With whole units, ranking by the resource is not always optimal: when the hours left cannot fit the next unit, the contrast can do better.",
  "productMix.principlesTitle": "Accounting principles",
  "productMix.principlesResource":
    "When one resource limits output, what matters is the contribution each hour of it earns, not each unit: a product with a lower unit contribution can earn more per hour.",
  "productMix.principlesFixed":
    "Fixed costs are the same whatever the mix, so they lower the profit but never change the ranking.",
  "productMix.principlesWhole":
    "The ranking assumes output can be split. With whole units it is only an approximation: with 3 hours, A (6.00, 2 hours) ranks first, yet B alone (8.00, 3 hours) earns 2.00 more.",
  "productMix.explain": "Ask AI to interpret this product mix",
  "productMix.explainBlocked": "Correct the inputs to ask AI.",
} as const;

export const productMixZh = {
  "productMix.title": "限制资源下的产品组合",
  "productMix.description": "资源有限时，优先生产每小时约束资源赚得边际贡献最多的产品。",
  "productMix.noJournal": "本页只计算，不读公司账簿与库存台账，也不生成凭证。",
  "productMix.assumptions":
    "假设：只有一种约束资源，以小时计；产量取整数且不超过最大需求量；固定成本不随产品组合变化。",
  "productMix.teachingTitle": "教学提示",
  "productMix.teaching":
    "单位资源边际贡献 =（单价 − 单位变动成本）÷ 单位产品耗用的资源。按它从高到低排序，依次在需求与剩余产能允许的范围内生产整数件。",
  "productMix.inputs": "输入",
  "productMix.sample": "载入教学样例 MA-12",
  "productMix.capacity": "可用约束资源（小时）",
  "productMix.fixedCosts": "固定成本",
  "productMix.products": "产品",
  "productMix.label": "产品名称",
  "productMix.unitPrice": "单价",
  "productMix.unitVariableCost": "单位变动成本",
  "productMix.resourcePerUnit": "单位产品耗用约束资源（小时）",
  "productMix.maxDemand": "最大需求量（件）",
  "productMix.actions": "操作",
  "productMix.rowN": "第 {row} 个产品",
  "productMix.fieldOf": "{row}：{field}",
  "productMix.addRow": "加一个产品",
  "productMix.remove": "删除",
  "productMix.removeRow": "删除{row}",
  "productMix.maxRows": "最多 8 个产品。",
  "productMix.issue.invalid_label": "名称填 1–40 个字，不能全是空格。",
  "productMix.issue.invalid_decimal": "请输入不小于 0、最多 2 位小数的数字。",
  "productMix.issue.invalid_integer": "请输入不小于 0 的整数。",
  "productMix.issue.too_large": "超出上限（不超过 {limit}）。",
  "productMix.issue.too_small": "请输入大于 0 的数字。",
  "productMix.issue.products_out_of_range": "请填 1–8 个产品。",
  "productMix.incomplete": "填好每个字段，结果随即显示。",
  "productMix.results": "排序、生产计划、利润与对照",
  "productMix.rankingTable": "按单位资源边际贡献排序",
  "productMix.unitContribution": "单位边际贡献",
  "productMix.contributionPerHour": "单位资源边际贡献（每小时）",
  "productMix.rank": "名次",
  "productMix.notRanked": "不排序",
  "productMix.planTable": "生产计划",
  "productMix.quantity": "产量（件）",
  "productMix.hoursUsed": "用时（小时）",
  "productMix.contribution": "边际贡献",
  "productMix.demand": "需求",
  "productMix.demandMet": "需求已满足",
  "productMix.demandUnmet": "需求未满足",
  "productMix.notProduced": "不生产：单位边际贡献不为正",
  "productMix.profit": "利润",
  "productMix.totalContribution": "总边际贡献",
  "productMix.idleHours": "闲置产能（小时）",
  "productMix.nextPerHour": "下一产品每小时边际贡献（近似）",
  "productMix.extraHour": "多一小时实际增加",
  "productMix.allMet": "正边际贡献的产品需求已全部满足，再多一小时不增加边际贡献。",
  "productMix.noneRanked": "没有单位边际贡献为正的产品，不排序、不生产，再多一小时不增加边际贡献。",
  "productMix.notPositive": "单位边际贡献不为正的产品不生产。",
  "productMix.extraHourZero": "多出的一小时不够再生产一件。",
  "productMix.contrast": "对照：按单位边际贡献排序",
  "productMix.contrastLine":
    "按单位边际贡献排序：利润 {byUnit}；按单位资源边际贡献排序：利润 {byHour}",
  "productMix.contrastUnits": "按单位边际贡献排序的产量：{units}",
  "productMix.difference": "差额",
  "productMix.notOptimal":
    "整数产量下按资源排序不一定最优，剩余产能放不下下一件时，对照方案可能更好。",
  "productMix.principlesTitle": "会计原理",
  "productMix.principlesResource":
    "一种资源限制产量时，要看每小时资源赚多少边际贡献，而不是每件赚多少：单位边际贡献较低的产品，每小时可能赚得更多。",
  "productMix.principlesFixed": "固定成本不随产品组合变化，只降低利润，不改变排序。",
  "productMix.principlesWhole":
    "排序法假设产量可以取小数；产量取整数时它只是近似：产能 3 小时，A（6.00，耗 2 小时）排第一，但只生产 B（8.00，耗 3 小时）多赚 2.00。",
  "productMix.explain": "让 AI 解读产品组合",
  "productMix.explainBlocked": "改正输入后才能让 AI 解读。",
} as const satisfies Record<keyof typeof productMixEn, string>;

export type ProductMixKey = keyof typeof productMixEn;
export type ProductMixText = PageText<ProductMixKey>;

/** The page's text function: its own keys, else the shared label. */
export const productMixText = (language: Language): ProductMixText =>
  pageText({ zh: productMixZh, en: productMixEn }, language);
