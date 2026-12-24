// FAMA-93 (D1348): the safety stock page's Chinese text and its text function; the English text
// is safety-stock-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type SafetyStockKey, safetyStockEn } from "./safety-stock-labels-en.ts";

export const safetyStockZh = {
  "ss.title": "保险储备",
  "ss.description":
    "本页由年订货次数、单位缺货成本、单位年储存变动成本与交货期内需求量的概率分布，比较不同保险储备下的年缺货成本与年储存成本，求两项合计最低的保险储备与再订货点。",
  "ss.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "ss.privacy":
    "发送给 AI：发送年订货次数、单位缺货成本、单位年储存变动成本与交货期需求分布，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "ss.teachingTitle": "教学提示",
  "ss.inputs": "输入",
  "ss.assume.units": "次数、成本与概率最多 2 位小数，需求量为整数（件），都不带符号。",
  "ss.costs": "订货与成本",
  "ss.levels": "交货期内需求分布",
  "ss.ordersPerYear": "年订货次数",
  "ss.stockoutCostPerUnit": "单位缺货成本",
  "ss.carryingCostPerUnit": "单位年储存变动成本",
  "ss.demand1": "需求量 1",
  "ss.probability1": "概率 1（%）",
  "ss.demand2": "需求量 2",
  "ss.probability2": "概率 2（%）",
  "ss.demand3": "需求量 3",
  "ss.probability3": "概率 3（%）",
  "ss.demand4": "需求量 4",
  "ss.probability4": "概率 4（%）",
  "ss.demand5": "需求量 5",
  "ss.probability5": "概率 5（%）",
  "ss.sample": "载入教学样例 MA-43",
  "ss.explain": "解读保险储备",
  "ss.pending": "正在解读。",
  "ss.outOfScope": "不在本页范围，先修改输入",
  "ss.fixField": "先修正“{field}”。",
  "ss.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "ss.stale": "输入已更改，请重新解读",
  "ss.issue.required": "请填写。",
  "ss.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "ss.issue.whole": "请输入整数，最多 20 个字符。",
  "ss.issue.range": "须在 {min} 到 {max} 之间。",
  "ss.rule.probability_sum": "5 个概率合计不等于 100%，超出本页范围，先修改输入",
  "ss.rule.levels_not_increasing":
    "需求量须从上到下严格递增（概率为 0 的行也一样），超出本页范围，先修改输入",
  "ss.results": "计算结果",
  "ss.optionsTable": "保险储备方案",
  "ss.lowestTable": "最低方案",
  "ss.col.safetyStock": "保险储备",
  "ss.col.stockoutCost": "年缺货成本",
  "ss.col.carryingCost": "年储存成本",
  "ss.col.totalCost": "总成本",
  "ss.lowest": "{value}（最低）",
  "ss.item": "项目",
  "ss.value": "数值",
  "ss.row.meanDemand": "交货期平均需求",
  "ss.row.safetyStock": "加：保险储备",
  "ss.row.reorderPoint": "再订货点",
  "ss.row.expectedShortage": "每次期望缺货量",
  "ss.row.stockoutCost": "年缺货成本",
  "ss.row.carryingCost": "加：年储存成本",
  "ss.row.totalCost": "总成本",
  "ss.tie": "总成本最低的方案不止一个，按口径取保险储备较小者。",
  "ss.rounding":
    "各值由精确值分别舍入，总成本可能与两项之和相差 0.01；判断都按精确值，每次期望缺货量显示 0.00 时仍可能缺货。",
  "ss.simplified": "教学简化：",
  "ss.simplified.reorderPoint":
    "保险储备即 MA-20 的“安全库存”，全年平均持有；再订货点 = 交货期平均需求 + 保险储备；",
  "ss.simplified.levels":
    "交货期内需求量只取至多 5 档，各档概率合计 100%；概率为 0 的行不参与计算；",
  "ss.simplified.candidates":
    "依次以交货期平均需求及高于它的各档需求量作再订货点；每次期望缺货量 = Σ（需求量 − 再订货点）× 概率，只计需求量高于再订货点的档；",
  "ss.simplified.costs":
    "年缺货成本 = 单位缺货成本 × 每次期望缺货量 × 年订货次数；年储存成本 = 保险储备 × 单位年储存变动成本；",
  "ss.simplified.lowest": "取两项合计最低的方案；合计相同取保险储备较小者；",
  "ss.simplified.ordersKnown":
    "年订货次数视为已知，不计算订货批量，也不含订货成本与周转库存的储存成本；",
  "ss.simplified.exact": "各值由精确值分别舍入一次，判断都按精确值。",
} as const satisfies Record<SafetyStockKey, string>;

export type SafetyStockText = PageText<SafetyStockKey>;
export type { SafetyStockKey };

/** The page's text function: its own keys, else the shared label. */
export const safetyStockPageText = (language: Language): SafetyStockText =>
  pageText({ zh: safetyStockZh, en: safetyStockEn }, language);
