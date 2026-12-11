// FAMA-07 (D863): the standard cost variance page's text, downloaded with its lazy chunk. The entry
// adds only the navigation label `shell.variance`.
import { formatDecimal } from "../decimal-format.ts";
import { type Language, label } from "../ui/labels.ts";

export const varianceEn = {
  "variance.title": "Standard cost variances",
  "variance.description":
    "Materials price and quantity, labour rate and efficiency variances of one product, and the entry that records them. Nothing is saved here.",
  "variance.teachingTitle": "Teaching note",
  "variance.teaching":
    "Standard quantity = units × standard usage. Quantity variance = (actual − standard quantity) × standard price; price variance = actual cost − standard cost − quantity variance. Labour works the same with hours and rates. Positive is unfavourable, negative favourable.",
  "variance.card": "Standard cost card (per unit)",
  "variance.actuals": "Actuals",
  "variance.units": "Units produced",
  "variance.date": "Entry date",
  "variance.standardQuantity": "Standard materials quantity",
  "variance.standardPrice": "Standard materials price",
  "variance.standardHours": "Standard labour hours",
  "variance.standardRate": "Standard wage rate",
  "variance.actualQuantity": "Actual materials quantity",
  "variance.actualPrice": "Actual materials price",
  "variance.actualHours": "Actual labour hours",
  "variance.actualRate": "Actual wage rate",
  "variance.invalidInput": "Enter a number > 0 with up to 4 decimals.",
  "variance.calculate": "Calculate",
  "variance.calculating": "Calculating…",
  "variance.sample": "Load textbook example MA-2",
  "variance.result": "Variances",
  "variance.kind": "Variance",
  "variance.amount": "Amount",
  "variance.verdict": "Assessment",
  "variance.totals": "Standard cost {standard}, actual cost {actual} {currency}.",
  "variance.materialsPrice": "Materials price variance",
  "variance.materialsQuantity": "Materials quantity variance",
  "variance.labourRate": "Labour rate variance",
  "variance.labourEfficiency": "Labour efficiency variance",
  "variance.verdict.favourable": "Favourable",
  "variance.verdict.unfavourable": "Unfavourable",
  "variance.verdict.even": "Even",
  "variance.roundingNote": " (judged before rounding)",
  "variance.accounts": "Accounts for the entry",
  "variance.accountsHint":
    "Only active accounts that allow manual entries are listed. The entry is checked like any journal preview and filled into Journals unsaved; you review and post it there.",
  "variance.productionCost": "Production cost",
  "variance.materials": "Raw materials",
  "variance.wages": "Wages payable",
  "variance.choose": "Choose an account",
  "variance.search": "Type a code or name",
  "variance.searching": "Reading accounts…",
  "variance.loadMore": "Load more accounts",
  "variance.noMatch": "No match among the accounts read so far.",
  "variance.fill": "Fill into journal (not saved)",
  "variance.filling": "Checking…",
  "variance.accountsFailed": "The account list could not be loaded.",
  "variance.notPosted": "The entry cannot be filled in:",
  "variance.rule.units_not_positive": "{field}: enter a whole number of at least 1.",
  "variance.rule.input_not_positive": "{field}: must be greater than 0.",
  "variance.rule.too_many_decimals": "{field}: up to 4 decimals.",
  "variance.rule.input_too_large": "{field}: too large.",
  "variance.rule.amount_too_large": "An amount is too large to record.",
  "variance.rule.rounds_to_zero":
    "A cost rounds to 0 at the company's decimal places, so there is no entry to record.",
  "variance.rule.duplicate_account": "{field}: the seven accounts must all differ.",
  "variance.journal.account": "{field}: the account does not exist or is inactive.",
  "variance.journal.manual": "{field}: the account does not allow manual entries.",
  "variance.journal.dimensions":
    "{field}: the account requires a dimension; post it from Journals.",
  "variance.journal.period": "The entry date's period is missing or closed.",
  "variance.journal.money": "The entry's total is too large to record.",
  "variance.journal.balance": "The entry does not balance.",
  "variance.journal.other": "{field}: the journal preview rejected it ({rule}).",
} as const;

export const varianceZh = {
  "variance.title": "标准成本差异",
  "variance.description":
    "单个产品的材料价格、数量差异与人工工资率、效率差异，以及记录差异的分录。本页不保存任何数据。",
  "variance.teachingTitle": "教学说明",
  "variance.teaching":
    "标准数量 = 产量 × 单位标准用量；数量差异 =（实际数量 − 标准数量）× 标准价格；价格差异 = 实际成本 − 标准成本 − 数量差异。人工用工时与工资率同理。正数为不利差异，负数为有利差异。",
  "variance.card": "标准成本卡（单位产品）",
  "variance.actuals": "实际数",
  "variance.units": "产量",
  "variance.date": "凭证日期",
  "variance.standardQuantity": "单位标准材料用量",
  "variance.standardPrice": "材料标准价格",
  "variance.standardHours": "单位标准工时",
  "variance.standardRate": "标准工资率",
  "variance.actualQuantity": "实际材料用量",
  "variance.actualPrice": "材料实际价格",
  "variance.actualHours": "实际工时",
  "variance.actualRate": "实际工资率",
  "variance.invalidInput": "请输入大于 0、至多 4 位小数的数字。",
  "variance.calculate": "计算",
  "variance.calculating": "正在计算…",
  "variance.sample": "载入教材例题 MA-2",
  "variance.result": "差异",
  "variance.kind": "差异项目",
  "variance.amount": "金额",
  "variance.verdict": "判定",
  "variance.totals": "标准成本 {standard}，实际成本 {actual} {currency}。",
  "variance.materialsPrice": "材料价格差异",
  "variance.materialsQuantity": "材料数量差异",
  "variance.labourRate": "人工工资率差异",
  "variance.labourEfficiency": "人工效率差异",
  "variance.verdict.favourable": "有利",
  "variance.verdict.unfavourable": "不利",
  "variance.verdict.even": "持平",
  "variance.roundingNote": "（按未舍入差异判定）",
  "variance.accounts": "分录科目",
  "variance.accountsHint":
    "只列启用、可手工记账的科目。分录按凭证预览的同一套规则检查后填入凭证页，不保存；在凭证页核对后再过账。",
  "variance.productionCost": "生产成本",
  "variance.materials": "原材料",
  "variance.wages": "应付职工薪酬",
  "variance.choose": "请选择科目",
  "variance.search": "输入科目代码或名称",
  "variance.searching": "正在读取科目…",
  "variance.loadMore": "加载更多科目",
  "variance.noMatch": "已读取的科目中没有匹配项。",
  "variance.fill": "填入凭证（不保存）",
  "variance.filling": "正在检查…",
  "variance.accountsFailed": "科目列表未能加载。",
  "variance.notPosted": "分录未能填入：",
  "variance.rule.units_not_positive": "{field}：请输入不小于 1 的整数。",
  "variance.rule.input_not_positive": "{field}：必须大于 0。",
  "variance.rule.too_many_decimals": "{field}：至多 4 位小数。",
  "variance.rule.input_too_large": "{field}：超出上限。",
  "variance.rule.amount_too_large": "有金额超出可记录的上限。",
  "variance.rule.rounds_to_zero": "有成本按公司小数位舍入后为 0，没有可记录的分录。",
  "variance.rule.duplicate_account": "{field}：7 个科目须两两不同。",
  "variance.journal.account": "{field}：科目不存在或已停用。",
  "variance.journal.manual": "{field}：该科目不允许手工记账。",
  "variance.journal.dimensions": "{field}：该科目要求维度，请在凭证页录入。",
  "variance.journal.period": "凭证日期所在期间不存在或已关闭。",
  "variance.journal.money": "分录合计超出可记录的上限。",
  "variance.journal.balance": "分录借贷不平。",
  "variance.journal.other": "{field}：凭证预览未通过（{rule}）。",
} as const satisfies Record<keyof typeof varianceEn, string>;

export type VarianceKey = keyof typeof varianceEn;
/** Shared labels this page shows as they are. */
type SharedKey = "master.loading" | "master.retry" | "master.error";
type Params = Readonly<Record<string, string | number>>;
export type VarianceText = (key: VarianceKey | SharedKey, params?: Params) => string;

const resources = { zh: varianceZh, en: varianceEn } as const;
const fill = (text: string, params: Params) =>
  text.replace(/\{([^{}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`));
const isVarianceKey = (key: string): key is VarianceKey => key in varianceEn;

/** The page's text function: its own keys, else the shared label. */
export function varianceText(language: Language): VarianceText {
  return (key, params = {}) =>
    isVarianceKey(key) ? fill(resources[language][key], params) : label(language, key);
}

/** A signed result decimal grouped by language, with a true minus sign: "-1050.00" → "−1,050.00". */
export function signedDecimal(value: string, language: Language): string {
  const negative = value.startsWith("-");
  const grouped = formatDecimal(negative ? value.slice(1) : value, language);
  return negative ? `\u2212${grouped}` : grouped;
}
