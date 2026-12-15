// FAMA-43 (D1129): the intangible assets page's Chinese text and its text function; the English
// text is intangible-assets-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "../management/page-text.ts";
import { type IntangibleKey, intangibleAssetsEn } from "./intangible-assets-labels-en.ts";

export const intangibleAssetsZh = {
  "intangible.title": "无形资产与研发支出",
  "intangible.description":
    "输入研究阶段支出、开发阶段不满足与满足资本化条件的支出、使用寿命、达到预定用途的月份，以及可选的年末减值测试，同一页看到：哪些计入当期损益、哪些形成无形资产、逐年摊销表（当月起摊销）、减值及减值后的重新摊销。",
  "intangible.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "intangible.privacy":
    "发送给 AI：发送你填的研究阶段与开发阶段支出、使用寿命、达到预定用途的月份、勾选时的减值测试和本页计算结果。不发项目名称、公司名称、科目余额、凭证、台账数据与样例编号。",
  "intangible.teachingTitle": "教学提示",
  "intangible.teachingSummary":
    "研究阶段支出全部计入当期损益；开发阶段支出只有满足条件的部分形成无形资产。无形资产自达到预定用途的当月起摊销（固定资产是次月起折旧），直线法、残值为零。年末发现的减值不转回，剩余月份按可收回金额重新摊销。",
  "intangible.inputs": "输入",
  "intangible.scopeNote":
    "只处理使用寿命有限的无形资产，使用寿命不确定的情形不在本页范围。金额以分计。",
  "intangible.field.name": "项目名称（仅本页显示）",
  "intangible.field.research": "研究阶段支出",
  "intangible.field.developmentExpensed": "开发阶段不满足资本化条件的支出",
  "intangible.field.developmentCapitalised": "开发阶段满足资本化条件的支出",
  "intangible.field.lifeYears": "使用寿命（年）",
  "intangible.field.startMonth": "达到预定用途的月份（第 1 年）",
  "intangible.field.tested": "年末减值测试",
  "intangible.field.testYear": "测试年份（第几年年末）",
  "intangible.field.recoverable": "可收回金额",
  "intangible.sample": "载入教学样例 FA-22",
  "intangible.issue.required": "请填写。",
  "intangible.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "intangible.issue.too_small": "不能小于 {min}。",
  "intangible.issue.too_large": "不能超过 {max}。",
  "intangible.issue.out_of_range": "请输入 1–{max} 的整数。",
  "intangible.issue.impairment_year_out_of_range": "须在第 1 年到使用寿命的最后一年之间。",
  "intangible.issue.impairment_without_asset": "没有形成无形资产，不能做减值测试。",
  "intangible.results": "摊销与减值",
  "intangible.explain": "解读摊销与减值",
  "intangible.incomplete": "填完全部输入即显示结果。",
  "intangible.fixFields": "先修正输入",
  "intangible.pending": "正在解读。",
  "intangible.stale": "输入已更改，请重新解读",
  "intangible.spending": "支出去向",
  "intangible.row.research": "研究阶段支出：计入当期损益",
  "intangible.row.development": "开发阶段不满足条件的支出：计入当期损益",
  "intangible.row.expensed": "计入当期损益合计",
  "intangible.row.capitalised": "形成无形资产",
  "intangible.row.firstYear": "第 1 年计入损益合计（含第 1 年摊销与减值）",
  "intangible.noAsset": "没有形成无形资产：全部支出计入当期损益，没有摊销。",
  "intangible.asset":
    "从第 1 年 {month} 月（达到预定用途的当月）开始摊销，{years} 年直线法、残值为零，共 {months} 个月。",
  "intangible.loss":
    "第 {year} 年年末账面价值 {carrying} 高于可收回金额 {recoverable}，减值 {loss}。",
  "intangible.reamortise": "第 {next} 年起按可收回金额在剩余月份重新摊销；减值不转回。",
  "intangible.writtenOff": "剩余年份不再摊销；减值不转回。",
  "intangible.noLoss":
    "第 {year} 年年末可收回金额 {recoverable} 不低于账面价值 {carrying}，不减值，也不调高账面价值。",
  "intangible.schedule": "摊销表",
  "intangible.column.year": "年",
  "intangible.column.months": "月数",
  "intangible.column.amortisation": "摊销",
  "intangible.column.impairment": "减值损失",
  "intangible.column.carryingEnd": "年末账面价值",
  "intangible.year": "第 {n} 年",
  "intangible.total": "合计",
  "intangible.identity":
    "摊销合计 {amortisation} + 减值 {loss} = 无形资产成本 {capitalised}；最后一年年末账面价值为 0。",
  "intangible.rounding": "各年按月数用最大余额法分到分；余数相同时排在前面的年份多 1 分。",
} as const satisfies Record<IntangibleKey, string>;

export type IntangibleText = PageText<IntangibleKey>;
export type { IntangibleKey };

/** The page's text function: its own keys, else the shared label. */
export const intangibleAssetsText = (language: Language): IntangibleText =>
  pageText({ zh: intangibleAssetsZh, en: intangibleAssetsEn }, language);
