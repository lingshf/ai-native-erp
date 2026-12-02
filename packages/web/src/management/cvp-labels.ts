// FAMA-03 (D857): the cost-volume-profit page's text, downloaded with its lazy chunk. The entry
// adds only the navigation labels `shell.nav.management` and `shell.cvp`.
import { type Language, label } from "../ui/labels.ts";

export const cvpEn = {
  "cvp.title": "Cost-volume-profit",
  "cvp.description":
    "Break-even point, target volume, margin of safety, operating leverage and sensitivity of one product. Nothing is saved.",
  "cvp.teachingTitle": "Teaching note",
  "cvp.teaching":
    "Unit contribution = price − unit variable cost. Break-even volume = fixed costs ÷ unit contribution; target volume = (fixed costs + target profit) ÷ unit contribution. Margin of safety = actual volume − break-even volume; operating leverage = contribution ÷ profit.",
  "cvp.inputs": "Inputs",
  "cvp.price": "Price",
  "cvp.unitVariableCost": "Unit variable cost",
  "cvp.fixedCost": "Fixed costs",
  "cvp.targetProfit": "Target profit",
  "cvp.actualVolume": "Actual volume",
  "cvp.calculate": "Calculate",
  "cvp.calculating": "Calculating…",
  "cvp.sample": "Load teaching sample MA-1",
  "cvp.invalidInput": "Enter a number ≥ 0 with up to 6 decimals.",
  "cvp.actuals": "Take this month's actuals",
  "cvp.actualsHint":
    "Volume and revenue from posted sales invoices less returns, unit cost from inventory issues, fixed costs from the expense accounts you tick. Read only.",
  "cvp.month": "Month",
  "cvp.product": "Product",
  "cvp.expenseAccounts": "Fixed cost accounts",
  "cvp.fetch": "Fill inputs from actuals",
  "cvp.fetching": "Reading…",
  "cvp.filled":
    "Filled from {product} in {month}: {volume} units, revenue {revenue}, cost {cost} {currency}.",
  "cvp.result": "Result",
  "cvp.metric": "Measure",
  "cvp.value": "Value",
  "cvp.unitContribution": "Unit contribution",
  "cvp.contributionRatio": "Contribution ratio (%)",
  "cvp.breakEvenVolume": "Break-even volume",
  "cvp.breakEvenSales": "Break-even sales",
  "cvp.targetVolume": "Target volume",
  "cvp.targetSales": "Target sales",
  "cvp.actualSales": "Actual sales",
  "cvp.actualContribution": "Contribution",
  "cvp.actualProfit": "Profit",
  "cvp.marginVolume": "Margin of safety (volume)",
  "cvp.marginSales": "Margin of safety (sales)",
  "cvp.marginRatio": "Margin of safety ratio (%)",
  "cvp.operatingLeverage": "Operating leverage",
  "cvp.none": "—",
  "cvp.sensitivity": "Sensitivity: each factor +10%",
  "cvp.factor": "Factor",
  "cvp.profit": "Profit",
  "cvp.coefficient": "Sensitivity coefficient",
  "cvp.noBreakEven": "No break-even point",
  "cvp.issue.contribution_zero":
    "Price equals unit variable cost: unit contribution is 0, so each sale adds no profit and nothing is left to cover fixed costs.",
  "cvp.issue.contribution_negative":
    "Price is below unit variable cost: unit contribution is negative, so each unit sold loses money and cannot cover fixed costs.",
  "cvp.issue.invalid_decimal": "{field}: not a valid number.",
  "cvp.issue.not_expense_account": "Account {field} is not an expense account, or is listed twice.",
  "cvp.issue.no_sales": "This product has no net sales in the month.",
  "cvp.issue.foreign_currency_sales":
    "This product was sold in another currency in the month; actuals cover the company currency only.",
  "cvp.moreProducts": "Load more products",
  "cvp.moreAccounts": "Load more accounts",
  "cvp.listFailed": "The rest of this list could not be loaded; what is shown can still be used.",
  "cvp.explain": "AI interpret this result",
} as const;

export const cvpZh = {
  "cvp.title": "本量利分析",
  "cvp.description": "单个商品的保本点、目标销量、安全边际、经营杠杆与敏感性。不保存任何数据。",
  "cvp.teachingTitle": "教学说明",
  "cvp.teaching":
    "单位边际贡献 = 单价 − 单位变动成本；保本销量 = 固定成本 ÷ 单位边际贡献；目标利润销量 = （固定成本 + 目标利润）÷ 单位边际贡献；安全边际 = 实际销量 − 保本销量；经营杠杆系数 = 边际贡献 ÷ 利润。",
  "cvp.inputs": "输入",
  "cvp.price": "单价",
  "cvp.unitVariableCost": "单位变动成本",
  "cvp.fixedCost": "固定成本",
  "cvp.targetProfit": "目标利润",
  "cvp.actualVolume": "实际销量",
  "cvp.calculate": "计算",
  "cvp.calculating": "正在计算…",
  "cvp.sample": "载入教学样例 MA-1",
  "cvp.invalidInput": "请输入不小于 0、至多 6 位小数的数字。",
  "cvp.actuals": "从本月实际取数",
  "cvp.actualsHint":
    "销量与收入取已过账销售发票减退货，单位成本取库存出库成本，固定成本取你勾选的费用科目本月发生额。只读。",
  "cvp.month": "月份",
  "cvp.product": "商品",
  "cvp.expenseAccounts": "固定成本科目",
  "cvp.fetch": "按实际数填入",
  "cvp.fetching": "正在读取…",
  "cvp.filled":
    "已按 {product} {month} 的实际数填入：销量 {volume}，收入 {revenue}，成本 {cost} {currency}。",
  "cvp.result": "计算结果",
  "cvp.metric": "指标",
  "cvp.value": "数值",
  "cvp.unitContribution": "单位边际贡献",
  "cvp.contributionRatio": "边际贡献率（%）",
  "cvp.breakEvenVolume": "保本销量",
  "cvp.breakEvenSales": "保本销售额",
  "cvp.targetVolume": "目标利润销量",
  "cvp.targetSales": "目标利润销售额",
  "cvp.actualSales": "实际销售额",
  "cvp.actualContribution": "边际贡献",
  "cvp.actualProfit": "利润",
  "cvp.marginVolume": "安全边际量",
  "cvp.marginSales": "安全边际额",
  "cvp.marginRatio": "安全边际率（%）",
  "cvp.operatingLeverage": "经营杠杆系数",
  "cvp.none": "—",
  "cvp.sensitivity": "敏感性：各因素单独 +10%",
  "cvp.factor": "因素",
  "cvp.profit": "利润",
  "cvp.coefficient": "敏感系数",
  "cvp.noBreakEven": "无保本点",
  "cvp.issue.contribution_zero":
    "单价等于单位变动成本：单位边际贡献为 0，每多卖一件既不增加也不减少利润，没有边际贡献来弥补固定成本。",
  "cvp.issue.contribution_negative":
    "单价低于单位变动成本：单位边际贡献为负，每多卖一件都在亏钱，无法弥补固定成本。",
  "cvp.issue.invalid_decimal": "{field}：不是有效数字。",
  "cvp.issue.not_expense_account": "科目 {field} 不是费用科目，或重复选择。",
  "cvp.issue.no_sales": "该商品本月没有净销售。",
  "cvp.issue.foreign_currency_sales": "该商品本月有外币销售；实际取数只支持本位币。",
  "cvp.moreProducts": "加载更多商品",
  "cvp.moreAccounts": "加载更多科目",
  "cvp.listFailed": "列表其余部分未能加载；已列出的仍可使用。",
  "cvp.explain": "让 AI 解读这个结果",
} as const satisfies Record<keyof typeof cvpEn, string>;

export type CvpKey = keyof typeof cvpEn;
/** Shared labels this page shows as they are. */
type SharedKey = "master.loading" | "master.retry" | "master.error";
type Params = Readonly<Record<string, string | number>>;
export type CvpText = (key: CvpKey | SharedKey, params?: Params) => string;

const resources = { zh: cvpZh, en: cvpEn } as const;
const fill = (text: string, params: Params) =>
  text.replace(/\{([^{}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`));
const isCvpKey = (key: string): key is CvpKey => key in cvpEn;

/** The page's text function: its own keys, else the shared label. */
export function cvpText(language: Language): CvpText {
  return (key, params = {}) =>
    isCvpKey(key) ? fill(resources[language][key], params) : label(language, key);
}

/** Whether two input decimals are the same number ("36" and "36.00" are). */
export function sameDecimal(a: string, b: string): boolean {
  const canonical = (value: string) => value.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
  return canonical(a) === canonical(b);
}

/** A result decimal grouped by language; the sign and fraction are kept as written. */
export function cvpNumber(value: string, language: Language): string {
  const negative = value.startsWith("-");
  const [integer = "0", fraction] = (negative ? value.slice(1) : value).split(".");
  const grouped = new Intl.NumberFormat(language).format(BigInt(integer));
  return `${negative ? "−" : ""}${grouped}${fraction === undefined ? "" : `.${fraction}`}`;
}
