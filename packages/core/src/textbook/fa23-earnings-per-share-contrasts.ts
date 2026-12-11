// FA-23 (FAMA-46, D1135): the task book's contrasts 2–10 and 12 (case 1 is the sample) with every
// key by hand (D841), and case 11's field errors. Each one is the counterexample to some sentence
// of the claim list: an expensive bond is antidilutive (2), an option at or out of the money never
// enters the trials (3, 4), with a loss nothing is dilutive (5), no potential shares (6), an equal
// EPS is not a decrease (7), rounding away from zero (8), ties in input order (9), the limits (10)
// and an after-tax interest that must not be rounded before the trial (12).
import type {
  EarningsPerShareContrast,
  EarningsPerShareSampleInputs,
} from "./earnings-per-share-types.ts";
import {
  fa23Basic,
  fa23Bond,
  fa23Inputs,
  fa23Option,
  fa23OptionIncluded,
  step,
} from "./fa23-earnings-per-share.ts";

/** C1 with the sample's figures: 800,000 × 75% over 2,000,000 shares. */
const sampleBond = (epsAfter: string, included: boolean) =>
  step("C1", true, "600000.00", "2000000.00", "0.30", epsAfter, included);
/** O1 at or below its exercise price: no shares, left out of the trials. */
const optionOutOfMoney = step("O1", false, "0.00", "0.00", null, null, false);
const optionAt = (averagePrice: string) => [{ ...fa23Option, averagePrice }];

/** 1,000,000 shares, no changes and no potential shares; profit as given, no preferred dividend. */
const millionShares = (profit: string): EarningsPerShareSampleInputs => ({
  profit,
  preferredDividends: "0.00",
  openingShares: "1000000",
  changes: [],
  options: [],
  convertibles: [],
});
const millionBasic = (profit: string, basic: string) => ({
  status: "ok" as const,
  available: profit,
  weightedShares: "1000000.00",
  basic,
});
/** 8. Only rounding: ±0.125 away from zero. */
const roundingOnly = (profit: string, eps: string): EarningsPerShareContrast => ({
  inputs: millionShares(profit),
  expected: { ...millionBasic(profit, eps), steps: [], diluted: eps, loss: profit.startsWith("-") },
});
const fiveForTen = { count: "100000", exercisePrice: "5.00", averagePrice: "10.00" };

export const fa23Contrasts: Record<
  | "bondAntidilutive"
  | "optionBelowPrice"
  | "optionAtPrice"
  | "loss"
  | "noPotentialShares"
  | "equalIsNotDecrease"
  | "roundUp"
  | "roundDown"
  | "tiesInInputOrder"
  | "afterTaxInterestExact",
  EarningsPerShareContrast
> = {
  // 2. Interest 3,200,000 × 75% = 2,400,000 over 2,000,000 = 1.20; 13.9M ÷ 13.7M = 1.01459… > 0.98.
  bondAntidilutive: {
    inputs: { ...fa23Inputs, convertibles: [{ ...fa23Bond, interest: "3200000.00" }] },
    expected: {
      ...fa23Basic,
      steps: [
        fa23OptionIncluded,
        step("C1", true, "2400000.00", "2000000.00", "1.20", "1.01", false),
      ],
      diluted: "0.98",
      loss: false,
    },
  },
  // 3. P 7.00 < K 8.00: O1 is left out; C1 alone, 12.1M ÷ 13.5M = 0.89629….
  optionBelowPrice: {
    inputs: { ...fa23Inputs, options: optionAt("7.00") },
    expected: {
      ...fa23Basic,
      steps: [sampleBond("0.90", true), optionOutOfMoney],
      diluted: "0.90",
      loss: false,
    },
  },
  // 4. P = K: equal is not in the money, the same as case 3.
  optionAtPrice: {
    inputs: { ...fa23Inputs, options: optionAt("8.00") },
    expected: {
      ...fa23Basic,
      steps: [sampleBond("0.90", true), optionOutOfMoney],
      diluted: "0.90",
      loss: false,
    },
  },
  // 5. A loss of 1,150,000: −0.1; O1 gives −1.15M ÷ 11.7M = −0.09829…, C1 −0.55M ÷ 13.5M =
  // −0.04074…; neither falls, both excluded.
  loss: {
    inputs: { ...fa23Inputs, profit: "-1150000.00", preferredDividends: "0.00" },
    expected: {
      status: "ok",
      available: "-1150000.00",
      weightedShares: "11500000.00",
      basic: "-0.10",
      steps: [
        step("O1", true, "0.00", "200000.00", "0.00", "-0.10", false),
        sampleBond("-0.04", false),
      ],
      diluted: "-0.10",
      loss: true,
    },
  },
  // 6. No options or bonds: diluted equals basic.
  noPotentialShares: {
    inputs: { ...fa23Inputs, options: [], convertibles: [] },
    expected: { ...fa23Basic, steps: [], diluted: "1.00", loss: false },
  },
  // 7. C1 adds 100,000 for 100,000 shares: 1.1M ÷ 1.1M = 1.00 exactly, not a decrease and not a
  // rise: unchanged (D1157).
  equalIsNotDecrease: {
    inputs: {
      ...millionShares("1000000.00"),
      convertibles: [{ interest: "100000.00", taxRate: "0", shares: "100000" }],
    },
    expected: {
      ...millionBasic("1000000.00", "1.00"),
      steps: [step("C1", true, "100000.00", "100000.00", "1.00", "1.00", false, true)],
      diluted: "1.00",
      loss: false,
    },
  },
  roundUp: roundingOnly("125000.00", "0.13"),
  roundDown: roundingOnly("-125000.00", "-0.13"),
  // 9. Each option adds 100,000 × 5 / 10 = 50,000 shares at 0.00: input order, 1.2M ÷ 1.05M =
  // 1.14285… then 1.2M ÷ 1.1M = 1.09090….
  tiesInInputOrder: {
    inputs: { ...millionShares("1200000.00"), options: [fiveForTen, fiveForTen] },
    expected: {
      ...millionBasic("1200000.00", "1.20"),
      steps: [
        step("O1", true, "0.00", "50000.00", "0.00", "1.14", true),
        step("O2", true, "0.00", "50000.00", "0.00", "1.09", true),
      ],
      diluted: "1.09",
      loss: false,
    },
  },
  // 12. 0.01 × 50% = 0.005 exactly (shown 0.01) over 2 shares = 0.0025; 0.035 ÷ 12 = 7/2400 <
  // 3/1000, included. Rounding 0.005 up first would give 0.04 ÷ 12 = 1/300 and exclude it.
  afterTaxInterestExact: {
    inputs: {
      profit: "0.03",
      preferredDividends: "0.00",
      openingShares: "10",
      changes: [],
      options: [],
      convertibles: [{ interest: "0.01", taxRate: "50", shares: "2" }],
    },
    expected: {
      status: "ok",
      available: "0.03",
      weightedShares: "10.00",
      basic: "0.00",
      steps: [step("C1", true, "0.01", "2.00", "0.00", "0.00", true)],
      diluted: "0.00",
      loss: false,
    },
  },
};

const max = "999999999.99";
const maxShares = "9999999999";
/** 10. Every field at its limit: 1 + 9,999,999,998 × 1/12 = 833,333,334.1666… shares. */
export const fa23Largest: EarningsPerShareContrast = {
  inputs: {
    profit: max,
    preferredDividends: "0.00",
    openingShares: "1",
    changes: [{ month: 12, shares: "9999999998" }],
    options: [{ count: maxShares, exercisePrice: "0.01", averagePrice: max }],
    convertibles: [{ interest: max, taxRate: "0", shares: maxShares }],
  },
  expected: {
    status: "ok",
    available: max,
    weightedShares: "833333334.17",
    basic: "1.20",
    steps: [
      // 9,999,999,999 × (999,999,999.98 / 999,999,999.99) = 9,999,999,998.8999…
      step("O1", true, "0.00", "9999999998.90", "0.00", "0.09", true),
      // 999,999,999.99 / 9,999,999,999 = 0.0999…; after it 0.0999… ≥ 0.0928…, excluded.
      step("C1", true, max, "9999999999.00", "0.10", "0.10", false),
    ],
    diluted: "0.09",
    loss: false,
  },
};

/** 11. Field errors: a buy-back to zero shares, and C1 with no shares and a rate over 100. */
export const fa23FieldErrors: Record<
  "sharesNotPositive" | "bondOutOfRange",
  EarningsPerShareSampleInputs
> = {
  sharesNotPositive: {
    ...millionShares("1000000.00"),
    changes: [{ month: 4, shares: "-1000000" }],
  },
  bondOutOfRange: {
    ...fa23Inputs,
    convertibles: [{ ...fa23Bond, taxRate: "100.001", shares: "0" }],
  },
};
