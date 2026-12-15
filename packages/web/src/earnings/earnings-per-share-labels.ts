// FAMA-46 (D1135): the earnings per share page's Chinese text and its text function; the English
// text is earnings-per-share-labels-en.ts, beside it so each file stays within 250 lines.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type EpsKey, earningsPerShareEn } from "./earnings-per-share-labels-en.ts";

export const earningsPerShareZh = {
  "eps.title": "每股收益",
  "eps.description":
    "由净利润、优先股股利与普通股加权平均股数算出基本每股收益，再按增量每股收益从小到大逐项试加期权与可转换债券，算出稀释每股收益，每个数字都可以手算复核。",
  "eps.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "eps.privacy":
    "发送给 AI：发送你填的利润、股数、股数变动、期权与可转换债券数据和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "eps.teachingTitle": "教学提示",
  "eps.teachingSummary":
    "稀释每股收益假定会使每股收益下降的潜在普通股都已发行：按增量每股收益从小到大逐项试加，加入后每股收益严格下降才纳入，所以稀释每股收益不会高于基本每股收益。期权、可转换债券是否稀释都只看试加结果；亏损时它们都是反稀释的。",
  "eps.inputs": "输入",
  "eps.profit": "本年净利润",
  "eps.preferredDividends": "本年优先股股利",
  "eps.openingShares": "期初普通股股数",
  "eps.changes": "股数变动（0–4 行，月初生效）",
  "eps.change": "变动 {n}",
  "eps.field.month": "生效月份",
  "eps.field.shares": "股数（正数发行，负数回购）",
  "eps.options": "认股期权（0–2 份）",
  "eps.field.count": "期权数量",
  "eps.field.exercisePrice": "行权价",
  "eps.field.averagePrice": "当期平均市价",
  "eps.convertibles": "可转换债券（0–2 份）",
  "eps.field.interest": "本年利息费用",
  "eps.field.taxRate": "所得税税率（%）",
  "eps.field.convertShares": "可转换股数",
  "eps.add.changes": "添加股数变动",
  "eps.add.options": "添加认股期权",
  "eps.add.convertibles": "添加可转换债券",
  "eps.remove": "删除 {code}",
  "eps.sample": "载入教学样例 FA-23",
  "eps.assumptions":
    "本页假定期权与可转换债券全年在外流通；不含送股、拆股的追溯调整、持续经营净利润的控制数与或有可发行股份。",
  "eps.issue.required": "请填写。",
  "eps.issue.invalid": "请输入数字，最多 2 位小数。",
  "eps.issue.integer": "请输入整数。",
  "eps.issue.range": "须在 {min} 到 {max} 之间。",
  "eps.issue.wholeRange": "须为 {min} 到 {max} 的整数。",
  "eps.issue.signedShares": "须为非零整数，绝对值不超过 {max}。",
  "eps.issue.taxRate": "须在 0 到 100 之间，最多 2 位小数。",
  "eps.issue.shares_not_positive": "按月份累计到 {code} 后，在外流通股数不大于 0。",
  "eps.results": "计算结果",
  "eps.explain": "解读每股收益",
  "eps.incomplete": "填完全部输入即显示结果。",
  "eps.fixFields": "先修正输入",
  "eps.pending": "正在解读。",
  "eps.stale": "输入已更改，请重新解读",
  "eps.figure.available": "归属普通股的净利润",
  "eps.figure.weightedShares": "普通股加权平均股数",
  "eps.figure.basic": "基本每股收益",
  "eps.figure.diluted": "稀释每股收益",
  "eps.process": "稀释过程",
  "eps.column.order": "序",
  "eps.column.item": "项目",
  "eps.column.incrementalEarnings": "增量收益",
  "eps.column.incrementalShares": "增量股数",
  "eps.column.incrementalEps": "增量每股收益",
  "eps.column.epsAfter": "加入后每股收益",
  "eps.column.conclusion": "结论",
  "eps.conclusion.included": "有稀释性，纳入",
  "eps.conclusion.excluded": "反稀释（每股收益上升），剔除",
  "eps.conclusion.noEffect": "每股收益不变，不纳入",
  "eps.conclusion.unranked": "平均市价不高于行权价，不参与计算",
  "eps.processNote": "按增量每股收益从小到大逐项加入，只纳入使每股收益下降的项目。",
  "eps.noPotential": "没有期权或可转换债券。",
  "eps.noneDilutive": "没有项目具有稀释性，稀释每股收益等于基本每股收益。",
  "eps.lossNote": "亏损时，潜在普通股会减少每股亏损，属于反稀释，全部剔除。",
  "eps.rules": "怎样计算",
  "eps.rule.weighted": "加权平均股数 = 期初股数 + Σ 变动股数 × (13 − 生效月份) ÷ 12。",
  "eps.rule.basic": "基本每股收益 = (净利润 − 优先股股利) ÷ 加权平均股数。",
  "eps.rule.option": "期权的增量股数 = 数量 − 数量 × 行权价 ÷ 平均市价，增量收益为 0。",
  "eps.rule.convertible": "可转换债券的增量收益 = 利息 × (1 − 税率)，增量股数 = 可转换股数。",
  "eps.rule.order":
    "按增量每股收益从小到大逐项试加（相同按 O1、O2、C1、C2），加入后每股收益严格下降才纳入，相等也剔除；亏损时由同一规则全部剔除。",
  "eps.rule.exact":
    "判定一律用精确值，显示相同的两位小数，精确值可能不同；只在显示时四舍五入（远离零）保留两位。",
} as const satisfies Record<EpsKey, string>;

export type EpsText = PageText<EpsKey>;
export type { EpsKey };

/** The page's text function: its own keys, else the shared label. */
export const earningsPerShareText = (language: Language): EpsText =>
  pageText({ zh: earningsPerShareZh, en: earningsPerShareEn }, language);
