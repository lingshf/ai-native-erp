// FAMA-96 (D1361): the contract costs page's Chinese text and its text function; the English text
// is contract-costs-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type ContractCostsKey, contractCostsEn } from "./contract-costs-labels-en.ts";

export const contractCostsZh = {
  "ccs.title": "合同取得成本与合同履约成本",
  "ccs.description":
    "本页把为取得合同和为履行合同发生的支出分为确认为资产与计入当期损益两部分，按摊销期逐月直线摊销，并对已摊销到测试日的两项资产合并做一次减值测试。每个数字都可以手算复核。",
  "ccs.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "ccs.privacy":
    "发送给 AI：发送所填的取得与履约支出、摊销期、已摊销月数、剩余对价与估计成本，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "ccs.teachingTitle": "教学提示",
  "ccs.teachingSummary":
    "合同取得成本与合同履约成本确认为资产后，按与相关收入确认相同的基础摊销；账面价值高于合同还能收回的金额时计提减值。",
  "ccs.inputs": "输入",
  "ccs.group.obtain": "取得合同",
  "ccs.group.fulfil": "履行合同",
  "ccs.group.test": "摊销与减值测试",
  "ccs.incrementalCost": "增量取得成本",
  "ccs.otherAcquisitionCost": "其他取得支出",
  "ccs.qualifyingFulfilmentCost": "满足条件的履约成本",
  "ccs.otherFulfilmentCost": "其他履约支出",
  "ccs.amortisationMonths": "摊销期（月）",
  "ccs.elapsedMonths": "已摊销月数",
  "ccs.remainingConsideration": "剩余对价",
  "ccs.costsToCome": "估计将要发生的成本",
  "ccs.sample": "载入教学样例 FA-47",
  "ccs.explain": "解读合同成本",
  "ccs.pending": "正在解读。",
  "ccs.outOfScope": "不在本页范围，先修改输入",
  "ccs.fixField": "先修正“{field}”。",
  "ccs.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "ccs.stale": "输入已更改，请重新解读",
  "ccs.issue.required": "请填写。",
  "ccs.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "ccs.issue.whole": "请输入整数，最多 20 个字符。",
  "ccs.issue.range": "须在 {min} 到 {max} 之间。",
  "ccs.rule.elapsed_exceeds_period": "已摊销月数超过摊销期，先修改输入",
  "ccs.results": "计算结果",
  "ccs.item": "项目",
  "ccs.costs": "资本化与摊销",
  "ccs.col.obtain": "合同取得成本",
  "ccs.col.fulfil": "合同履约成本",
  "ccs.row.incurred": "发生的支出",
  "ccs.row.expensed": "减：计入当期损益",
  "ccs.row.asset": "确认为资产",
  "ccs.row.monthly": "每月摊销",
  "ccs.row.amortised": "累计摊销",
  "ccs.row.carrying": "减值前账面价值",
  "ccs.test": "减值测试",
  "ccs.col.amount": "金额",
  "ccs.row.carryingTotal": "减值前账面价值合计",
  "ccs.row.considerationLeft": "剩余对价",
  "ccs.row.costsToCome": "减：估计将要发生的成本",
  "ccs.row.difference": "差额",
  "ccs.row.impairmentLoss": "减值损失",
  "ccs.row.carryingAfter": "减值后账面价值",
  "ccs.rounding": "各值由精确值分别舍入，同一列相加可能与小计或合计相差 0.01。",
  "ccs.scope": "本页口径：",
  "ccs.scope.incremental":
    "增量取得成本指不取得合同就不会发生的成本（如销售佣金）；无论是否取得合同都会发生的支出（如尽职调查、差旅、投标费）填“其他取得支出”，计入当期损益。",
  "ccs.scope.qualifying":
    "履约成本同时满足三个条件才确认为资产：与合同直接相关，增加了企业未来用于履约的资源，预期能够收回；不满足的（如员工培训费）填“其他履约支出”；属于存货、固定资产或无形资产准则范围的不在本页。",
  "ccs.scope.expedient":
    "摊销期不超过 12 个月时，增量取得成本采用简化处理，在发生时计入当期损益。",
  "ccs.scope.straightLine": "两项资产按同一摊销期逐月直线摊销。",
  "ccs.scope.impairment":
    "两项资产合并测试一次减值，不在两者之间分配，不做转回；亏损合同的预计负债不在本页。",
  "ccs.scope.netOfTax": "金额不含增值税；本页不生成凭证。",
  "ccs.scope.rounding":
    "每个值由精确值各自舍入一次：同一列相加可能与小计或合计相差 0.01；论断按精确值判定。",
} as const satisfies Record<ContractCostsKey, string>;

export type ContractCostsText = PageText<ContractCostsKey>;
export type { ContractCostsKey };

/** The page's text function: its own keys, else the shared label. */
export const contractCostsPageText = (language: Language): ContractCostsText =>
  pageText({ zh: contractCostsZh, en: contractCostsEn }, language);
