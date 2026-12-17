import type {
  FundingNeedForecastClaims,
  FundingNeedForecastFinancing,
  FundingNeedForecastSales,
} from "./funding-need-forecast-claims.ts";

// FAMA-70 (D1278 ④, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English. The page, the demo answer and the Copilot instruction take
// their sentences from here, chosen only by `result.claims`, so the three surfaces cannot say
// different things. ΔS and E are quoted unsigned (the words carry the direction); N is signed,
// which only the surplus sentence can show.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface FundingNeedForecastClaimFigures {
  /** |ΔS|. */
  readonly salesChangeSize: string;
  /** N, signed. */
  readonly totalFinancingNeed: string;
  /** F. */
  readonly financialAssets: string;
  /** RE. */
  readonly retainedEarningsIncrease: string;
  /** |E|. */
  readonly externalFinancingSize: string;
}
type Say = (figures: FundingNeedForecastClaimFigures) => string;
interface Language {
  readonly sales: Record<FundingNeedForecastSales, Say>;
  readonly financing: Record<FundingNeedForecastFinancing, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  sales: {
    increase: (f) =>
      `预计销售收入比基期增加 ${f.salesChangeSize}，经营资产与经营负债按销售百分比同比例增加。`,
    decrease: (f) =>
      `预计销售收入比基期减少 ${f.salesChangeSize}，经营资产与经营负债按销售百分比同比例减少。`,
    unchanged: () => "预计销售收入与基期相同，经营资产与经营负债不变。",
  },
  financing: {
    need: (f) =>
      `融资总需求 ${f.totalFinancingNeed} 先由可动用的金融资产 ${f.financialAssets} 和留存收益增加 ${f.retainedEarningsIncrease} 满足，还需外部融资 ${f.externalFinancingSize}。`,
    surplus: (f) =>
      `融资总需求 ${f.totalFinancingNeed} 减去可动用的金融资产 ${f.financialAssets} 和留存收益增加 ${f.retainedEarningsIncrease} 后，资金剩余 ${f.externalFinancingSize}，无需外部融资。`,
    none: (f) =>
      `融资总需求 ${f.totalFinancingNeed} 恰好由可动用的金融资产 ${f.financialAssets} 和留存收益增加 ${f.retainedEarningsIncrease} 满足，外部融资额为 0.00。`,
  },
  teaching: [
    "销售百分比法假设经营资产和经营负债与销售收入保持稳定的百分比，融资总需求等于净经营资产的增加。",
    "融资总需求先由可动用的金融资产和留存收益增加满足，不足部分才需要外部融资。",
    "留存收益增加等于预计销售收入乘以预计销售净利率，再乘以（1 − 股利支付率）。",
  ],
};

const en: Language = {
  sales: {
    increase: (f) =>
      `Forecast sales rise by ${f.salesChangeSize}; operating assets and spontaneous liabilities rise in proportion.`,
    decrease: (f) =>
      `Forecast sales fall by ${f.salesChangeSize}; operating assets and spontaneous liabilities fall in proportion.`,
    unchanged: () =>
      "Forecast sales equal base sales; operating assets and spontaneous liabilities do not change.",
  },
  financing: {
    need: (f) =>
      `Available financial assets (${f.financialAssets}) and the increase in retained earnings (${f.retainedEarningsIncrease}) meet part of the total financing need of ${f.totalFinancingNeed}; ${f.externalFinancingSize} must be raised externally.`,
    surplus: (f) =>
      `The total financing need of ${f.totalFinancingNeed}, less available financial assets (${f.financialAssets}) and the increase in retained earnings (${f.retainedEarningsIncrease}), leaves a surplus of ${f.externalFinancingSize}; no external financing is needed.`,
    none: (f) =>
      `Available financial assets (${f.financialAssets}) and the increase in retained earnings (${f.retainedEarningsIncrease}) exactly cover the total financing need of ${f.totalFinancingNeed}; external financing is 0.00.`,
  },
  teaching: [
    "Percentage of sales: operating assets and spontaneous liabilities keep a stable share of sales, and the total financing need is the rise in net operating assets.",
    "Available financial assets and the increase in retained earnings meet it first; only the rest is raised externally.",
    "Retained earnings rise by forecast sales × net profit margin × (1 − payout ratio).",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const fundingNeedForecastTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read; amounts as decimal strings. */
export interface FundingNeedForecastClaimSource {
  readonly salesChange: string;
  readonly totalFinancingNeed: string;
  readonly retainedEarningsIncrease: string;
  readonly externalFinancing: string;
}

const unsigned = (value: string) => value.replace(/^-/u, "");

/**
 * The figures the sentences quote: amounts passed through `format` (the page groups digits);
 * F is the input's normalised text.
 */
export function fundingNeedForecastClaimFigures(
  result: FundingNeedForecastClaimSource,
  financialAssets: string,
  format: (value: string) => string = (value) => value,
): FundingNeedForecastClaimFigures {
  return {
    salesChangeSize: format(unsigned(result.salesChange)),
    totalFinancingNeed: format(result.totalFinancingNeed),
    financialAssets: format(financialAssets),
    retainedEarningsIncrease: format(result.retainedEarningsIncrease),
    externalFinancingSize: format(unsigned(result.externalFinancing)),
  };
}

/** The claim sentences: the sales change, then the financing. */
export function fundingNeedForecastClaimText(
  language: ClaimLanguage,
  claims: FundingNeedForecastClaims,
  figures: FundingNeedForecastClaimFigures,
): readonly string[] {
  const table = words[language];
  return [table.sales[claims.sales](figures), table.financing[claims.financing](figures)];
}
