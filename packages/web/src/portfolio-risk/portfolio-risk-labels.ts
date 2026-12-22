// FAMA-83 (D1322): the portfolio-risk page's Chinese text and its text function; the English
// text is portfolio-risk-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type PortfolioRiskKey, portfolioRiskEn } from "./portfolio-risk-labels-en.ts";

export const portfolioRiskZh = {
  "ptf.title": "投资组合的风险与报酬",
  "ptf.description":
    "计算两种证券组成的投资组合的预期报酬率与标准差，并与两种证券标准差的加权平均、两种证券中较低的标准差比较，说明组合分散了多少风险；每个数字都可以手算复核。",
  "ptf.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "ptf.privacy":
    "发送给 AI：发送两种证券的预期报酬率与标准差、投资于 A 的比例与相关系数，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "ptf.teachingTitle": "教学提示",
  "ptf.teachingSummary":
    "组合的预期报酬率是加权平均，组合的标准差却在相关系数小于 1 时低于加权平均：这就是投资组合分散风险的作用。",
  "ptf.inputs": "输入",
  "ptf.assume.scope": "本页由证券 A、B 两种风险证券组成组合，不投资于 A 的部分都投资于 B。",
  "ptf.assume.units":
    "预期报酬率、标准差与投资于 A 的比例填百分数（“10%”填 10），相关系数填 −1 到 1 之间的数，只有相关系数可以带负号。",
  "ptf.returnA": "证券 A 预期报酬率（%）",
  "ptf.stdDevA": "证券 A 标准差（%）",
  "ptf.returnB": "证券 B 预期报酬率（%）",
  "ptf.stdDevB": "证券 B 标准差（%）",
  "ptf.weightA": "投资于 A 的比例（%）",
  "ptf.correlation": "相关系数",
  "ptf.sample": "载入教学样例 MA-38",
  "ptf.explain": "解读投资组合的风险与报酬",
  "ptf.pending": "正在解读。",
  "ptf.fixField": "先修正“{field}”。",
  "ptf.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "ptf.stale": "输入已更改，请重新解读",
  "ptf.issue.required": "请填写。",
  "ptf.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "ptf.issue.range": "须在 {min} 到 {max} 之间。",
  "ptf.results": "计算结果",
  "ptf.item": "项目",
  "ptf.value": "值",
  "ptf.table": "组合的报酬与标准差",
  "ptf.row.weightB": "投资于 B 的比例（%）",
  "ptf.row.portfolioReturn": "组合预期报酬率（%）",
  "ptf.row.portfolioStdDev": "组合标准差（%）",
  "ptf.row.weightedStdDev": "加权平均标准差（%）",
  "ptf.simplified": "教学简化：",
  "ptf.simplified.twoSecurities":
    "只有证券 A、B 两种风险证券；投资于 B 的比例 = 1 − 投资于 A 的比例；",
  "ptf.simplified.noShort": "不允许卖空，也不借款：投资比例在 0% 到 100% 之间；",
  "ptf.simplified.given": "预期报酬率、标准差与相关系数都是给定值，本页不从历史数据估计；",
  "ptf.simplified.rounding":
    "各值按精确数计算后各自舍入到 2 位；比较按精确值进行（比较的是平方，精确到整数），所以两个结果显示相同时也可能判为不同；",
  "ptf.simplified.left": "不涉及资本资产定价模型与 β 系数，不画有效边界与资本市场线。",
} as const satisfies Record<PortfolioRiskKey, string>;

export type PortfolioRiskText = PageText<PortfolioRiskKey>;
export type { PortfolioRiskKey };

/** The page's text function: its own keys, else the shared label. */
export const portfolioRiskPageText = (language: Language): PortfolioRiskText =>
  pageText({ zh: portfolioRiskZh, en: portfolioRiskEn }, language);
