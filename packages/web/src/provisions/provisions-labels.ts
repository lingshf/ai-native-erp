// FAMA-48 (D1141): the provisions page's Chinese text and its text function; the English text is
// provisions-labels-en.ts, beside it so each file stays within 250 lines.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type ProvisionsKey, provisionsEn } from "./provisions-labels-en.ts";

export const provisionsZh = {
  "prov.title": "预计负债与或有负债",
  "prov.description":
    "按资源流出的可能性分档，按最可能结果、期望值或区间中点取最佳估计数，按现值计量，并把基本确定的补偿单独确认为资产，每个数字都可以手算复核。",
  "prov.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "prov.privacy":
    "发送给 AI：发送你填的计量口径、可能结果或区间、可能性、折现与补偿数据和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "prov.teachingTitle": "教学提示",
  "prov.teachingSummary":
    "是否确认取决于整项义务导致资源流出的可能性，单独填写：超过 50% 确认预计负债；5% 以上、不超过 50% 只作为或有负债披露；不超过 5% 既不确认也不披露。补偿只有基本确定（超过 95%）时才单独确认为资产，不超过预计负债的账面金额，且不冲减预计负债。",
  "prov.assumption":
    "教学假定（本页不判断）：企业因过去事项承担现时义务，且金额能够可靠计量（IAS 37 ¶14 (a)(c)；CAS 13 第四条）。两项前提不成立时不应使用本页。",
  "prov.inputs": "输入",
  "prov.mode": "计量口径",
  "prov.mode.single": "单一事项（最可能结果）",
  "prov.mode.population": "同类事项总体（期望值）",
  "prov.mode.range": "连续区间（中点）",
  "prov.modeNote.single":
    "每行是这项义务若发生流出时可能的结算金额及其相对概率。本页直接取最可能结果，是简化处理：未按 IAS 37 ¶40 在其他结果大多偏高或偏低时调整。",
  "prov.modeNote.population":
    "每行是每一件的无条件结果，包括不发生支出（金额 0），概率合计 100。请先用单件成本乘以全部件数。",
  "prov.modeNote.range":
    "只有区间内各点发生的可能性相同时才用区间口径（IAS 37 ¶39）；否则请改用单一或总体口径。",
  "prov.outcomes": "可能结果",
  "prov.amountHeader.population": "金额 = 单件成本 × 总件数（未乘概率）",
  "prov.amountHeader.single": "结算金额",
  "prov.outcome": "结果 {n}",
  "prov.field.probability": "概率 %",
  "prov.add": "增加结果行",
  "prov.remove": "删除结果 {n}",
  "prov.range": "区间",
  "prov.low": "下限",
  "prov.high": "上限",
  "prov.likelihood": "流出可能性 %",
  "prov.years": "距支付年数",
  "prov.rate": "年折现率 %",
  "prov.reimbursement": "预期补偿金额",
  "prov.reimbursementCertainty": "补偿确定程度 %",
  "prov.sample": "载入教学样例 FA-24",
  "prov.results": "预计负债",
  "prov.explain": "解读预计负债",
  "prov.pending": "正在解读。",
  "prov.fixFields": "先修正输入",
  "prov.incomplete": "填完全部输入即显示结果。",
  "prov.stale": "输入已更改，请重新解读",
  "prov.tie": "最可能结果不唯一，请调整概率或改用总体口径",
  "prov.issue.required": "请填写。",
  "prov.issue.invalid": "请输入数字，最多 2 位小数。",
  "prov.issue.wholeRange": "须为 {min} 到 {max} 的整数。",
  "prov.issue.range": "须在 {min} 到 {max} 之间。",
  "prov.issue.sum": "概率合计须恰为 100。",
  "prov.issue.order": "上限不能小于下限。",
  "prov.tier.recognise": "流出可能性 {p}% 超过 50%，很可能，确认预计负债。",
  "prov.tier.disclose": "可能性 {p}% 在 5% 以上、不超过 50%，不确认，作为或有负债披露。",
  "prov.tier.none": "可能性 {p}% 不超过 5%，极小可能，既不确认也不披露。",
  "prov.estimate": "最佳估计数",
  "prov.basis": "口径",
  "prov.basis.mostLikely": "最可能结果（简化处理，未按 IAS 37 ¶40 调整）",
  "prov.basis.expectedValue": "期望值",
  "prov.basis.midpoint": "区间中点（区间内各点可能性相同）",
  "prov.basis.degenerate": "区间上下限相等（金额确定）",
  "prov.figure.bestEstimate": "最佳估计数",
  "prov.figure.disclosed": "披露的财务影响估计",
  "prov.figure.none": "最佳估计数（不确认、不披露）",
  "prov.discounting": "折现",
  "prov.figure.carrying": "账面金额（现值）",
  "prov.figure.firstYearInterest": "首年利息",
  "prov.reimbursementTable": "补偿",
  "prov.figure.reimbursementAsset": "补偿资产",
  "prov.notApplicable": "不适用",
  "prov.undiscounted": "不适用（不折现）",
  "prov.note.discounted":
    "按现值计量，账面金额 {carrying} 低于最佳估计数，首年确认利息 {interest}。",
  "prov.note.undiscounted": "当期支付，不折现，因此没有利息需要确认。",
  "prov.note.discountNoEffect":
    "按现值计量，但折现后金额按分舍入仍等于最佳估计数：账面金额 {carrying}，首年利息 {interest}。",
  "prov.note.asset": "补偿基本确定，单独确认资产 {asset}，不冲减预计负债。",
  "prov.note.capped": "补偿资产以预计负债账面金额为限。",
} as const satisfies Record<ProvisionsKey, string>;

export type ProvisionsText = PageText<ProvisionsKey>;
export type { ProvisionsKey };

/** The page's text function: its own keys, else the shared label. */
export const provisionsText = (language: Language): ProvisionsText =>
  pageText({ zh: provisionsZh, en: provisionsEn }, language);
