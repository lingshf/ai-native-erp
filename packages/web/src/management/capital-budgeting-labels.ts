// FAMA-13 (D904): the capital budgeting page's text, downloaded with its lazy chunk. The entry adds
// only the navigation label `shell.capitalBudgeting`.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "./page-text.ts";

export const capitalBudgetingEn = {
  "capitalBudgeting.title": "Capital budgeting",
  "capitalBudgeting.description":
    "Payback, discounted payback, net present value, profitability index and internal rate of return of one investment, from its year-end net cash flows.",
  "capitalBudgeting.noJournal": "This page only calculates; it creates no journal.",
  "capitalBudgeting.teachingTitle": "Teaching note",
  "capitalBudgeting.teaching":
    "Present value of year t = cash flow ÷ (1 + rate)^t. Net present value = total present value − investment; profitability index = total present value ÷ investment. The internal rate of return is the rate at which the net present value is 0. Payback counts the years until the cumulative cash flow reaches 0; discounted payback does the same with present values.",
  "capitalBudgeting.inputs": "Inputs",
  "capitalBudgeting.sample": "Load teaching sample MA-6",
  "capitalBudgeting.incomplete":
    "Fill in the investment, the rate and every year; the results appear as soon as they are valid.",
  "capitalBudgeting.initialInvestment": "Initial investment",
  "capitalBudgeting.discountRate": "Discount rate (%)",
  "capitalBudgeting.flowsTable": "Year-end net cash flows",
  "capitalBudgeting.year": "Year",
  "capitalBudgeting.yearN": "Year {year}",
  "capitalBudgeting.cashFlow": "Net cash flow",
  "capitalBudgeting.cashFlowOf": "Net cash flow of year {year}",
  "capitalBudgeting.addYear": "Add a year",
  "capitalBudgeting.removeYear": "Remove year {year}",
  "capitalBudgeting.actions": "Actions",
  "capitalBudgeting.maxYears": "At most 30 years.",
  "capitalBudgeting.issue.investment": "Enter an amount > 0 with up to 2 decimals.",
  "capitalBudgeting.issue.notPositive": "Must be greater than 0.",
  "capitalBudgeting.issue.rate": "Enter a percentage from 0 to 100 with up to 4 decimals.",
  "capitalBudgeting.issue.rateTooLarge": "At most 100%.",
  "capitalBudgeting.issue.cashFlow": "Enter an amount, negative if needed, with up to 2 decimals.",
  "capitalBudgeting.issue.tooLarge": "At most 1,000,000,000,000 either way.",
  "capitalBudgeting.results": "Results",
  "capitalBudgeting.payback": "Payback period",
  "capitalBudgeting.discountedPayback": "Discounted payback period",
  "capitalBudgeting.npv": "Net present value",
  "capitalBudgeting.profitabilityIndex": "Profitability index",
  "capitalBudgeting.irr": "Internal rate of return",
  "capitalBudgeting.presentValueTotal": "Total present value",
  "capitalBudgeting.years": "{value} years",
  "capitalBudgeting.notRecovered": "Not recovered within the years given",
  "capitalBudgeting.irr.noSignChange":
    "The cash flows never turn from negative to positive; the internal rate of return does not apply.",
  "capitalBudgeting.irr.multipleSignChanges":
    "The cash flows change sign more than once; the internal rate of return may not be unique.",
  "capitalBudgeting.irr.outOfRange": "The internal rate of return lies outside −99% to 1,000%.",
  "capitalBudgeting.yearlyTable": "Year by year",
  "capitalBudgeting.discountFactor": "Discount factor",
  "capitalBudgeting.presentValue": "Present value",
  "capitalBudgeting.cumulativeCashFlow": "Cumulative cash flow",
  "capitalBudgeting.cumulativePresentValue": "Cumulative present value",
  "capitalBudgeting.rounding":
    "Each row is rounded on its own; the totals and cumulative figures use the unrounded values.",
  "capitalBudgeting.explain": "Ask AI to interpret this investment",
} as const;

export const capitalBudgetingZh = {
  "capitalBudgeting.title": "资本预算",
  "capitalBudgeting.description":
    "按一项投资的各年年末净现金流量，计算静态回收期、折现回收期、净现值、现值指数与内含报酬率。",
  "capitalBudgeting.noJournal": "本页只计算，不生成凭证。",
  "capitalBudgeting.teachingTitle": "教学提示",
  "capitalBudgeting.teaching":
    "第 t 年现值 = 现金流量 ÷ (1 + 折现率)^t。净现值 = 现值合计 − 初始投资；现值指数 = 现值合计 ÷ 初始投资。内含报酬率是使净现值为 0 的折现率。静态回收期是累计现金流量回到 0 所需的年数，折现回收期用现值同样计算。",
  "capitalBudgeting.inputs": "输入",
  "capitalBudgeting.sample": "载入教学样例 MA-6",
  "capitalBudgeting.incomplete": "填好初始投资、折现率与每一年的金额后，结果立即显示。",
  "capitalBudgeting.initialInvestment": "初始投资",
  "capitalBudgeting.discountRate": "折现率（%）",
  "capitalBudgeting.flowsTable": "各年年末净现金流量",
  "capitalBudgeting.year": "年",
  "capitalBudgeting.yearN": "第 {year} 年",
  "capitalBudgeting.cashFlow": "净现金流量",
  "capitalBudgeting.cashFlowOf": "第 {year} 年净现金流量",
  "capitalBudgeting.addYear": "加一年",
  "capitalBudgeting.removeYear": "删除第 {year} 年",
  "capitalBudgeting.actions": "操作",
  "capitalBudgeting.maxYears": "最多 30 年。",
  "capitalBudgeting.issue.investment": "请输入大于 0、最多 2 位小数的金额。",
  "capitalBudgeting.issue.notPositive": "必须大于 0。",
  "capitalBudgeting.issue.rate": "请输入 0–100 的百分数，最多 4 位小数。",
  "capitalBudgeting.issue.rateTooLarge": "不能超过 100%。",
  "capitalBudgeting.issue.cashFlow": "请输入金额（可为负数），最多 2 位小数。",
  "capitalBudgeting.issue.tooLarge": "绝对值不能超过 1,000,000,000,000。",
  "capitalBudgeting.results": "结果",
  "capitalBudgeting.payback": "静态回收期",
  "capitalBudgeting.discountedPayback": "折现回收期",
  "capitalBudgeting.npv": "净现值",
  "capitalBudgeting.profitabilityIndex": "现值指数",
  "capitalBudgeting.irr": "内含报酬率",
  "capitalBudgeting.presentValueTotal": "现值合计",
  "capitalBudgeting.years": "{value} 年",
  "capitalBudgeting.notRecovered": "期内未回收",
  "capitalBudgeting.irr.noSignChange": "现金流量没有由负转正，内含报酬率不适用。",
  "capitalBudgeting.irr.multipleSignChanges": "现金流量多次变号，内含报酬率可能不唯一。",
  "capitalBudgeting.irr.outOfRange": "内含报酬率超出 −99%～1,000%。",
  "capitalBudgeting.yearlyTable": "逐年表",
  "capitalBudgeting.discountFactor": "折现系数",
  "capitalBudgeting.presentValue": "现值",
  "capitalBudgeting.cumulativeCashFlow": "累计现金流量",
  "capitalBudgeting.cumulativePresentValue": "累计现值",
  "capitalBudgeting.rounding": "各行四舍五入，合计与累计按未舍入值计算。",
  "capitalBudgeting.explain": "让 AI 解读这项投资",
} as const satisfies Record<keyof typeof capitalBudgetingEn, string>;

export type CapitalBudgetingKey = keyof typeof capitalBudgetingEn;
export type CapitalBudgetingText = PageText<CapitalBudgetingKey>;

/** The page's text function: its own keys, else the shared label. */
export const capitalBudgetingText = (language: Language): CapitalBudgetingText =>
  pageText({ zh: capitalBudgetingZh, en: capitalBudgetingEn }, language);
