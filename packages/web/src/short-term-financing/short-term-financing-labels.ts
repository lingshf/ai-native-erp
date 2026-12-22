// FAMA-81 (D1319): the short-term-financing page's Chinese text and its text function; the
// English text is short-term-financing-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type ShortTermFinancingKey,
  shortTermFinancingEn,
} from "./short-term-financing-labels-en.ts";

export const shortTermFinancingZh = {
  "stf.title": "短期筹资决策",
  "stf.description":
    "比较放弃现金折扣的成本与短期借款的实际利率，按本页口径给出借款享受折扣还是放弃折扣；每个数字都可以手算复核。",
  "stf.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "stf.privacy":
    "发送给 AI：发送现金折扣率、折扣期、信用期、短期借款名义年利率与补偿性余额比例，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "stf.teachingTitle": "教学提示",
  "stf.teachingSummary":
    "放弃折扣相当于以很高的年利率向供应商借钱；银行借款扣除补偿性余额后的实际利率更低时，应借款在折扣期内付款。",
  "stf.inputs": "输入",
  "stf.assume.scope": "本页站在买方角度，比较放弃现金折扣的成本与短期借款的实际利率。",
  "stf.assume.units":
    "现金折扣率、名义年利率与补偿性余额比例填百分数（“2%”填 2），折扣期与信用期填整数天数。",
  "stf.discountRate": "现金折扣率（%）",
  "stf.discountDays": "折扣期（天）",
  "stf.creditDays": "信用期（天）",
  "stf.loanRate": "短期借款名义年利率（%）",
  "stf.compensatingBalance": "补偿性余额比例（%）",
  "stf.sample": "载入教学样例 MA-37",
  "stf.explain": "解读短期筹资决策",
  "stf.pending": "正在解读。",
  "stf.outOfScope": "不在本页范围，先修改输入",
  "stf.fixField": "先修正“{field}”。",
  "stf.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "stf.stale": "输入已更改，请重新解读",
  "stf.issue.required": "请填写。",
  "stf.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "stf.issue.whole": "请输入整数，最多 20 个字符。",
  "stf.issue.range": "须在 {min} 到 {max} 之间。",
  "stf.rule.credit_not_after_discount": "信用期不晚于折扣期，先修改输入",
  "stf.results": "计算结果",
  "stf.item": "项目",
  "stf.value": "值",
  "stf.comparison": "筹资成本比较",
  "stf.row.forgoCost": "放弃现金折扣的成本（%）",
  "stf.row.usableShare": "实际可用借款比例（%）",
  "stf.row.effectiveLoanRate": "短期借款实际利率（%）",
  "stf.simplified": "教学简化：",
  "stf.simplified.year": "一年按 360 天计算；",
  "stf.simplified.oneTier":
    "只考虑一个折扣档（如“2/10，n/30”）：折扣期内付款享受折扣，否则在信用期末付全款；",
  "stf.simplified.interest":
    "短期借款按收款法付息（到期一次还本付息），补偿性余额不计息；不考虑贴现法、加息法与周转信贷承诺费；",
  "stf.simplified.rounding":
    "各值按精确数计算后各自舍入到 2 位；比较按精确值进行，所以两个结果显示相同时也可能判为“借款享受折扣”；",
  "stf.simplified.left": "不考虑借款手续费、供应商关系与延期付款的信用损失。",
} as const satisfies Record<ShortTermFinancingKey, string>;

export type ShortTermFinancingText = PageText<ShortTermFinancingKey>;
export type { ShortTermFinancingKey };

/** The page's text function: its own keys, else the shared label. */
export const shortTermFinancingPageText = (language: Language): ShortTermFinancingText =>
  pageText({ zh: shortTermFinancingZh, en: shortTermFinancingEn }, language);
