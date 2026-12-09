// FAMA-38 (D1086): the depreciation methods page's Chinese text and its text function; the English
// text is fixed-asset-depreciation-labels-en.ts, beside it so each file stays within 250 lines.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type DepreciationKey,
  fixedAssetDepreciationEn,
} from "./fixed-asset-depreciation-labels-en.ts";

export const fixedAssetDepreciationZh = {
  "depreciation.title": "固定资产折旧方法",
  "depreciation.description":
    "三种方法的折旧总额都等于原值减预计净残值，区别只在各年怎么分：直线法每年大致相等；年数总和法的权数逐年递减（按分取整后，显示金额可能受舍入影响，不一定逐年递减）；双倍余额递减法前几年按期初账面净值 × 2 / 年限计提（可能取到上限，之后为 0），剩余至多两年按直线平分剩余额——年限很长时末年可能跳升，甚至超过第 1 年。",
  "depreciation.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "depreciation.teachingTitle": "教学提示",
  "depreciation.teachingFormulas":
    "记应计折旧额 D = 原值 − 预计净残值，年限 n。直线法：第 k 年累计 = D × k / n，按累计取整。年数总和法：分母 n(n+1)/2 不变，分子是尚可使用年数，累计按分取整。双倍余额递减法：前几年 = 期初账面净值 × 2 / n，不扣净残值，最多计提到净残值为止；最后至多两年平分“期初账面净值 − 净残值”。",
  "depreciation.teachingSummary":
    "总额不变，只是各年分法不同；年数总和法权数逐年递减但显示金额受舍入影响；双倍余额递减法剩余至多两年平分剩余额；若转换时仍有待摊余额，末两年可能较转换前跳升。",
  "depreciation.principlesTitle": "会计原理",
  "depreciation.inputs": "输入",
  "depreciation.assumptionsTitle": "假设：",
  "depreciation.assumption.timing": "年初取得、按整年计提。",
  "depreciation.assumption.scope": "不考虑减值、改良与处置。",
  "depreciation.assumption.fixed": "预计净残值与使用年限在使用期内不变。",
  "depreciation.block.asset": "资产",
  "depreciation.block.method": "折旧方法",
  "depreciation.field.cost": "原值",
  "depreciation.field.residualValue": "预计净残值",
  "depreciation.field.usefulLifeYears": "使用年限（年）",
  "depreciation.method.straightLine": "直线法",
  "depreciation.method.doubleDeclining": "双倍余额递减法",
  "depreciation.method.sumOfYears": "年数总和法",
  "depreciation.sample": "填入教学样例 FA-20",
  "depreciation.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "depreciation.issue.invalid_integer": "请输入整数。",
  "depreciation.issue.too_small": "不能小于 {min}。",
  "depreciation.issue.too_large": "不能超过 {max}。",
  "depreciation.issue.invalid_method": "请选择一种折旧方法。",
  "depreciation.issue.belowCost": "必须小于原值。",
  "depreciation.incomplete": "填完全部输入即显示结果。",
  "depreciation.fixFields": "请先改正标出的字段。",
  "depreciation.explain": "解读这项折旧",
  "depreciation.explainBlocked": "AI 只解读完整的输入。",
  "depreciation.results": "结果",
  "depreciation.measure.depreciableAmount": "应计折旧额（原值 − 预计净残值）",
  "depreciation.measure.firstYear": "第 1 年折旧（{method}）",
  "depreciation.measure.switchYear": "转换年",
  "depreciation.switchFrom": "第 {year} 年起改为平均摊销",
  "depreciation.section.comparison": "三种方法对比",
  "depreciation.comparisonTable": "三种方法的各年折旧",
  "depreciation.column.year": "年",
  "depreciation.total": "合计",
  "depreciation.section.detail": "明细：{method}",
  "depreciation.detailTable": "{method}逐年明细",
  "depreciation.column.opening": "期初账面净值",
  "depreciation.column.depreciation": "当年折旧",
  "depreciation.column.accumulated": "累计折旧",
  "depreciation.column.closing": "期末账面净值",
  "depreciation.mark.switch": "改为平均摊销",
  "depreciation.mark.capped": "已至净残值",
  "depreciation.rule.straightLine": "直线法按累计取整，各年可能差 0.01。",
  "depreciation.rule.sumOfYears": "年数总和法权数逐年递减，按累计取整，显示金额可能受舍入影响。",
  "depreciation.rule.doubleDeclining":
    "双倍余额递减法前几年按期初账面净值 × 2 / 年限，不扣净残值，可能取到上限后为 0；剩余至多两年平均摊销期初账面净值减净残值。",
  "depreciation.section.entry": "首年分录",
  "depreciation.entryTable": "第 1 年分录（不记账）",
  "depreciation.column.account": "科目",
  "depreciation.column.debit": "借方",
  "depreciation.column.credit": "贷方",
  "depreciation.account.administrativeExpenses": "管理费用",
  "depreciation.account.accumulatedDepreciation": "累计折旧",
  "depreciation.noEntry": "第 1 年折旧为 0，没有分录。",
  "depreciation.previewOnly": "仅预览，不记账。",
  // FAMA-40 (D1091): units of production.
  "depreciation.method.unitsOfProduction": "工作量法",
  "depreciation.block.units": "工作量（整数）",
  "depreciation.field.totalUnits": "预计总工作量",
  "depreciation.field.priorUnits": "以前各期累计工作量",
  "depreciation.field.periodUnits": "本期工作量",
  "depreciation.issue.required": "请填写。",
  "depreciation.issue.aboveTotal": "不能超过预计总工作量。",
  "depreciation.issue.aboveRemaining": "不能超过预计总工作量减以前各期累计工作量。",
  "depreciation.measure.period": "本期折旧（工作量法）",
  "depreciation.section.units": "工作量法（本期）",
  "depreciation.units.unitRateShown": "单位工作量折旧额（仅显示，不参与计算）",
  "depreciation.units.priorAccumulated": "截至上期累计折旧",
  "depreciation.units.periodDepreciation": "本期折旧",
  "depreciation.units.accumulated": "截至本期累计折旧",
  "depreciation.units.carryingAmount": "期末账面净值",
  "depreciation.units.remainingDepreciable": "剩余可折旧额",
  "depreciation.rule.unitsOfProduction":
    "截至上期与截至本期的累计折旧各按 D × 累计工作量 / 预计总工作量取整到分，本期折旧是两者之差；工作量相同的两期可能差 0.01。",
  "depreciation.section.periodEntry": "本期分录",
  "depreciation.periodEntryTable": "本期分录（不记账）",
  "depreciation.noPeriodEntry": "本期折旧为 0，没有分录。",
} as const satisfies Record<DepreciationKey, string>;

export type DepreciationText = PageText<DepreciationKey>;
export type { DepreciationKey };

/** The page's text function: its own keys, else the shared label. */
export const fixedAssetDepreciationText = (language: Language): DepreciationText =>
  pageText({ zh: fixedAssetDepreciationZh, en: fixedAssetDepreciationEn }, language);
