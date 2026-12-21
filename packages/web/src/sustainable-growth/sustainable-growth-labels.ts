// FAMA-80 (D1316): the sustainable-growth page's Chinese text and its text function; the English
// text is sustainable-growth-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type SustainableGrowthKey, sustainableGrowthEn } from "./sustainable-growth-labels-en.ts";

export const sustainableGrowthZh = {
  "sg.title": "可持续增长率",
  "sg.description":
    "按期末权益口径计算不增发新股时能维持的增长率，并与计划增长率比较；每个数字都可以手算复核。",
  "sg.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "sg.privacy":
    "发送给 AI：发送销售净利率、期末总资产周转次数、期末权益乘数、利润留存率与计划增长率，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "sg.teachingTitle": "教学提示",
  "sg.teachingSummary":
    "权益净利率 × 利润留存率是靠留存利润增加权益的速度；四个比率不变、不增发新股时，销售与资产也只能按这个速度增长。",
  "sg.inputs": "输入",
  "sg.assume.scope": "本页按期末权益口径计算可持续增长率，并与计划增长率比较。",
  "sg.assume.units":
    "销售净利率、利润留存率与计划增长率填百分数（“40%”填 40），总资产周转次数与权益乘数填倍数。",
  "sg.profitMargin": "销售净利率（%）",
  "sg.assetTurnover": "期末总资产周转次数",
  "sg.equityMultiplier": "期末权益乘数",
  "sg.retentionRatio": "利润留存率（%）",
  "sg.plannedGrowth": "计划增长率（%）",
  "sg.sample": "载入教学样例 MA-36",
  "sg.explain": "解读可持续增长率",
  "sg.pending": "正在解读。",
  "sg.outOfScope": "不在本页范围，先修改输入",
  "sg.fixField": "先修正“{field}”。",
  "sg.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "sg.stale": "输入已更改，请重新解读",
  "sg.issue.required": "请填写。",
  "sg.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "sg.issue.range": "须在 {min} 到 {max} 之间。",
  "sg.rule.retained_roe_not_below_one": "权益净利率 × 利润留存率不低于 100%，先修改输入",
  "sg.results": "计算结果",
  "sg.item": "项目",
  "sg.value": "值",
  "sg.capacity": "增长能力",
  "sg.row.returnOnEquity": "权益净利率（%）",
  "sg.row.sustainableGrowth": "可持续增长率（%）",
  "sg.row.requiredRetention": "所需利润留存率（%）",
  "sg.simplified": "教学简化：",
  "sg.simplified.assumptions":
    "可持续增长的假设：不增发新股、不回购股票；销售净利率、总资产周转次数、权益乘数（财务政策）与利润留存率不变；",
  "sg.simplified.closing": "总资产周转次数与权益乘数都按期末余额计算；",
  "sg.simplified.required": "反推的“所需利润留存率”只改留存率，其他三个比率不变；",
  "sg.simplified.rounding":
    "各值按精确数计算后各自舍入到 2 位；比较按精确值进行，所以可持续增长率与计划增长率显示相同时，也可能判为“超过”；",
  "sg.simplified.small": "权益净利率很小时可能显示 0.00%，精确值仍大于 0。",
} as const satisfies Record<SustainableGrowthKey, string>;

export type SustainableGrowthText = PageText<SustainableGrowthKey>;
export type { SustainableGrowthKey };

/** The page's text function: its own keys, else the shared label. */
export const sustainableGrowthPageText = (language: Language): SustainableGrowthText =>
  pageText({ zh: sustainableGrowthZh, en: sustainableGrowthEn }, language);
