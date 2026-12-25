// FAMA-99 (D1365): the capital structure page's Chinese text and its text function; the English
// text is capital-structure-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type CapitalStructureKey, capitalStructureEn } from "./capital-structure-labels-en.ts";

export const capitalStructureZh = {
  "csd.title": "资本结构决策",
  "csd.description":
    "本页比较三个债务方案：用资本资产定价模型算出股权资本成本，按永续不变的息税前利润算出股权价值与企业价值，再算加权平均资本成本；企业价值最高、加权平均资本成本最低的方案最佳，两种方法结论相同。",
  "csd.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "csd.privacy":
    "发送给 AI：发送息税前利润、所得税税率、无风险报酬率、市场平均报酬率，三个方案的债务、税前债务资本成本与 β，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "csd.teachingTitle": "教学提示",
  "csd.inputs": "输入",
  "csd.assume.units": "所有值最多 2 位小数，都不带符号。",
  "csd.market": "公司与市场",
  "csd.plan1": "方案一",
  "csd.plan2": "方案二",
  "csd.plan3": "方案三",
  "csd.ebit": "息税前利润 EBIT",
  "csd.taxRate": "所得税税率 T（%）",
  "csd.riskFree": "无风险报酬率 Rf（%）",
  "csd.marketReturn": "市场平均报酬率 Rm（%）",
  "csd.debt1": "方案一债务市场价值",
  "csd.debtRate1": "方案一税前债务资本成本（%）",
  "csd.beta1": "方案一贝塔系数 β",
  "csd.debt2": "方案二债务市场价值",
  "csd.debtRate2": "方案二税前债务资本成本（%）",
  "csd.beta2": "方案二贝塔系数 β",
  "csd.debt3": "方案三债务市场价值",
  "csd.debtRate3": "方案三税前债务资本成本（%）",
  "csd.beta3": "方案三贝塔系数 β",
  "csd.sample": "载入教学样例 MA-46",
  "csd.explain": "解读资本结构决策",
  "csd.pending": "正在解读。",
  "csd.outOfScope": "不在本页范围，先修改输入",
  "csd.fixField": "先修正“{field}”。",
  "csd.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "csd.stale": "输入已更改，请重新解读",
  "csd.issue.required": "请填写。",
  "csd.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "csd.issue.range": "须在 {min} 到 {max} 之间。",
  "csd.rule.market_not_above_risk_free":
    "市场平均报酬率不高于无风险报酬率，超出本页范围，先修改输入",
  "csd.rule.interest_not_below_ebit":
    "有方案的利息不低于息税前利润，股权价值不为正，超出本页范围，先修改输入",
  "csd.results": "计算结果",
  "csd.afterTaxEbit": "税后息税前利润：{amount}",
  "csd.col.item": "项目",
  "csd.row.debt": "债务市场价值",
  "csd.row.costOfEquity": "股权资本成本",
  "csd.row.equityValue": "股权价值",
  "csd.row.enterpriseValue": "企业价值",
  "csd.row.weightedAverageCost": "加权平均资本成本",
  "csd.rounding":
    "各值由精确值分别舍入一次，计算不用舍入后的资本成本；论断按精确值判定：企业价值显示相同时仍可能有高低。",
  "csd.simplified": "教学简化：",
  "csd.simplified.ebit": "息税前利润每年相同、永续不变，税后利润全部作为股利分配；",
  "csd.simplified.debt":
    "债务永续，按市场价值计，市场价值等于账面价值，利息 = 债务 × 税前债务资本成本；",
  "csd.simplified.equityCost":
    "股权资本成本按资本资产定价模型：无风险报酬率 + β ×（市场平均报酬率 − 无风险报酬率）；各方案的 β 与税前债务资本成本由你填写，应已反映该方案的财务风险；",
  "csd.simplified.value":
    "股权价值 =（息税前利润 − 利息）×（1 − 所得税税率）÷ 股权资本成本；企业价值 = 债务价值 + 股权价值；",
  "csd.simplified.weights": "加权平均资本成本按市场价值加权；",
  "csd.simplified.journal": "本页不生成凭证；",
  "csd.simplified.exact": "每个值由精确值各自舍入一次；论断按精确值判定。",
} as const satisfies Record<CapitalStructureKey, string>;

export type CapitalStructureText = PageText<CapitalStructureKey>;
export type { CapitalStructureKey };

/** The page's text function: its own keys, else the shared label. */
export const capitalStructurePageText = (language: Language): CapitalStructureText =>
  pageText({ zh: capitalStructureZh, en: capitalStructureEn }, language);
