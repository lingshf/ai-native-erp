// FAMA-15 (D923, D933): the activity-based costing page's text, downloaded with its lazy chunk. The
// entry adds only the navigation label `shell.activityCosting`.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "./page-text.ts";

export const activityCostingEn = {
  "activityCosting.title": "Activity-based costing",
  "activityCosting.description":
    "Overhead allocated by each activity's cost driver, compared with one plant-wide rate per direct labor hour.",
  "activityCosting.noJournal": "This page only calculates; it creates no journal.",
  "activityCosting.method":
    "Activity-based costing allocates each activity by its own driver; the traditional method allocates all overhead at one rate per direct labor hour.",
  "activityCosting.teachingTitle": "Teaching note",
  "activityCosting.teaching":
    "Activity rate = activity cost ÷ total driver quantity. A product's overhead = Σ rate × its driver quantity; unit cost = unit direct cost + overhead ÷ units. Traditional rate = total overhead ÷ total direct labor hours.",
  "activityCosting.principlesTitle": "Accounting principles",
  "activityCosting.principles":
    "Setups and inspections are consumed per batch, not per labor hour. A small custom product uses few labor hours but many setups and inspections, so one labor-hour rate spreads those costs onto the high-volume product: the custom product is undercosted and the standard one overcosted.",
  "activityCosting.inputs": "Inputs",
  "activityCosting.sample": "Load teaching sample MA-7",
  "activityCosting.incomplete":
    "Fill in every product and activity; the results appear as soon as they are valid.",
  "activityCosting.productsTable": "Products",
  "activityCosting.activitiesTable": "Activities",
  "activityCosting.productName": "Product",
  "activityCosting.units": "Units",
  "activityCosting.unitDirectCost": "Unit direct cost",
  "activityCosting.laborHours": "Direct labor hours",
  "activityCosting.activityName": "Activity",
  "activityCosting.cost": "Activity cost",
  "activityCosting.driver": "Cost driver",
  "activityCosting.usageOf": "Driver quantity of {product}",
  "activityCosting.productN": "Product {row}",
  "activityCosting.activityN": "Activity {row}",
  "activityCosting.fieldOf": "{row}: {field}",
  "activityCosting.addProduct": "Add a product",
  "activityCosting.addActivity": "Add an activity",
  "activityCosting.remove": "Remove {row}",
  "activityCosting.actions": "Actions",
  "activityCosting.maxRows": "At most 10 rows.",
  "activityCosting.issue.invalid_name": "Enter a name of 1 to 40 characters.",
  "activityCosting.issue.invalid_decimal":
    "Enter a number ≥ 0 (amounts up to 2 decimals, quantities up to 6).",
  "activityCosting.issue.too_large":
    "Too large (amounts ≤ 1,000,000,000,000; quantities ≤ 1,000,000,000).",
  "activityCosting.issue.not_positive": "Must be greater than 0.",
  "activityCosting.issue.duplicate_name": "This name is already used in the table.",
  "activityCosting.issue.zero_driver_total":
    "The driver quantities of this activity add up to 0; it cannot be allocated.",
  "activityCosting.issue.usage_mismatch": "Give one driver quantity per product.",
  "activityCosting.issue.products_out_of_range": "Enter 1 to 10 products.",
  "activityCosting.issue.activities_out_of_range": "Enter 1 to 10 activities.",
  "activityCosting.results": "Results",
  "activityCosting.ratesTable": "Activity rates",
  "activityCosting.rate": "Rate",
  "activityCosting.traditionalRate": "Traditional rate per labor hour",
  "activityCosting.compareTable": "Unit cost by method",
  "activityCosting.abcOverhead": "ABC overhead",
  "activityCosting.abcUnitOverhead": "ABC unit overhead",
  "activityCosting.abcUnitCost": "ABC unit cost",
  "activityCosting.overhead": "Traditional overhead",
  "activityCosting.unitOverhead": "Traditional unit overhead",
  "activityCosting.unitCost": "Traditional unit cost",
  "activityCosting.difference": "Difference (ABC − traditional)",
  "activityCosting.verdict": "Traditional method",
  "activityCosting.verdict.undercosted": "Undercosted",
  "activityCosting.verdict.overcosted": "Overcosted",
  "activityCosting.verdict.even": "Even",
  "activityCosting.notApplicable": "N/A (total direct labor hours is 0)",
  "activityCosting.rounding": "Each row is rounded on its own; totals use the unrounded values.",
  "activityCosting.explain": "Ask AI to interpret this comparison",
  "activityCosting.explainBlocked": "Correct the inputs to ask AI.",
} as const;

export const activityCostingZh = {
  "activityCosting.title": "作业成本法",
  "activityCosting.description":
    "按各作业的成本动因分配制造费用，并与按直接人工工时的全厂分配率对照。",
  "activityCosting.noJournal": "本页只计算，不生成凭证。",
  "activityCosting.method": "作业成本法按各作业的动因分配，传统法按直接人工工时一个分配率。",
  "activityCosting.teachingTitle": "教学提示",
  "activityCosting.teaching":
    "作业分配率 = 作业成本 ÷ 动因量合计。产品制造费用 = Σ 分配率 × 该产品动因量；单位成本 = 单位直接成本 + 制造费用 ÷ 产量。传统法分配率 = 制造费用合计 ÷ 直接人工工时合计。",
  "activityCosting.principlesTitle": "会计原理",
  "activityCosting.principles":
    "生产准备、质量检验按批次耗用，不随人工工时变化。小批量定制产品工时少、准备与检验次数多，按工时一个分配率会把这些成本摊给大批量产品：定制产品被传统法低估，标准产品被高估。",
  "activityCosting.inputs": "输入",
  "activityCosting.sample": "载入教学样例 MA-7",
  "activityCosting.incomplete": "填好每个产品与作业后，结果立即显示。",
  "activityCosting.productsTable": "产品",
  "activityCosting.activitiesTable": "作业",
  "activityCosting.productName": "产品",
  "activityCosting.units": "产量",
  "activityCosting.unitDirectCost": "单位直接成本",
  "activityCosting.laborHours": "直接人工工时",
  "activityCosting.activityName": "作业",
  "activityCosting.cost": "作业成本",
  "activityCosting.driver": "成本动因",
  "activityCosting.usageOf": "{product}动因量",
  "activityCosting.productN": "产品 {row}",
  "activityCosting.activityN": "作业 {row}",
  "activityCosting.fieldOf": "{row}：{field}",
  "activityCosting.addProduct": "加产品",
  "activityCosting.addActivity": "加作业",
  "activityCosting.remove": "删除{row}",
  "activityCosting.actions": "操作",
  "activityCosting.maxRows": "最多 10 行。",
  "activityCosting.issue.invalid_name": "请输入 1–40 字的名称。",
  "activityCosting.issue.invalid_decimal": "请输入 ≥ 0 的数（金额最多 2 位小数，数量最多 6 位）。",
  "activityCosting.issue.too_large": "超过上限（金额 ≤ 1,000,000,000,000，数量 ≤ 1,000,000,000）。",
  "activityCosting.issue.not_positive": "必须大于 0。",
  "activityCosting.issue.duplicate_name": "表内已有同名的行。",
  "activityCosting.issue.zero_driver_total": "该作业的动因量合计为 0，无法分配。",
  "activityCosting.issue.usage_mismatch": "每个产品需要一个动因量。",
  "activityCosting.issue.products_out_of_range": "产品需 1–10 行。",
  "activityCosting.issue.activities_out_of_range": "作业需 1–10 行。",
  "activityCosting.results": "结果",
  "activityCosting.ratesTable": "作业分配率",
  "activityCosting.rate": "分配率",
  "activityCosting.traditionalRate": "传统法全厂分配率（每工时）",
  "activityCosting.compareTable": "两种方法的单位成本",
  "activityCosting.abcOverhead": "作业成本法分配",
  "activityCosting.abcUnitOverhead": "作业成本法单位制造费用",
  "activityCosting.abcUnitCost": "作业成本法单位成本",
  "activityCosting.overhead": "传统法分配",
  "activityCosting.unitOverhead": "传统法单位制造费用",
  "activityCosting.unitCost": "传统法单位成本",
  "activityCosting.difference": "差额（作业成本法 − 传统法）",
  "activityCosting.verdict": "判定",
  "activityCosting.verdict.undercosted": "传统法低估",
  "activityCosting.verdict.overcosted": "传统法高估",
  "activityCosting.verdict.even": "持平",
  "activityCosting.notApplicable": "不适用（直接人工工时合计为 0）",
  "activityCosting.rounding": "各行四舍五入，合计按未舍入值计算。",
  "activityCosting.explain": "让 AI 解读这组对照",
  "activityCosting.explainBlocked": "改正输入后才能让 AI 解读。",
} as const satisfies Record<keyof typeof activityCostingEn, string>;

export type ActivityCostingKey = keyof typeof activityCostingEn;
export type ActivityCostingText = PageText<ActivityCostingKey>;

/** The page's text function: its own keys, else the shared label. */
export const activityCostingText = (language: Language): ActivityCostingText =>
  pageText({ zh: activityCostingZh, en: activityCostingEn }, language);
