// MA-35 (FAMA-78, D1312): the task book's contrasts a–f, w1 and w2 (x, x′ and n1–n3 are in
// ma35-option-valuation.ts), every figure by hand and checked by the exact-fraction script
// design/tasks/FAMA-78-evidence/recompute-fama78.py (D841, rule 34). Each row is [H, p], then
// [Su, Sd, Cu, Cd, B, C, P, IV, TV], then the claims; the sample, a, b and c witness all four
// claim cells, d the at-the-money boundary and f a strike equal to the up price.
import { ma35Contrast } from "./ma35-option-valuation.ts";
import type { OptionValuationContrast } from "./option-valuation-types.ts";

const MAX = "9999999.99";
const ends = ["75.00", "48.00"] as const;
const widest = { stockPrice: MAX, upMove: "1000", downMove: "99.99" } as const;
const widestEnds = ["109999999.89", "1000.00"] as const;

export const ma35Contrasts = {
  // a. A strike of 40: the call is exercised either way.
  inTheMoney: ma35Contrast(
    { strikePrice: "40" },
    ["1.0000", "0.5111"],
    [...ends, "35.00", "8.00", "38.83", "21.17", "0.00", "20.00", "1.17"],
    ["inTheMoney", "hasTimeValue"],
  ),
  // b. As a with no interest: the call is worth exactly its intrinsic value.
  noTimeValue: ma35Contrast(
    { strikePrice: "40", riskFreeRate: "0" },
    ["1.0000", "0.4444"],
    [...ends, "35.00", "8.00", "40.00", "20.00", "0.00", "20.00", "0.00"],
    ["inTheMoney", "noTimeValue"],
  ),
  // c. A strike of 80: not exercised even on the way up, so the call is worthless.
  worthless: ma35Contrast(
    { strikePrice: "80" },
    ["0.0000", "0.5111"],
    [...ends, "0.00", "0.00", "0.00", "0.00", "17.67", "0.00", "0.00"],
    ["notInTheMoney", "noTimeValue"],
  ),
  // d. At the money: not in the money, yet the call has time value.
  atTheMoney: ma35Contrast(
    { strikePrice: "60" },
    ["0.5556", "0.5111"],
    [...ends, "15.00", "0.00", "25.89", "7.44", "5.70", "0.00", "7.44"],
    ["notInTheMoney", "hasTimeValue"],
  ),
  // e. No interest: the probability and the call fall, the put rises.
  noInterest: ma35Contrast(
    { riskFreeRate: "0" },
    ["0.4815", "0.4444"],
    [...ends, "13.00", "0.00", "23.11", "5.78", "7.78", "0.00", "5.78"],
    ["notInTheMoney", "hasTimeValue"],
  ),
  // f. A strike equal to the up price: no payoff, a hedge ratio of zero.
  strikeAtUpPrice: ma35Contrast(
    { strikePrice: "75" },
    ["0.0000", "0.5111"],
    [...ends, "0.00", "0.00", "0.00", "0.00", "12.82", "0.00", "0.00"],
    ["notInTheMoney", "noTimeValue"],
  ),
  // w1. The widest stock and moves with a one-cent strike: the widest call value.
  w1: ma35Contrast(
    { ...widest, strikePrice: "0.01", riskFreeRate: "0" },
    ["1.0000", "0.0909"],
    [...widestEnds, "109999999.88", "999.99", "0.01", "9999999.98", "0.00", "9999999.98", "0.00"],
    ["inTheMoney", "noTimeValue"],
  ),
  // w2. As w1 with the highest strike and a rate just below the cap: the widest put value.
  w2: ma35Contrast(
    { ...widest, strikePrice: MAX, riskFreeRate: "99.99" },
    ["0.9091", "0.1818"],
    [
      ...widestEnds,
      "99999999.90",
      "0.00",
      "454.57",
      "9090537.15",
      "4090787.17",
      "0.00",
      "9090537.15",
    ],
    ["notInTheMoney", "hasTimeValue"],
  ),
} as const satisfies Record<string, OptionValuationContrast>;
