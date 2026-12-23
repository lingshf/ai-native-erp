// FAMA-84 (D1326): the defined-benefit-plan page's Chinese text and its text function; the
// English text is defined-benefit-plan-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type DefinedBenefitPlanKey,
  definedBenefitPlanEn,
} from "./defined-benefit-plan-labels-en.ts";

export const definedBenefitPlanZh = {
  "dbp.title": "设定受益计划",
  "dbp.description":
    "计算一项设定受益计划在一个期间的变动：期初义务与计划资产的利息、计入当期损益的金额、计入其他综合收益的重新计量与期末净负债；每个数字都可以手算复核。",
  "dbp.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "dbp.privacy":
    "发送给 AI：发送期初与期末的设定受益义务和计划资产、折现率、当期服务成本、缴存额与支付的福利，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "dbp.teachingTitle": "教学提示",
  "dbp.teachingSummary":
    "当期服务成本与净利息计入当期损益；义务的精算利得或损失、计划资产回报超出利息收入的部分属于重新计量，计入其他综合收益，以后不转入损益。",
  "dbp.inputs": "输入",
  "dbp.group.opening": "期初",
  "dbp.group.period": "本期发生",
  "dbp.group.closing": "期末（精算与估值结果）",
  "dbp.openingObligation": "期初设定受益义务现值",
  "dbp.openingAssets": "期初计划资产公允价值",
  "dbp.discountRate": "折现率（%）",
  "dbp.currentServiceCost": "当期服务成本",
  "dbp.contributions": "向计划缴存的金额",
  "dbp.benefitsPaid": "计划支付的福利",
  "dbp.closingObligation": "期末设定受益义务现值（精算）",
  "dbp.closingAssets": "期末计划资产公允价值",
  "dbp.sample": "载入教学样例 FA-41",
  "dbp.explain": "解读设定受益计划",
  "dbp.pending": "正在解读。",
  "dbp.outOfScope": "不在本页范围，先修改输入",
  "dbp.fixField": "先修正“{field}”。",
  "dbp.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "dbp.stale": "输入已更改，请重新解读",
  "dbp.issue.required": "请填写。",
  "dbp.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "dbp.issue.range": "须在 {min} 到 {max} 之间。",
  "dbp.rule.benefits_exceed_balance": "支付的福利不能超过义务或计划资产在支付前的余额，先修改输入",
  "dbp.rule.plan_surplus":
    "计划资产超过设定受益义务时形成净资产，需要资产上限测试，不在本页范围，先修改输入",
  "dbp.results": "计算结果",
  "dbp.item": "项目",
  "dbp.amount": "金额",
  "dbp.obligation": "设定受益义务",
  "dbp.assets": "计划资产",
  "dbp.netLiability": "净负债的变动",
  "dbp.row.openingObligation": "期初",
  "dbp.row.currentServiceCost": "当期服务成本",
  "dbp.row.addCurrentServiceCost": "加：当期服务成本",
  "dbp.row.interestCost": "加：利息费用",
  "dbp.row.benefitsPaid": "减：支付的福利",
  "dbp.row.expectedClosing": "预计期末",
  "dbp.row.closingObligation": "期末（精算）",
  "dbp.row.actuarialLoss": "精算损失（利得为负）",
  "dbp.row.openingAssets": "期初公允价值",
  "dbp.row.interestIncome": "加：利息收入",
  "dbp.row.addContributions": "加：缴存额",
  "dbp.row.contributions": "缴存额",
  "dbp.row.closingAssets": "期末公允价值",
  "dbp.row.returnExcludingInterest": "回报扣除利息收入（低于为负）",
  "dbp.row.openingNetLiability": "期初净负债",
  "dbp.row.netInterest": "净利息",
  "dbp.row.profitOrLoss": "计入当期损益",
  "dbp.row.otherComprehensiveIncome": "计入其他综合收益（利得为正）",
  "dbp.row.closingNetLiability": "期末净负债",
  "dbp.scope": "本页口径：",
  "dbp.scope.period":
    "本页计算一项设定受益计划在一个会计期间的变动；期末设定受益义务现值由精算给出，期末计划资产公允价值由估值给出，都作为输入。",
  "dbp.scope.netLiability": "净负债 = 设定受益义务现值 − 计划资产公允价值。",
  "dbp.scope.interest":
    "利息费用 = 期初义务 × 折现率；利息收入 = 期初计划资产 × 折现率；净利息 = 利息费用 − 利息收入。两项利息各按分四舍五入；为简化，期中缴存与支付不计息。",
  "dbp.scope.split":
    "当期服务成本与净利息计入当期损益；精算利得或损失、计划资产回报扣除利息收入后的部分属于重新计量，计入其他综合收益，以后不转入损益。",
  "dbp.scope.flows": "支付的福利由计划资产支付，同时减少义务与计划资产；缴存额增加计划资产。",
  "dbp.scope.left":
    "不涉及过去服务成本、结算利得或损失、资产上限（计划资产超过义务时停下）和精算假设本身的测算。",
} as const satisfies Record<DefinedBenefitPlanKey, string>;

export type DefinedBenefitPlanText = PageText<DefinedBenefitPlanKey>;
export type { DefinedBenefitPlanKey };

/** The page's text function: its own keys, else the shared label. */
export const definedBenefitPlanPageText = (language: Language): DefinedBenefitPlanText =>
  pageText({ zh: definedBenefitPlanZh, en: definedBenefitPlanEn }, language);
