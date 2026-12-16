// FA-31 (FAMA-62, D1240): the task book's contrasts a–g, r−, s−, k, k0, k2 and w1–w4, the
// whole-set rule cases r=, s=, k1 and k3 (n1–n3 are the field errors in fa31-nonmonetary-exchange.ts)
// and the 18-cell grid, every figure by hand and checked by an exact-fraction script (D841,
// rule 34). The grid crosses hand-written rows (C × boot direction × basis), so nothing is computed
// by the system under test; with case k it witnesses all 13 D990 branches.
import {
  type Fa31Change,
  type Fa31Row,
  fa31Expectation as expect,
  withFa31,
} from "./fa31-nonmonetary-exchange.ts";
import type {
  NonmonetaryExchangeContrast,
  NonmonetaryExchangeRuleCase,
  NonmonetaryExchangeSampleClaims,
} from "./nonmonetary-exchange-types.ts";

const MAX_AMOUNT = "999999999.99";
const MAX_FEES = "99999999.99";
const fairGain = { basis: "fairValue", gainLoss: "gain" } as const;
const fairLoss = { basis: "fairValue", gainLoss: "loss" } as const;
const fairNone = { basis: "fairValue", gainLoss: "none" } as const;
const carrying = { basis: "carryingAmount", gainLoss: "none" } as const;

/** One contrast: the change, the ratio, both rows, the claims and the entry's total. */
function contrast(
  change: Fa31Change,
  [bootRatio, chosen, alternative]: readonly [string, Fa31Row, Fa31Row | null],
  claims: NonmonetaryExchangeSampleClaims,
  total: string,
): NonmonetaryExchangeContrast {
  return {
    inputs: withFa31(change),
    expected: expect(bootRatio, chosen, alternative, claims),
    total,
  };
}

const received = (boot: string) => ({ bootDirection: "received", boot }) as const;
const paid = (boot: string) => ({ bootDirection: "paid", boot }) as const;

export const fa31Contrasts = {
  // a. A boot received: the bank is debited 50,000.00.
  bootReceived: contrast(
    received("50000.00"),
    ["6.66%", ["710000.00", "150000.00"], ["560000.00", "0.00"]],
    fairGain,
    "760000.00",
  ),
  // b. Fair value below the carrying amount: the disposal loss is debited.
  loss: contrast(
    { fairValue: "550000.00" },
    ["8.33%", ["610000.00", "-50000.00"], ["660000.00", "0.00"]],
    fairLoss,
    "660000.00",
  ),
  // c. No commercial substance: measured at the carrying amount, no gain or loss (the core point).
  carryingBasis: contrast(
    { fairValueBasis: "no" },
    ["6.25%", ["660000.00", "0.00"], ["810000.00", "150000.00"]],
    carrying,
    "660000.00",
  ),
  // d. No boot.
  noBoot: contrast(
    { bootDirection: "none" },
    ["0.00%", ["760000.00", "150000.00"], ["610000.00", "0.00"]],
    fairGain,
    "760000.00",
  ),
  // e. No related taxes.
  noFees: contrast(
    { fees: "0" },
    ["6.25%", ["800000.00", "150000.00"], ["650000.00", "0.00"]],
    fairGain,
    "800000.00",
  ),
  // f. Fair value equals the carrying amount: both columns cost 660,000.00.
  noGainLoss: contrast(
    { fairValue: "600000.00" },
    ["7.69%", ["660000.00", "0.00"], ["660000.00", "0.00"]],
    fairNone,
    "660000.00",
  ),
  // g. The carrying-amount basis with a boot received.
  carryingReceived: contrast(
    { fairValueBasis: "no", ...received("50000.00") },
    ["6.66%", ["560000.00", "0.00"], ["710000.00", "150000.00"]],
    carrying,
    "610000.00",
  ),
  // r−. The largest boot paid below 25%.
  paidBelowQuarter: contrast(
    paid("249999.99"),
    ["24.99%", ["1009999.99", "150000.00"], ["859999.99", "0.00"]],
    fairGain,
    "1009999.99",
  ),
  // s−. The largest boot received below 25%.
  receivedBelowQuarter: contrast(
    received("187499.99"),
    ["24.99%", ["572500.01", "150000.00"], ["422500.01", "0.00"]],
    fairGain,
    "760000.00",
  ),
  // k. The carrying-amount comparison would cost −40,000.00: it does not apply.
  alternativeMissing: contrast(
    { carryingAmount: "100000.00", ...received("150000.00") },
    ["20.00%", ["610000.00", "650000.00"], null],
    fairGain,
    "760000.00",
  ),
  // k0. The comparison would cost exactly 0: it does not apply either.
  alternativeZero: contrast(
    { carryingAmount: "140000.00", ...received("150000.00") },
    ["20.00%", ["610000.00", "610000.00"], null],
    fairGain,
    "760000.00",
  ),
  // k2. The carrying-amount basis at its smallest cost, 0.01.
  carryingSmallest: contrast(
    { fairValueBasis: "no", carryingAmount: "140000.01", ...received("150000.00") },
    ["20.00%", ["0.01", "0.00"], ["610000.00", "609999.99"]],
    carrying,
    "150000.01",
  ),
  // w1. The widest cost and gain: P = ⌊(MAX − 1) / 3⌋.
  widestCost: contrast(
    { carryingAmount: "0.01", fairValue: MAX_AMOUNT, ...paid("333333333.32"), fees: MAX_FEES },
    ["24.99%", ["1433333333.30", "999999999.98"], ["433333333.32", "0.00"]],
    fairGain,
    "1433333333.30",
  ),
  // w2. The widest loss.
  widestLoss: contrast(
    { carryingAmount: MAX_AMOUNT, fairValue: "0.01", bootDirection: "none", fees: MAX_FEES },
    ["0.00%", ["100000000.00", "-999999999.98"], ["1099999999.98", "0.00"]],
    fairLoss,
    "1099999999.98",
  ),
  // w3. The widest carrying-amount cost.
  widestCarrying: contrast(
    {
      fairValueBasis: "no",
      carryingAmount: MAX_AMOUNT,
      fairValue: MAX_AMOUNT,
      ...paid("333333333.32"),
      fees: MAX_FEES,
    },
    ["24.99%", ["1433333333.30", "0.00"], ["1433333333.30", "0.00"]],
    carrying,
    "1433333333.30",
  ),
  // w4. The widest boot received: R = ⌊(MAX − 1) / 4⌋.
  widestReceived: contrast(
    { carryingAmount: "0.01", fairValue: MAX_AMOUNT, ...received("249999999.99"), fees: MAX_FEES },
    ["24.99%", ["849999999.99", "999999999.98"], null],
    fairGain,
    "1099999999.98",
  ),
} as const satisfies Record<string, NonmonetaryExchangeContrast>;

/** r=, s=, k1 and k3: the whole-set rules, each at its exact edge. */
export const fa31RuleCases = {
  paidQuarter: { inputs: withFa31(paid("250000.00")), codes: ["boot_ratio_at_least_25"] },
  receivedQuarter: { inputs: withFa31(received("187500.00")), codes: ["boot_ratio_at_least_25"] },
  carryingZero: {
    inputs: withFa31({
      fairValueBasis: "no",
      carryingAmount: "140000.00",
      ...received("150000.00"),
    }),
    codes: ["carrying_cost_not_positive"],
  },
  bothRules: {
    inputs: withFa31({
      fairValueBasis: "no",
      carryingAmount: "100000.00",
      ...received("187500.00"),
    }),
    codes: ["boot_ratio_at_least_25", "carrying_cost_not_positive"],
  },
} as const satisfies Record<string, NonmonetaryExchangeRuleCase>;

type Direction = "none" | "paid" | "received";
/** The grid's boot directions: the change, the ratio and the fair-value cost F + P − R + T. */
const directions: readonly (readonly [Direction, Fa31Change, string, string])[] = [
  ["none", { bootDirection: "none" }, "0.00%", "760000.00"],
  ["paid", paid("50000.00"), "6.25%", "810000.00"],
  ["received", received("50000.00"), "6.66%", "710000.00"],
];
/** The grid's carrying amounts: F − C, its claim and C + P − R + T by direction. */
const carryingRows: readonly (readonly [
  string,
  string,
  "gain" | "none" | "loss",
  Record<Direction, string>,
])[] = [
  [
    "600000.00",
    "150000.00",
    "gain",
    { none: "610000.00", paid: "660000.00", received: "560000.00" },
  ],
  ["750000.00", "0.00", "none", { none: "760000.00", paid: "810000.00", received: "710000.00" }],
  [
    "800000.00",
    "-50000.00",
    "loss",
    { none: "810000.00", paid: "860000.00", received: "760000.00" },
  ],
];

/** The 18-cell grid (D1240): every carrying amount × direction, at both bases. */
export const fa31Grid: readonly Omit<NonmonetaryExchangeContrast, "total">[] = carryingRows.flatMap(
  ([carryingAmount, gain, gainLoss, carryingCost]) =>
    directions.flatMap(([direction, change, ratio, fairCost]) => {
      const fair: Fa31Row = [fairCost, gain];
      const book: Fa31Row = [carryingCost[direction], "0.00"];
      return [
        {
          inputs: withFa31({ ...change, carryingAmount }),
          expected: expect(ratio, fair, book, { basis: "fairValue", gainLoss }),
        },
        {
          inputs: withFa31({ ...change, carryingAmount, fairValueBasis: "no" }),
          expected: expect(ratio, book, fair, carrying),
        },
      ];
    }),
);
