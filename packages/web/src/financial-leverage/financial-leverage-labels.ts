// FAMA-65 (D1258): the financial-leverage page's Chinese text and its text function; the English
// text is financial-leverage-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type FinancialLeverageKey, financialLeverageEn } from "./financial-leverage-labels-en.ts";

export const financialLeverageZh = {
  "flv.title": "财务杠杆与每股收益无差别点",
  "flv.results": "计算结果",
  "flv.description":
    "一家公司在两种筹资方案间选择：计算经营杠杆、财务杠杆与总杠杆系数和每股收益无差别点；每个数字都可以手算复核。",
  "flv.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "flv.privacy":
    "发送给 AI：发送你填的边际贡献、固定经营成本、现有利息、优先股股利、税率、股数与两种方案的增发股数和新增利息，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "flv.teachingTitle": "教学提示",
  "flv.teachingSummary":
    "优先股股利从税后利润中支付，要按“优先股股利 ÷（1 − 税率）”换算为税前，再与利息一起从息税前利润中扣除。没有优先股股利时，税率不影响每股收益无差别点。",
  "flv.inputs": "输入",
  "flv.assume.plans":
    "方案甲增发普通股，利息不变；方案乙增加债务，股数不变。预计的边际贡献与固定经营成本对两方案相同。",
  "flv.assume.preferred":
    "优先股股利按“优先股股利 ÷（1 − 税率）”换算为税前，与利息一起从息税前利润中扣除。",
  "flv.assume.scope":
    "本页只按每股收益比较两种筹资方案，不考虑风险、企业价值与资本成本；总杠杆系数按精确值计算后舍入，可能与显示的两个系数之积不同；方案比较按未舍入的值判定。",
  "flv.group.operating": "经营",
  "flv.group.structure": "现有资本结构",
  "flv.group.financing": "筹资方案",
  "flv.contributionMargin": "预计边际贡献",
  "flv.fixedOperatingCost": "固定经营成本",
  "flv.existingInterest": "现有债务年利息",
  "flv.preferredDividend": "优先股股利",
  "flv.taxRate": "所得税税率（%）",
  "flv.existingShares": "现有普通股股数",
  "flv.newShares": "方案甲增发股数",
  "flv.newInterest": "方案乙新增年利息",
  "flv.sample": "载入教学样例 MA-27",
  "flv.explain": "解读财务杠杆与无差别点",
  "flv.pending": "正在解读。",
  "flv.fixFields": "先修正输入",
  "flv.incomplete": "填完全部输入即显示结果。",
  "flv.outOfScope": "不在本页范围，先修改输入",
  "flv.stale": "输入已更改，请重新解读",
  "flv.issue.required": "请填写。",
  "flv.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "flv.issue.shares": "请输入整数，最多 20 个字符。",
  "flv.issue.range": "须在 {min} 到 {max} 之间。",
  "flv.rule.ebit_not_positive": "边际贡献不高于固定经营成本，息税前利润不为正",
  "flv.item": "项目",
  "flv.value": "数值",
  "flv.facts": "息税前利润与经营杠杆",
  "flv.fact.ebit": "息税前利润",
  "flv.fact.operatingLeverage": "经营杠杆系数",
  "flv.plans": "两种筹资方案",
  "flv.plan.equity": "方案甲（增发股票）",
  "flv.plan.debt": "方案乙（增加债务）",
  "flv.row.interest": "年利息",
  "flv.row.shares": "普通股股数",
  "flv.row.eps": "每股收益",
  "flv.row.financialLeverage": "财务杠杆系数",
  "flv.row.totalLeverage": "总杠杆系数",
  "flv.notApplicable": "不适用",
  "flv.indifference": "每股收益无差别点",
  "flv.indifference.ebit": "息税前利润 EBIT*",
  "flv.indifference.eps": "每股收益 EPS*",
} as const satisfies Record<FinancialLeverageKey, string>;

export type FinancialLeverageText = PageText<FinancialLeverageKey>;
export type { FinancialLeverageKey };

/** The page's text function: its own keys, else the shared label. */
export const financialLeveragePageText = (language: Language): FinancialLeverageText =>
  pageText({ zh: financialLeverageZh, en: financialLeverageEn }, language);
