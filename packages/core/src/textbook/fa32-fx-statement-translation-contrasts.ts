// FA-32 (FAMA-63, D1251): the task book's contrasts a–g, c2, e0, z+, z−, z0, q1, q2 and w1–w4
// (n1–n3 are the field errors in fa32-fx-statement-translation.ts), every figure by hand and checked
// by the exact-fraction script design/tasks/FAMA-63-evidence/recompute-fama63.py (D841, rule 34).
// Each row is [A′, L′, K′, NP′, RE′, OCI′, Δ], then [equity, foreign RE, foreign equity].
// The width contrasts w1–w4 are fa32-fx-statement-translation-limits.ts, spread in at the end.
import { fa32Contrast } from "./fa32-fx-statement-translation.ts";
import { fa32Limits } from "./fa32-fx-statement-translation-limits.ts";
import type { FxStatementTranslationContrast } from "./fx-statement-translation-types.ts";
const sampleForeign = ["200000.00", "1200000.00"] as const;
const netLoss = { netProfit: "-150000.00", totalAssets: "1700000.00" } as const;
const noProfit = { netProfit: "0", totalAssets: "1850000.00" } as const;
const sameRates = { closingRate: "7.1000", capitalRate: "7.1000", averageRate: "7.1000" } as const;
const halfRates = { closingRate: "0.5000", capitalRate: "0.5000", averageRate: "0.5000" } as const;
const noOpening = { openingRetainedEarnings: "0", openingTranslationDifference: "0" } as const;

export const fa32Contrasts = {
  // a. A lower closing rate: this year's difference is a loss; the closing balance stays positive.
  lowerClosingRate: fa32Contrast(
    { closingRate: "6.9000" },
    [
      "13800000.00",
      "5520000.00",
      "6800000.00",
      "1057500.00",
      "1402500.00",
      "77500.00",
      "-75000.00",
    ],
    ["8280000.00", ...sampleForeign],
    "loss",
  ),
  // b. The closing rate at which this year's difference is exactly zero.
  noDifference: fa32Contrast(
    { closingRate: "6.9625" },
    ["13925000.00", "5570000.00", "6800000.00", "1057500.00", "1402500.00", "152500.00", "0.00"],
    ["8355000.00", ...sampleForeign],
    "none",
  ),
  // c. A net loss, translated at the average rate as a negative line.
  netLoss: fa32Contrast(
    netLoss,
    [
      "12070000.00",
      "5680000.00",
      "6800000.00",
      "-1057500.00",
      "-712500.00",
      "302500.00",
      "150000.00",
    ],
    ["6390000.00", "-100000.00", "900000.00"],
    "gain",
  ),
  // c2. The net loss with a lower closing rate.
  netLossLowerRate: fa32Contrast(
    { ...netLoss, closingRate: "6.9000" },
    [
      "11730000.00",
      "5520000.00",
      "6800000.00",
      "-1057500.00",
      "-712500.00",
      "122500.00",
      "-30000.00",
    ],
    ["6210000.00", "-100000.00", "900000.00"],
    "loss",
  ),
  // d. Negative net assets are calculated as usual.
  negativeNetAssets: fa32Contrast(
    { totalAssets: "700000.00" },
    [
      "4970000.00",
      "5680000.00",
      "6800000.00",
      "1057500.00",
      "1402500.00",
      "-8912500.00",
      "-9065000.00",
    ],
    ["-710000.00", "-1100000.00", "-100000.00"],
    "loss",
  ),
  // e. Three equal rates still give a difference: the opening balances were at historical rates.
  equalRates: fa32Contrast(
    sameRates,
    [
      "14200000.00",
      "5680000.00",
      "7100000.00",
      "1065000.00",
      "1410000.00",
      "10000.00",
      "-142500.00",
    ],
    ["8520000.00", ...sampleForeign],
    "loss",
  ),
  // e0. Equal rates with openings at those rates: no difference.
  equalRatesConsistentOpening: fa32Contrast(
    { ...sameRates, openingRetainedEarnings: "355000.00", openingTranslationDifference: "0" },
    ["14200000.00", "5680000.00", "7100000.00", "1065000.00", "1420000.00", "0.00", "0.00"],
    ["8520000.00", ...sampleForeign],
    "none",
  ),
  // f. A closing rate below the average rate, yet a gain.
  closingBelowAverage: fa32Contrast(
    { closingRate: "7.0000" },
    [
      "14000000.00",
      "5600000.00",
      "6800000.00",
      "1057500.00",
      "1402500.00",
      "197500.00",
      "45000.00",
    ],
    ["8400000.00", ...sampleForeign],
    "gain",
  ),
  // g. A closing rate above the average rate, yet a loss; the closing balance turns negative.
  closingAboveAverage: fa32Contrast(
    { capitalRate: "7.2000" },
    [
      "14200000.00",
      "5680000.00",
      "7200000.00",
      "1057500.00",
      "1402500.00",
      "-82500.00",
      "-235000.00",
    ],
    ["8520000.00", ...sampleForeign],
    "loss",
  ),
  // z+. No profit, a gain.
  noProfitGain: fa32Contrast(
    noProfit,
    ["13135000.00", "5680000.00", "6800000.00", "0.00", "345000.00", "310000.00", "157500.00"],
    ["7455000.00", "50000.00", "1050000.00"],
    "gain",
  ),
  // z−. No profit, a loss.
  noProfitLoss: fa32Contrast(
    { ...noProfit, closingRate: "6.9000" },
    ["12765000.00", "5520000.00", "6800000.00", "0.00", "345000.00", "100000.00", "-52500.00"],
    ["7245000.00", "50000.00", "1050000.00"],
    "loss",
  ),
  // z0. No profit, no difference.
  noProfitNone: fa32Contrast(
    { ...noProfit, closingRate: "6.9500" },
    ["12857500.00", "5560000.00", "6800000.00", "0.00", "345000.00", "152500.00", "0.00"],
    ["7297500.00", "50000.00", "1050000.00"],
    "none",
  ),
  // q1. Rounding: equal rates and no openings, yet −0.01 (zero before rounding).
  roundingLoss: fa32Contrast(
    {
      totalAssets: "0.03",
      totalLiabilities: "0.01",
      paidInCapital: "0.01",
      netProfit: "0.01",
      ...noOpening,
      ...halfRates,
    },
    ["0.02", "0.01", "0.01", "0.01", "0.01", "-0.01", "-0.01"],
    ["0.01", "0.01", "0.02"],
    "loss",
  ),
  // q2. Rounding: a net loss of 0.01 rounds away from zero.
  roundingNone: fa32Contrast(
    {
      totalAssets: "0.01",
      totalLiabilities: "0.01",
      paidInCapital: "0.01",
      netProfit: "-0.01",
      ...noOpening,
      ...halfRates,
    },
    ["0.01", "0.01", "0.01", "-0.01", "-0.01", "0.00", "0.00"],
    ["0.00", "-0.01", "0.00"],
    "none",
  ),
  ...fa32Limits,
} satisfies Record<string, FxStatementTranslationContrast>;
