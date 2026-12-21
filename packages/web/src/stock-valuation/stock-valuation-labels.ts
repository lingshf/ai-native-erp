// FAMA-72 (D1290): the stock-valuation page's Chinese text and its text function; the English
// text is stock-valuation-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type StockValuationKey, stockValuationEn } from "./stock-valuation-labels-en.ts";

export const stockValuationZh = {
  "sv.title": "股票价值评估",
  "sv.results": "计算结果",
  "sv.description":
    "评估股利零增长或每年按固定比率增长的普通股：用下一年股利除以必要报酬率与增长率之差得到每股价值，再与市场价格比较；每个数字都可以手算复核。",
  "sv.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "sv.privacy":
    "发送给 AI：发送最近一期每股股利、股利增长率、必要报酬率与市场价格，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "sv.teachingTitle": "教学提示",
  "sv.teachingSummary":
    "股票价值是未来各年股利的现值。零增长或固定增长时，它等于下一年股利除以必要报酬率与增长率之差；值不值得购买比较价值与市场价格。",
  "sv.inputs": "输入",
  "sv.assume.scope":
    "本页只评估股利零增长或每年按固定比率增长、永续持有的普通股，估值时点为刚发放完最近一期股利之后。",
  "sv.assume.value":
    "股票价值 V 为未来各年股利按必要报酬率折成的现值之和。股利每年按 g 固定增长且 rs > g 时，V = D1 ÷ (rs − g)，其中 D1 = D0 × (1 + g)；g = 0 时 V = D0 ÷ rs（零增长，同一公式的特例）。",
  "sv.assume.decision": "必要报酬率 rs 是投资者要求的报酬率；值不值得购买比较 V 与市场价格 P。",
  "sv.assume.excluded": "不考虑交易费用与税收；不计算预期报酬率；不处理负增长与两阶段增长。",
  "sv.group.market": "股利与市场",
  "sv.dividend": "最近一期每股股利",
  "sv.growthRate": "股利增长率（%）",
  "sv.requiredReturn": "必要报酬率（%）",
  "sv.price": "市场价格",
  "sv.sample": "载入教学样例 MA-31",
  "sv.explain": "解读股票价值评估",
  "sv.pending": "正在解读。",
  "sv.outOfScope": "不在本页范围，先修改输入",
  "sv.fixField": "先修正“{field}”。",
  "sv.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "sv.stale": "输入已更改，请重新解读",
  "sv.issue.required": "请填写。",
  "sv.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "sv.issue.range": "须在 {min} 到 {max} 之间。",
  "sv.rule.growth_not_below_return": "股利增长率不低于必要报酬率，固定增长模型不适用",
  "sv.valuationTable": "估值明细",
  "sv.item": "项目",
  "sv.amount": "金额",
  "sv.signNote": "负数表示价值低于价格。",
  "sv.row.nextDividend": "预计下一年每股股利",
  "sv.row.shareValue": "每股价值",
  "sv.row.price": "减：市场价格",
  "sv.row.valueLessPrice": "价值减价格",
  "sv.exact": "每股价值按精确的下一年股利计算；用表中已舍入的股利重算可能有出入。",
} as const satisfies Record<StockValuationKey, string>;

export type StockValuationText = PageText<StockValuationKey>;
export type { StockValuationKey };

/** The page's text function: its own keys, else the shared label. */
export const stockValuationPageText = (language: Language): StockValuationText =>
  pageText({ zh: stockValuationZh, en: stockValuationEn }, language);
