// FAMA-56 (D1195): the cost of capital page's Chinese text and its text function; the English
// text is cost-of-capital-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type CostOfCapitalKey, costOfCapitalEn } from "./cost-of-capital-labels-en.ts";

export const costOfCapitalZh = {
  "coc.title": "加权平均资本成本",
  "coc.results": "计算结果",
  "coc.description":
    "用资本资产定价模型与股利增长模型两种方法估计股权资本成本，算出税后债务成本，再按市场价值权重分别得到两个 WACC，每个数字都可以手算复核。",
  "coc.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "coc.privacy":
    "发送给 AI：发送你填的无风险报酬率、β、市场平均报酬率、股利、股价、增长率、税前债务成本、税率、债务与股权市场价值和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "coc.teachingTitle": "教学提示",
  "coc.teachingSummary":
    "两种股权资本成本估计与税后债务成本各舍入一次到 0.01%；WACC 用精确的市场价值权重计算，只舍入一次。税盾效应按未舍入的债务权重 × (rd − 税后 rd) 计算，可能与显示值相乘或相减的结果不同。",
  "coc.inputs": "输入",
  "coc.assume.sources": "只有债务与普通股两种资本来源，不含优先股；权重按你填的市场价值。",
  "coc.assume.debtRate": "税前债务成本直接输入（通常是到期收益率），本页不计算到期收益率。",
  "coc.assume.dividend":
    "D1 是下一期预计每股股利；只知道本期已付的 D0 时，先按 D1 = D0 × (1 + g) 换算，本页不换算。",
  "coc.assume.rounding":
    "股利增长模型估计舍入前总大于 g，舍入到 0.01 个百分点后显示值可能等于 g，这只是显示精度。",
  "coc.capm": "股权资本成本：CAPM",
  "coc.ddm": "股权资本成本：股利增长模型",
  "coc.debt": "债务与资本结构",
  "coc.riskFree": "无风险报酬率 Rf（%）",
  "coc.beta": "贝塔系数 β",
  "coc.marketReturn": "市场平均报酬率 Rm（%）",
  "coc.dividend": "下一期预计每股股利 D1",
  "coc.price": "当前每股价格 P0",
  "coc.growth": "股利固定增长率 g（%）",
  "coc.debtRate": "税前债务成本 rd（%）",
  "coc.taxRate": "所得税税率 T（%）",
  "coc.debtValue": "债务市场价值 D",
  "coc.equityValue": "股权市场价值 E",
  "coc.sample": "载入教学样例 MA-23",
  "coc.explain": "解读加权平均资本成本",
  "coc.pending": "正在解读。",
  "coc.fixFields": "先修正输入",
  "coc.incomplete": "填完全部输入即显示结果。",
  "coc.stale": "输入已更改，请重新解读",
  "coc.issue.required": "请填写。",
  "coc.issue.invalid": "请输入数字，最多 2 位小数。",
  "coc.issue.range": "须在 {min} 到 {max} 之间。",
  "coc.issue.belowRiskFree": "市场平均报酬率不能低于无风险报酬率。",
  "coc.estimate": "估计方法",
  "coc.equityCost": "股权资本成本",
  "coc.wacc": "WACC",
  "coc.capmRow": "CAPM",
  "coc.ddmRow": "股利增长模型",
  "coc.afterTaxDebt": "税后债务成本",
  "coc.debtWeight": "债务权重",
  "coc.equityWeight": "股权权重",
  "coc.taxShield": "税盾效应（百分点）",
} as const satisfies Record<CostOfCapitalKey, string>;

export type CostOfCapitalText = PageText<CostOfCapitalKey>;
export type { CostOfCapitalKey };

/** The page's text function: its own keys, else the shared label. */
export const costOfCapitalText = (language: Language): CostOfCapitalText =>
  pageText({ zh: costOfCapitalZh, en: costOfCapitalEn }, language);
