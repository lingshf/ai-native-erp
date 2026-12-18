import type {
  FundingNeedForecastClaims,
  FundingNeedForecastFinancing,
  FundingNeedForecastOffsets,
  FundingNeedForecastSales,
} from "./funding-need-forecast-claims.ts";

// FAMA-70 (D1278 ④, D1288, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English. The page, the demo answer and the Copilot instruction take
// their sentences from here, chosen only by `result.claims`, so the three surfaces cannot say
// different things. ΔS and E are quoted unsigned (the words carry the direction); N is signed,
// which only the surplus sentence can show. When F = RE = 0 (`offsets` absent) the financing
// sentence leaves out the clause quoting them.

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
  readonly financing: Record<FundingNeedForecastFinancing, Record<FundingNeedForecastOffsets, Say>>;
  /** Why falling sales still need external funds (D1288): said only for decrease·need. */
  readonly reason: string;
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
    need: {
      present: (f) =>
        `融资总需求 ${f.totalFinancingNeed} 先由可动用的金融资产 ${f.financialAssets} 和留存收益增加 ${f.retainedEarningsIncrease} 满足，还需外部融资 ${f.externalFinancingSize}。`,
      absent: (f) => `融资总需求 ${f.totalFinancingNeed} 全部需外部融资。`,
    },
    surplus: {
      present: (f) =>
        `融资总需求 ${f.totalFinancingNeed} 减去可动用的金融资产 ${f.financialAssets} 和留存收益增加 ${f.retainedEarningsIncrease} 后，资金剩余 ${f.externalFinancingSize}，无需外部融资。`,
      absent: (f) =>
        `融资总需求为 ${f.totalFinancingNeed}，资金剩余 ${f.externalFinancingSize}，无需外部融资。`,
    },
    none: {
      present: (f) =>
        `融资总需求 ${f.totalFinancingNeed} 恰好由可动用的金融资产 ${f.financialAssets} 和留存收益增加 ${f.retainedEarningsIncrease} 满足，外部融资额为 0.00。`,
      absent: (f) => `融资总需求为 ${f.totalFinancingNeed}，外部融资额为 0.00。`,
    },
  },
  reason: "经营负债减少得更多，净经营资产反而增加。",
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
    need: {
      present: (f) =>
        `Available financial assets (${f.financialAssets}) and the increase in retained earnings (${f.retainedEarningsIncrease}) meet part of the total financing need of ${f.totalFinancingNeed}; ${f.externalFinancingSize} must be raised externally.`,
      absent: (f) =>
        `The total financing need of ${f.totalFinancingNeed} must all be raised externally.`,
    },
    surplus: {
      present: (f) =>
        `The total financing need of ${f.totalFinancingNeed}, less available financial assets (${f.financialAssets}) and the increase in retained earnings (${f.retainedEarningsIncrease}), leaves a surplus of ${f.externalFinancingSize}; no external financing is needed.`,
      absent: (f) =>
        `The total financing need of ${f.totalFinancingNeed} leaves a surplus of ${f.externalFinancingSize}; no external financing is needed.`,
    },
    none: {
      present: (f) =>
        `Available financial assets (${f.financialAssets}) and the increase in retained earnings (${f.retainedEarningsIncrease}) exactly cover the total financing need of ${f.totalFinancingNeed}; external financing is 0.00.`,
      absent: (f) =>
        `The total financing need is ${f.totalFinancingNeed}; external financing is 0.00.`,
    },
  },
  reason: "Spontaneous liabilities fall more, so net operating assets rise.",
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

/** Falling sales need external funds only when liabilities fall more than assets (D1288 ②). */
const saysReason = (claims: FundingNeedForecastClaims) =>
  claims.sales === "decrease" && claims.financing === "need";

/** The claim sentences: the sales change, the reason when there is one, then the financing. */
export function fundingNeedForecastClaimText(
  language: ClaimLanguage,
  claims: FundingNeedForecastClaims,
  figures: FundingNeedForecastClaimFigures,
): readonly string[] {
  const table = words[language];
  const reason = saysReason(claims) ? [table.reason] : [];
  return [
    table.sales[claims.sales](figures),
    ...reason,
    table.financing[claims.financing][claims.offsets](figures),
  ];
}
