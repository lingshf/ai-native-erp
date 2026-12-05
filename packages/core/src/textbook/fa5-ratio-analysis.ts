// FA-5 (FAMA §2.1, FAMA-14, D922): reading FA-2's January statements with 11 ratios and the
// DuPont analysis. It has no data of its own; every expected value is a hand-calculated constant
// from FA-2's adjusted balance sheet (D841), never computed by the system under test.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** One ratio as the `statements` context sends it: amounts without separators, display layer. */
export interface RatioExpectation {
  readonly status: "value";
  readonly numerator: string;
  readonly denominator: string;
  readonly display: string;
}
export interface RatioAnalysisScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** FA-2's report groups that the ratios read, closing balances in company units. */
  readonly groups: Readonly<Record<string, string>>;
  /** The `statements` context's `ratios` key (D922 ⑦): the 11 ratios in order, then `dupont`. */
  readonly expected: {
    readonly ratios: Readonly<Record<string, RatioExpectation>>;
    readonly dupont: {
      readonly status: "value";
      readonly netMargin: string;
      readonly assetTurnover: string;
      readonly equityMultiplier: string;
      readonly product: string;
    };
  };
}

const value = (numerator: string, denominator: string, display: string): RatioExpectation => ({
  status: "value",
  numerator,
  denominator,
  display,
});

export const fa5RatioAnalysis: RatioAnalysisScenario = {
  id: "FA-5",
  title: "青禾文具商行一月：财务报表分析（比率与杜邦分析） / Financial statement analysis",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["13 Financial Statement Analysis"] },
    { book: "chuji-shiwu", chapters: ["第八章 财务报告"] },
    { book: "cpa-caiwu-chengben", chapters: ["第二章 财务报表分析"] },
  ],
  // Opening balances are all 0, so each average is half the closing balance.
  groups: {
    cash: "9740.00",
    receivables: "847.60",
    inventory: "600.00",
    otherAssets: "260.00",
    taxLiabilities: "327.60",
    sales: "2520.00",
    costOfSales: "1400.00",
  },
  expected: {
    ratios: {
      currentRatio: value("11447.60", "327.60", "34.94"),
      quickRatio: value("10587.60", "327.60", "32.32"),
      debtRatio: value("327.60", "11447.60", "2.86%"),
      grossMargin: value("1120.00", "2520.00", "44.44%"),
      netMargin: value("1120.00", "2520.00", "44.44%"),
      returnOnAssets: value("1120.00", "5723.80", "19.57%"),
      returnOnEquity: value("1120.00", "5560.00", "20.14%"),
      inventoryTurnover: value("1400.00", "300.00", "4.67"),
      receivablesTurnover: value("2520.00", "423.80", "5.95"),
      assetTurnover: value("2520.00", "5723.80", "0.44"),
      equityMultiplier: value("5723.80", "5560.00", "1.03"),
    },
    dupont: {
      status: "value",
      netMargin: "44.44%",
      assetTurnover: "0.44",
      equityMultiplier: "1.03",
      product: "20.14%",
    },
  },
};

/**
 * D922 two-layer fixture: FA-5 with net profit 1,000.00 instead of 1,120.00 (groups unchanged).
 * Exact: 1000 ÷ 5560 = 17.9856…% → 17.99%. Rounded factors: 39.68% × 0.44 × 1.03 = 17.983…% →
 * 17.98%. A page or function that multiplies the display layer shows the wrong figure.
 */
export const fa5DupontFixture = {
  profit: "1000.00",
  product: "17.99%",
  displayLayerProduct: "17.98%",
} as const;
