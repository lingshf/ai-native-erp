// FAMA-78 (D1312): the option-valuation page's Chinese text and its text function; the English
// text is option-valuation-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type OptionValuationKey, optionValuationEn } from "./option-valuation-labels-en.ts";

export const optionValuationZh = {
  "ov.title": "期权价值评估",
  "ov.description":
    "用单期二叉树，按复制原理与风险中性原理为一份股票欧式看涨期权估值，并用平价关系得到同一执行价格的看跌期权价值；每个数字都可以手算复核。",
  "ov.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "ov.privacy":
    "发送给 AI：发送股票现价、上行幅度、下行幅度、执行价格与一期无风险利率，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "ov.teachingTitle": "教学提示",
  "ov.teachingSummary":
    "买入 H 股股票并借入 B，到期价值与看涨期权相同，所以期权价值等于这个组合的成本；按风险中性概率折现得到同一个价值。",
  "ov.inputs": "输入",
  "ov.assume.scope":
    "本页用单期二叉树为一份欧式看涨期权估值，并用平价关系得到同一执行价格、同一到期日的欧式看跌期权价值。",
  "ov.assume.moves":
    "下行幅度填正数（“下行 20%”填 20）。无风险利率是一期的利率，不是年利率，须低于上行幅度。",
  "ov.stockPrice": "股票现价",
  "ov.upMove": "上行幅度（%）",
  "ov.downMove": "下行幅度（%）",
  "ov.strikePrice": "执行价格",
  "ov.riskFreeRate": "一期无风险利率（%）",
  "ov.sample": "载入教学样例 MA-35",
  "ov.explain": "解读期权价值评估",
  "ov.pending": "正在解读。",
  "ov.outOfScope": "不在本页范围，先修改输入",
  "ov.fixField": "先修正“{field}”。",
  "ov.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "ov.stale": "输入已更改，请重新解读",
  "ov.issue.required": "请填写。",
  "ov.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "ov.issue.range": "须在 {min} 到 {max} 之间。",
  "ov.rule.rate_not_below_up_move": "无风险利率不低于上行幅度，先修改输入",
  "ov.results": "计算结果",
  "ov.item": "项目",
  "ov.value": "值",
  "ov.payoffs": "到期股价与期权价值",
  "ov.replication": "复制组合",
  "ov.riskNeutral": "风险中性与看跌期权",
  "ov.row.upPrice": "上行股价",
  "ov.row.downPrice": "下行股价",
  "ov.row.upPayoff": "上行时看涨期权到期价值",
  "ov.row.downPayoff": "下行时看涨期权到期价值",
  "ov.row.hedgeRatio": "套期保值比率（股）",
  "ov.row.borrowing": "借款",
  "ov.row.callValue": "看涨期权价值（套期保值比率 × 现价 − 借款）",
  "ov.row.upProbability": "风险中性上行概率",
  "ov.row.putValue": "看跌期权价值",
  "ov.row.intrinsicValue": "看涨期权内在价值",
  "ov.row.timeValue": "看涨期权时间价值",
  "ov.simplified": "教学简化：",
  "ov.simplified.period": "只有一期：到期时股价要么上行 u%，要么下行 d%；",
  "ov.simplified.frictions": "期内不发放股利，没有交易成本与税；",
  "ov.simplified.rate": "无风险利率 r 是一期的利率（不是年利率），可按该利率借入或贷出；",
  "ov.simplified.european": "期权只能在到期日行权（欧式）；",
  "ov.simplified.rounding":
    "各值按精确数计算后各自舍入到 2 位（H 与 p 到 4 位）；用表中已舍入的数相乘相减，结果可能差几分；",
  "ov.simplified.probability": "上行概率显示到 4 位小数；它非常小时会显示 0.0000，精确值仍大于 0。",
} as const satisfies Record<OptionValuationKey, string>;

export type OptionValuationText = PageText<OptionValuationKey>;
export type { OptionValuationKey };

/** The page's text function: its own keys, else the shared label. */
export const optionValuationPageText = (language: Language): OptionValuationText =>
  pageText({ zh: optionValuationZh, en: optionValuationEn }, language);
