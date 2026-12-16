// FA-32 (FAMA-63, D1251): foreign-currency statement translation (CAS 19, article 12). 甲公司 owns
// 100% of 乙公司, whose functional currency is the US dollar. At 31 December 20×4 乙公司 has
// assets of 2,000,000, liabilities of 800,000 and paid-in capital of 1,000,000 dollars, and earned
// 150,000 dollars this year with no appropriation. The capital came in at 6.80, the year's average
// rate is 7.05 and the closing rate 7.10; last year's translated statement carried retained
// earnings of 345,000 yuan and a translation difference of 152,500 yuan (credit). This year's
// difference is 165,000.00, credited to other comprehensive income. The PO's own data in the style
// of textbook examples; every expected value is a hand-calculated constant checked by an
// exact-fraction script (design/tasks/FAMA-63-evidence), never computed by the system under test.
import type {
  FxStatementTranslationContrast,
  FxStatementTranslationExpectation,
  FxStatementTranslationFieldErrorCase,
  FxStatementTranslationSampleClaims,
  FxStatementTranslationSampleInputs,
  FxStatementTranslationScenario,
} from "./fx-statement-translation-types.ts";

export const fa32Inputs = {
  totalAssets: "2000000.00",
  totalLiabilities: "800000.00",
  paidInCapital: "1000000.00",
  netProfit: "150000.00",
  openingRetainedEarnings: "345000.00",
  openingTranslationDifference: "152500.00",
  closingRate: "7.1000",
  capitalRate: "6.8000",
  averageRate: "7.0500",
} as const satisfies FxStatementTranslationSampleInputs;

export type Fa32Change = Partial<FxStatementTranslationSampleInputs>;

/** The sample with some fields changed, in Tab order; the contrasts change only what they say. */
export function withFa32(change: Fa32Change): FxStatementTranslationSampleInputs {
  return { ...fa32Inputs, ...change };
}

/** The translated lines A′, L′, K′, NP′, RE′, OCI′ and Δ, in the result's order. */
export type Fa32Translated = readonly [string, string, string, string, string, string, string];
/** Owners' equity in yuan, then the foreign retained earnings and owners' equity. */
export type Fa32Equity = readonly [string, string, string];

/** A result from its translated lines, its equities and the claim. */
export function fa32Expectation(
  [assets, liabilities, paidInCapital, netProfit, retained, closing, difference]: Fa32Translated,
  [equity, foreignRetainedEarnings, foreignEquity]: Fa32Equity,
  differenceSign: FxStatementTranslationSampleClaims["differenceSign"],
): FxStatementTranslationExpectation {
  return {
    status: "calculated",
    assets,
    liabilities,
    paidInCapital,
    netProfit,
    closingRetainedEarnings: retained,
    closingTranslationDifference: closing,
    translationDifference: difference,
    equity,
    foreignRetainedEarnings,
    foreignEquity,
    claims: { differenceSign },
  };
}

/** One contrast: the change, its translated lines, its equities and the claim. */
export function fa32Contrast(
  change: Fa32Change,
  lines: Fa32Translated,
  equities: Fa32Equity,
  differenceSign: FxStatementTranslationSampleClaims["differenceSign"],
): FxStatementTranslationContrast {
  return {
    inputs: withFa32(change),
    expected: fa32Expectation(lines, equities, differenceSign),
  };
}

export const fa32FxStatementTranslation: FxStatementTranslationScenario = {
  id: "FA-32",
  title: "外币报表折算 / Foreign-currency statement translation",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["外币折算"] }],
  inputs: fa32Inputs,
  expected: fa32Expectation(
    [
      "14200000.00",
      "5680000.00",
      "6800000.00",
      "1057500.00",
      "1402500.00",
      "317500.00",
      "165000.00",
    ],
    ["8520000.00", "200000.00", "1200000.00"],
    "gain",
  ),
};

/** Cases n1–n3: the inputs and every issue they raise, in Tab order. */
export const fa32FieldErrors: readonly FxStatementTranslationFieldErrorCase[] = [
  {
    inputs: withFa32({ totalAssets: "", netProfit: "-1000000000.00", closingRate: "7.10001" }),
    issues: ["totalAssets required", "netProfit out_of_range", "closingRate invalid"],
  },
  {
    inputs: withFa32({
      totalLiabilities: "0",
      openingRetainedEarnings: "abc",
      capitalRate: "0",
      averageRate: "100",
    }),
    issues: [
      "totalLiabilities out_of_range",
      "openingRetainedEarnings invalid",
      "capitalRate out_of_range",
      "averageRate out_of_range",
    ],
  },
  {
    inputs: withFa32({ paidInCapital: "000000000001000000.00", closingRate: "-7.1" }),
    issues: ["paidInCapital invalid", "closingRate out_of_range"],
  },
];
