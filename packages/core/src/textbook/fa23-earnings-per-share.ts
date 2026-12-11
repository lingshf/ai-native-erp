// FA-23 (FAMA-46, D1135): basic and diluted earnings per share. Profit 12,100,000.00 less preferred
// dividends 600,000.00 leaves 11,500,000.00 for 10,000,000 opening shares, 2,400,000 issued in
// April (× 9/12) and 1,200,000 bought back in October (× 3/12): 11,500,000 weighted, basic 1.00.
// Option O1 (1,000,000 at 8.00, average price 10.00) and convertible C1 (interest 800,000.00 at a
// 25% tax rate, 2,000,000 shares) both lower EPS and are included: diluted 0.88. Own data in the
// style of textbook examples; every expected value is a hand-calculated constant, never computed
// by the system under test (D841).
import type {
  EarningsPerShareSampleInputs,
  EarningsPerShareScenario,
  EpsStepExpectation,
} from "./earnings-per-share-types.ts";

/** One expected trial step, keys in the result's order; `unchanged` only where EPS stays equal. */
export const step = (
  id: EpsStepExpectation["id"],
  ranked: boolean,
  incrementalEarnings: string,
  incrementalShares: string,
  incrementalEps: string | null,
  epsAfter: string | null,
  included: boolean,
  unchanged = false,
): EpsStepExpectation => ({
  id,
  ranked,
  incrementalEarnings,
  incrementalShares,
  incrementalEps,
  epsAfter,
  included,
  unchanged,
});

/** O1 and C1 as typed; the contrasts change one field of them. */
export const fa23Option = { count: "1000000", exercisePrice: "8.00", averagePrice: "10.00" };
export const fa23Bond = { interest: "800000.00", taxRate: "25", shares: "2000000" };

/** The sample's input; the contrasts change one or two fields of it. */
export const fa23Inputs: EarningsPerShareSampleInputs = {
  profit: "12100000.00",
  preferredDividends: "600000.00",
  openingShares: "10000000",
  changes: [
    { month: 4, shares: "2400000" },
    { month: 10, shares: "-1200000" },
  ],
  options: [fa23Option],
  convertibles: [fa23Bond],
};

/** The sample's basic figures, shared by every contrast that keeps profit and shares. */
export const fa23Basic = {
  status: "ok",
  available: "11500000.00",
  // 10,000,000 + 2,400,000 × 9/12 − 1,200,000 × 3/12
  weightedShares: "11500000.00",
  basic: "1.00",
} as const;

/** O1 first: 1,000,000 × (10 − 8) / 10 = 200,000 shares for nothing; 11.5M ÷ 11.7M = 0.98290…. */
export const fa23OptionIncluded = step("O1", true, "0.00", "200000.00", "0.00", "0.98", true);

export const fa23EarningsPerShare: EarningsPerShareScenario = {
  id: "FA-23",
  title: "每股收益 / Earnings per share",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["14 Corporation Accounting"] },
    { book: "cpa-kuaiji", chapters: ["每股收益"] },
  ],
  inputs: fa23Inputs,
  expected: {
    ...fa23Basic,
    steps: [
      fa23OptionIncluded,
      // 800,000 × 75% = 600,000 over 2,000,000 = 0.30; 12.1M ÷ 13.7M = 0.88321….
      step("C1", true, "600000.00", "2000000.00", "0.30", "0.88", true),
    ],
    diluted: "0.88",
    loss: false,
  },
};
