// MA-29 (FAMA-70, D1278): the task book's contrasts a, b, c, c2, c3, e, e2, f, h, d1–d5 and
// w1–w3 (n1–n4 are in ma29-funding-need-forecast.ts), plus S75's a2 and c4 (D1288), every figure
// by hand and checked by the integer-cent scripts design/tasks/FAMA-70-evidence/recompute-fama70.py
// and design/tasks/S75-fama70-wording-evidence (D841, rule 34). Each row is
// [ΔS, ΔA, ΔL, N, RE, E], then the three claims.
import type {
  FundingNeedForecastContrast,
  FundingNeedForecastSampleInputs,
} from "./funding-need-forecast-types.ts";
import {
  type Ma29Claims,
  type Ma29Figures,
  ma29Contrast,
  ma29Expectation,
} from "./ma29-funding-need-forecast.ts";

const MAX = "999999999.99";
const NEG = "-999999999.99";
const Z = "0.00";
const C = "0.01";
const NC = "-0.01";
const sampleRows = ["2000000.00", "1200000.00", "400000.00", "800000.00"] as const;
/** Every input zero except what a tiny or wide case sets. */
const zeros: FundingNeedForecastSampleInputs = {
  baseSales: "0.01",
  forecastSales: "0.01",
  operatingAssets: "0",
  operatingLiabilities: "0",
  netProfitMargin: "0",
  payoutRatio: "0",
  financialAssets: "0",
};
/** A tiny or wide case: only its own inputs set, the rest zero. */
const fromZeros = (
  change: Partial<FundingNeedForecastSampleInputs>,
  figures: Ma29Figures,
  claims: Ma29Claims,
): FundingNeedForecastContrast => ({
  inputs: { ...zeros, ...change },
  expected: ma29Expectation(figures, claims),
});

export const ma29Contrasts = {
  // a. A 10% margin retains more than the remaining need: a surplus of 20,000.00.
  surplus: ma29Contrast(
    { netProfitMargin: "10" },
    [...sampleRows, "720000.00", "-20000.00"],
    ["increase", "surplus", "present"],
  ),
  // a2 (D1288). Liabilities above assets, nothing retained, no financial assets: rising sales
  // free 800,000.00 with nothing offset.
  surplusUnoffset: ma29Contrast(
    {
      operatingAssets: "2000000",
      operatingLiabilities: "6000000",
      netProfitMargin: "0",
      financialAssets: "0",
    },
    ["2000000.00", "400000.00", "1200000.00", "-800000.00", Z, "-800000.00"],
    ["increase", "surplus", "absent"],
  ),
  // b. Financial assets of 440,000.00 cover the need exactly.
  exact: ma29Contrast(
    { financialAssets: "440000" },
    [...sampleRows, "360000.00", Z],
    ["increase", "none", "present"],
  ),
  // f. The whole profit paid out: nothing retained.
  fullPayout: ma29Contrast(
    { payoutRatio: "100" },
    [...sampleRows, Z, "700000.00"],
    ["increase", "need", "present"],
  ),
  // h. Forecast sales exactly twice base sales are allowed.
  doubled: ma29Contrast(
    { forecastSales: "20000000" },
    ["10000000.00", "6000000.00", "2000000.00", "4000000.00", "600000.00", "3300000.00"],
    ["increase", "need", "present"],
  ),
  // c. Falling sales release operating assets and liabilities.
  decline: ma29Contrast(
    { forecastSales: "9000000" },
    ["-1000000.00", "-600000.00", "-200000.00", "-400000.00", "270000.00", "-770000.00"],
    ["decrease", "surplus", "present"],
  ),
  // c2. Liabilities fall faster than assets: falling sales still need external funds.
  declineNeed: ma29Contrast(
    {
      operatingAssets: "2000000",
      operatingLiabilities: "6000000",
      forecastSales: "9000000",
      netProfitMargin: "0",
      financialAssets: "0",
    },
    ["-1000000.00", "-200000.00", "-600000.00", "400000.00", Z, "400000.00"],
    ["decrease", "need", "absent"],
  ),
  // c4 (D1288). c2 at the sample's 5% margin and 40% payout: retained earnings of 270,000.00
  // meet part of the need, and the reason is said beside both offsets.
  declineNeedOffset: ma29Contrast(
    {
      operatingAssets: "2000000",
      operatingLiabilities: "6000000",
      forecastSales: "9000000",
      financialAssets: "0",
    },
    ["-1000000.00", "-200000.00", "-600000.00", "400000.00", "270000.00", "130000.00"],
    ["decrease", "need", "present"],
  ),
  // c3. Equal assets and liabilities: falling sales change nothing net.
  declineNone: ma29Contrast(
    {
      operatingAssets: "6000000",
      operatingLiabilities: "6000000",
      forecastSales: "9000000",
      netProfitMargin: "0",
      financialAssets: "0",
    },
    ["-1000000.00", "-600000.00", "-600000.00", Z, Z, Z],
    ["decrease", "none", "absent"],
  ),
  // e. Unchanged sales: retained earnings and financial assets are all surplus.
  unchanged: ma29Contrast(
    { forecastSales: "10000000" },
    [Z, Z, Z, Z, "300000.00", "-400000.00"],
    ["unchanged", "surplus", "present"],
  ),
  // e2. Unchanged sales, nothing retained, no financial assets: every row zero.
  unchangedNone: ma29Contrast(
    { forecastSales: "10000000", financialAssets: "0", payoutRatio: "100" },
    [Z, Z, Z, Z, Z, Z],
    ["unchanged", "none", "absent"],
  ),
  // d1. ΔA is exactly half a cent and rounds up.
  halfUp: fromZeros(
    { baseSales: "0.02", forecastSales: "0.03", operatingAssets: "0.01" },
    [C, C, Z, C, Z, C],
    ["increase", "need", "absent"],
  ),
  // d2. ΔA is minus half a cent and rounds away from zero.
  halfDown: fromZeros(
    { baseSales: "0.02", forecastSales: "0.01", operatingAssets: "0.01" },
    [NC, NC, Z, NC, Z, NC],
    ["decrease", "surplus", "absent"],
  ),
  // d3. Under half a cent is dropped from ΔA.
  belowHalf: fromZeros(
    { baseSales: "0.03", forecastSales: "0.04", operatingAssets: "0.01" },
    [C, Z, Z, Z, Z, Z],
    ["increase", "none", "absent"],
  ),
  // d4. RE is exactly half a cent and rounds up.
  halfRetained: fromZeros(
    { netProfitMargin: "50" },
    [Z, Z, Z, Z, C, NC],
    ["unchanged", "surplus", "present"],
  ),
  // d5. ΔL is minus half a cent and rounds away from zero.
  halfLiability: fromZeros(
    { baseSales: "0.02", forecastSales: "0.01", operatingLiabilities: "0.01" },
    [NC, Z, NC, C, Z, C],
    ["decrease", "need", "absent"],
  ),
  // w1–w3. The widest rows: M, −M and E's floor −2,999,999,999.96.
  w1: fromZeros(
    { forecastSales: "0.02", operatingAssets: MAX },
    [C, MAX, Z, MAX, Z, MAX],
    ["increase", "need", "absent"],
  ),
  w2: fromZeros(
    {
      baseSales: "499999999.99",
      forecastSales: "999999999.98",
      operatingLiabilities: MAX,
      netProfitMargin: "100",
      financialAssets: MAX,
    },
    ["499999999.99", Z, MAX, NEG, "999999999.98", "-2999999999.96"],
    ["increase", "surplus", "present"],
  ),
  w3: fromZeros(
    { baseSales: MAX, operatingLiabilities: MAX },
    ["-999999999.98", Z, "-999999999.98", "999999999.98", Z, "999999999.98"],
    ["decrease", "need", "absent"],
  ),
} as const satisfies Record<string, FundingNeedForecastContrast>;
