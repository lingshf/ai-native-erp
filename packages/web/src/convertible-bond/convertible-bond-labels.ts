// FAMA-85 (D1327): the convertible-bond page's Chinese text and its text function; the English
// text is convertible-bond-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type ConvertibleBondKey, convertibleBondEn } from "./convertible-bond-labels-en.ts";

export const convertibleBondZh = {
  "cvb.title": "可转换债券筹资",
  "cvb.description":
    "从投资者的现金流出发，计算各年末的纯债券价值、转换价值与底线价值，判断赎回年份投资者转换还是接受赎回，求税前筹资成本并与普通债券利率、税前股权成本比较；每个数字都可以手算复核。",
  "cvb.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "cvb.privacy":
    "发送给 AI：发送债券条款、转换与赎回条款、普通债券利率、税率与股权成本，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "cvb.teachingTitle": "教学提示",
  "cvb.teachingSummary":
    "可转换债券的税前筹资成本高于普通债券利率投资者才会购买，低于税前股权成本发行人才会发行。",
  "cvb.inputs": "输入",
  "cvb.assume.scope":
    "本页站在投资者角度：每年年末收到利息，赎回年份取转换价值与赎回价格中的较高者。",
  "cvb.assume.units":
    "利率类字段填百分数（“10%”填 10），金额按每张债券填写，期限、转换比率与赎回年份填整数。",
  "cvb.faceValue": "每张面值",
  "cvb.issuePrice": "每张发行价格",
  "cvb.couponRate": "票面利率（%）",
  "cvb.term": "期限（年）",
  "cvb.conversionRatio": "转换比率（股/张）",
  "cvb.sharePrice": "当前股价",
  "cvb.growthRate": "股价年增长率（%）",
  "cvb.callYear": "赎回年份（第几年末）",
  "cvb.callPrice": "每张赎回价格",
  "cvb.straightRate": "普通债券市场利率（%）",
  "cvb.taxRate": "所得税税率（%）",
  "cvb.equityCost": "普通股资本成本（%）",
  "cvb.sample": "载入教学样例 MA-39",
  "cvb.explain": "解读可转换债券筹资",
  "cvb.pending": "正在解读。",
  "cvb.outOfScope": "不在本页范围，先修改输入",
  "cvb.fixField": "先修正“{field}”。",
  "cvb.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "cvb.stale": "输入已更改，请重新解读",
  "cvb.issue.required": "请填写。",
  "cvb.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "cvb.issue.whole": "请输入整数，最多 20 个字符。",
  "cvb.issue.range": "须在 {min} 到 {max} 之间。",
  "cvb.rule.call_after_term": "赎回年份晚于期限，先修改输入",
  "cvb.rule.range_empty": "税前股权成本不高于普通债券利率，没有可接受区间，先修改输入",
  "cvb.rule.irr_not_positive": "投资者现金流合计不超过发行价格，税前筹资成本不为正，先修改输入",
  "cvb.rule.irr_out_of_range": "税前筹资成本高于 1,000%，超出本页范围，先修改输入",
  "cvb.results": "计算结果",
  "cvb.years": "各年末价值",
  "cvb.yearEnd": "年末",
  "cvb.straightValue": "纯债券价值",
  "cvb.conversionValue": "转换价值",
  "cvb.floorValue": "底线价值",
  "cvb.financing": "筹资成本",
  "cvb.item": "项目",
  "cvb.value": "值",
  "cvb.row.coupon": "每年利息",
  "cvb.row.investorReceives": "第 {k} 年末投资者所得",
  "cvb.row.preTaxCost": "税前筹资成本（%）",
  "cvb.row.preTaxEquityCost": "税前股权成本（%）",
  "cvb.simplified": "教学简化：",
  "cvb.simplified.timing":
    "每年年末付息一次；第 k 年末发行人按赎回价格赎回，投资者在转换与接受赎回中取较高者，之后不再有现金流；不考虑发行费用与提前转换；",
  "cvb.simplified.growth": "股价按固定的年增长率增长：第 t 年末股价 = 当前股价 × (1 + g)^t；",
  "cvb.simplified.tie": "转换价值不高于赎回价格时视为接受赎回（相等也接受赎回）；",
  "cvb.simplified.floor":
    "纯债券价值按普通债券市场利率折现剩余的利息与面值；底线价值取纯债券价值与转换价值中的较大者；",
  "cvb.simplified.rounding":
    "税前筹资成本是投资者现金流的内含报酬率，显示到 0.01%；可接受区间按精确值比较，所以显示值与普通债券利率或税前股权成本相同时，也可能判为在区间内或区间外；",
  "cvb.simplified.equity": "税前股权成本 = 普通股资本成本 ÷（1 − 所得税税率）；",
  "cvb.simplified.left":
    "不拆分负债成分与权益成分，不做会计分录（发行方核算见 FA-19），不涉及每股收益的稀释（见 FA-23）。",
} as const satisfies Record<ConvertibleBondKey, string>;

export type ConvertibleBondText = PageText<ConvertibleBondKey>;
export type { ConvertibleBondKey };

/** The page's text function: its own keys, else the shared label. */
export const convertibleBondPageText = (language: Language): ConvertibleBondText =>
  pageText({ zh: convertibleBondZh, en: convertibleBondEn }, language);
