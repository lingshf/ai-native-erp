// FAMA-90 (D1340): the variable-consideration page's Chinese text and its text function; the
// English text is variable-consideration-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type VariableConsiderationKey,
  variableConsiderationEn,
} from "./variable-consideration-labels-en.ts";

export const variableConsiderationZh = {
  "vc.title": "可变对价",
  "vc.description":
    "由固定对价、至多三个可能结果的可变对价金额与概率，按所选方法估计可变对价，再以限制上限为限，确定计入交易价格的可变对价与交易价格。每个数字都可以手算复核。",
  "vc.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "vc.privacy":
    "发送给 AI：发送固定对价、三个可能结果的金额与概率、估计方法与限制上限，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "vc.teachingTitle": "教学提示",
  "vc.teachingSummary":
    "期望值是各可能结果按概率加权的合计；最可能发生金额是概率最大的那个结果。估计额中只有极可能不会发生重大转回的部分计入交易价格。",
  "vc.inputs": "输入",
  "vc.outcome1": "可能结果 1",
  "vc.outcome2": "可能结果 2",
  "vc.outcome3": "可能结果 3",
  "vc.fixedConsideration": "固定对价",
  "vc.amount1": "可能结果 1 的可变对价金额",
  "vc.amount2": "可能结果 2 的可变对价金额",
  "vc.amount3": "可能结果 3 的可变对价金额",
  "vc.probability": "概率（%）",
  "vc.probability1": "可能结果 1 的概率（%）",
  "vc.probability2": "可能结果 2 的概率（%）",
  "vc.probability3": "可能结果 3 的概率（%）",
  "vc.method": "估计方法",
  "vc.method.expectedValue": "期望值法",
  "vc.method.mostLikely": "最可能发生金额法",
  "vc.constraintAmount": "限制上限（极可能不会发生重大转回的金额）",
  "vc.sample": "载入教学样例 FA-44",
  "vc.explain": "解读可变对价",
  "vc.pending": "正在解读。",
  "vc.outOfScope": "不在本页范围，先修改输入",
  "vc.fixField": "先修正“{field}”。",
  "vc.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "vc.stale": "输入已更改，请重新解读",
  "vc.issue.required": "请填写。",
  "vc.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "vc.issue.range": "须在 {min} 到 {max} 之间。",
  "vc.rule.probability_sum": "三个可能结果的概率之和不等于 100%，先修改输入",
  "vc.rule.most_likely_tie": "概率最大的结果不止一个且金额不同，最可能发生金额不唯一，先修改输入",
  "vc.results": "计算结果",
  "vc.outcomes": "可能结果",
  "vc.outcome": "结果",
  "vc.amount": "金额",
  "vc.col.probability": "概率（%）",
  "vc.weighted": "金额 × 概率",
  "vc.row.total": "合计：期望值",
  "vc.price": "交易价格",
  "vc.item": "项目",
  "vc.row.expectedValue": "期望值",
  "vc.row.mostLikely": "最可能发生金额",
  "vc.row.estimate": "所选估计（{method}）",
  "vc.row.constraintAmount": "限制上限",
  "vc.row.constrained": "减：受限制未计入的金额",
  "vc.row.included": "计入交易价格的可变对价",
  "vc.row.fixedConsideration": "加：固定对价",
  "vc.row.transactionPrice": "交易价格",
  "vc.rounding": "各值由精确值分别舍入，结果表各行相加可能与显示的期望值相差 0.01。",
  "vc.scope": "本页口径：",
  "vc.scope.outcomes": "可能结果至多三个；结果少于三个时，多余的一行填金额 0、概率 0。",
  "vc.scope.probabilities": "各结果的概率由用户输入，三个概率之和须为 100%。",
  "vc.scope.constraint":
    "“极可能不会发生重大转回”的判断由用户作出，以“限制上限”输入，本页不评估转回的可能性。",
  "vc.scope.nonNegative":
    "金额都不为负：奖励记为较高的结果，折扣、罚款记为较低的结果（如“不获奖励”记为 0），不输入负数。",
  "vc.scope.priceOnly":
    "本页只确定交易价格，不分摊到履约义务、不确认收入（见收入确认五步法页），也不生成凭证。",
  "vc.scope.rounding":
    "每个值由精确值各自舍入一次，结果表各行相加可能与显示的期望值相差 0.01；论断按精确值判定：估计额精确值略高于限制上限时，“受限制未计入的金额”可能显示 0.00 而仍判为受限制。",
} as const satisfies Record<VariableConsiderationKey, string>;

export type VariableConsiderationText = PageText<VariableConsiderationKey>;
export type { VariableConsiderationKey };

/** The page's text function: its own keys, else the shared label. */
export const variableConsiderationPageText = (language: Language): VariableConsiderationText =>
  pageText({ zh: variableConsiderationZh, en: variableConsiderationEn }, language);
