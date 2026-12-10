// FAMA-41 (D1103): the revenue recognition page's Chinese text and its text function; the English
// text is revenue-recognition-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "../management/page-text.ts";
import { type RevenueKey, revenueRecognitionEn } from "./revenue-recognition-labels-en.ts";

export const revenueRecognitionZh = {
  "revenue.title": "收入确认五步法",
  "revenue.description":
    "识别合同、识别履约义务、确定交易价格、按单独售价比例分摊、在履约时确认收入。输入一份合同，看到每项履约义务分到的交易价格、截至期末累计确认的收入，以及已收对价与已确认收入的差额。",
  "revenue.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "revenue.privacy":
    "发送给 AI：发送你填的交易价格、各项履约义务的单独售价、履约方式与进度、已收对价和本页计算结果。不发履约义务名称、公司名称、科目余额、凭证、台账数据与样例编号。",
  "revenue.teachingTitle": "教学提示",
  "revenue.teachingSummary":
    "交易价格按单独售价比例分摊，用最大余额法分到分，合计恰好等于交易价格；时段义务的收入 = 分摊额 × 累计进度，只舍入一次。已到期未收的对价不在本页范围。",
  "revenue.inputs": "输入",
  "revenue.scopeNote":
    "交易价格由你在页外确定后输入，本页不估计可变对价；时段义务的累计进度由你输入，本页不推算。",
  "revenue.field.transactionPrice": "交易价格",
  "revenue.field.received": "截至期末已收对价",
  "revenue.obligations": "履约义务（1–5 项）",
  "revenue.obligation": "履约义务 {n}",
  "revenue.field.name": "名称（仅本页显示）",
  "revenue.field.ssp": "单独售价",
  "revenue.field.method": "履约方式",
  "revenue.method.point": "某一时点",
  "revenue.method.over": "某一时段",
  "revenue.field.satisfied": "已履约（仅时点）",
  "revenue.field.progress": "累计进度 %（仅时段）",
  "revenue.addRow": "添加履约义务",
  "revenue.removeRow": "删除履约义务 {n}",
  "revenue.sample": "载入 FA-21",
  "revenue.issue.required": "请填写。",
  "revenue.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "revenue.issue.too_small": "不能小于 {min}。",
  "revenue.issue.too_large": "不能超过 {max}。",
  "revenue.issue.not_applicable.progress": "时点义务不填进度。",
  "revenue.issue.not_applicable.satisfied": "时段义务按进度确认，不勾“已履约”。",
  "revenue.results": "结果",
  "revenue.explain": "解读收入确认",
  "revenue.incomplete": "填完全部输入即显示结果。",
  "revenue.fixFields": "先修正标红的输入，AI 只解读完整的输入。",
  "revenue.pending": "正在解读。",
  "revenue.stale": "输入已更改，请重新解读",
  "revenue.step1.title": "1. 识别合同",
  "revenue.step1": "一份合同，交易价格 {price}，截至期末客户已付 {received}。",
  "revenue.step2.title": "2. 识别履约义务",
  "revenue.step2": "合同含 {count} 项可明确区分的履约义务，按输入顺序编号。",
  "revenue.step3.title": "3. 确定交易价格",
  "revenue.step3": "交易价格 {price}，各项单独售价合计 {sspTotal}。",
  "revenue.discount": "单独售价合计比交易价格多 {amount}，这笔折扣按单独售价比例分摊到各项。",
  "revenue.premium":
    "交易价格高于单独售价合计 {amount}（溢价），同样按单独售价比例分摊到各项。",
  "revenue.step4.title": "4. 分摊交易价格",
  "revenue.step4":
    "每项分到 交易价格 × 单独售价 ÷ 单独售价合计，先取整到分，剩下的几分按余数从大到小各加 1 分，余数相同按输入顺序；合计恰好等于交易价格。",
  "revenue.step5.title": "5. 确认收入",
  "revenue.step5":
    "时点义务已履约即确认全部分摊额，未履约确认 0；时段义务确认 分摊额 × 累计进度，四舍五入到分，只舍入一次。累计确认收入 {total}。",
  "revenue.column.obligation": "履约义务",
  "revenue.column.ssp": "单独售价",
  "revenue.column.share": "比例",
  "revenue.column.allocated": "分摊额",
  "revenue.column.method": "履约方式",
  "revenue.column.progress": "进度",
  "revenue.column.recognised": "累计收入",
  "revenue.total": "合计",
  "revenue.done": "已履约",
  "revenue.notDone": "未履约",
  "revenue.shareNote": "比例列只显示，不参与计算。",
  "revenue.gap.title": "已收对价与已确认收入的差额",
  "revenue.gap.formula": "已收对价 {received} − 累计确认收入 {recognised} = {gap}",
  "revenue.assumption":
    "假设截至期末没有已到期但未收的对价，即客户的无条件付款义务都已付清。",
  "revenue.gap.receivedExceeds": "在上述假设下，差额 {amount} 是合同负债：已收对价超过已确认收入。",
  "revenue.gap.recognisedExceeds":
    "在上述假设下，收入超过已收对价，差额 {amount} 为合同资产或应收账款，取决于收款权是否只随时间流逝而成为无条件。",
  "revenue.gap.equal": "已收对价与已确认收入相等。",
  "revenue.outOfScope": "已到期未收的对价不在本页范围。",
} as const satisfies Record<RevenueKey, string>;

export type RevenueText = PageText<RevenueKey>;
export type { RevenueKey };

/** The page's text function: its own keys, else the shared label. */
export const revenueRecognitionText = (language: Language): RevenueText =>
  pageText({ zh: revenueRecognitionZh, en: revenueRecognitionEn }, language);
