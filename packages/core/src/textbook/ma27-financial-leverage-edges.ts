// MA-27 (FAMA-65, D1258): the task book's rounding edges h2, z, z+, q1–q3 and n3′ and the width
// witnesses wDOL, wA, wB, wS, wE and wN, every figure checked by recompute-fama65.py (D841, rule 34).
import type { FinancialLeverageContrast } from "./financial-leverage-types.ts";
import { ma27Contrast } from "./ma27-financial-leverage.ts";

const MAX = "999999999.99";
/** z's base: one yuan of margin and nothing else, so the shown figures tie. */
const tiny = {
  contributionMargin: "1.00",
  fixedOperatingCost: "0",
  existingInterest: "0",
  preferredDividend: "0",
  taxRate: "0",
} as const;

export const ma27Edges = {
  // h2. Plan A's total leverage 149.25 is not 100.00 × 1.49.
  productDiffersWidely: ma27Contrast(
    {
      contributionMargin: "10000.00",
      fixedOperatingCost: "9900.00",
      existingInterest: "33.00",
      preferredDividend: "0.00",
    },
    ["equity", "equityOnly"],
    {
      figures: "100.00 100.00 1200033.00 0.7500",
      equityPlan: "33.00 1200000 0.0000 1.49 149.25",
      debtPlan: "200033.00 1000000 -0.1499 - -",
    },
  ),
  // z. EBIT and EBIT* both show 1.00; EBIT* is 1.00333…, so equity.
  ebitTieEquity: ma27Contrast(
    { ...tiny, existingShares: "298", newShares: "3", newInterest: "0.01" },
    ["equity", "both", "ebit"],
    {
      figures: "1.00 1.00 1.00 0.0033",
      equityPlan: "0.00 301 0.0033 1.00 1.00",
      debtPlan: "0.01 298 0.0033 1.01 1.01",
    },
  ),
  // z+. EBIT and EBIT* both show 1.00; EBIT* is 0.997, so debt.
  ebitTieDebt: ma27Contrast(
    { ...tiny, existingShares: "987", newShares: "10", newInterest: "0.01" },
    ["debt", "both", "ebit"],
    {
      figures: "1.00 1.00 1.00 0.0010",
      equityPlan: "0.00 997 0.0010 1.00 1.00",
      debtPlan: "0.01 987 0.0010 1.01 1.01",
    },
  ),
  // q1. EBIT = a_B = 1.00; both EPS show 0.0000.
  epsTieEquityOnly: ma27Contrast(
    { ...tiny, existingShares: "1000000", newShares: "1000000", newInterest: "1.00" },
    ["equity", "equityOnly", "eps"],
    {
      figures: "1.00 1.00 2.00 0.0000",
      equityPlan: "0.00 2000000 0.0000 1.00 1.00",
      debtPlan: "1.00 1000000 0.0000 - -",
    },
  ),
  // q2. EBIT = a_B; EBIT* 1.001 shows 1.00.
  ebitTieEquityOnly: ma27Contrast(
    { ...tiny, existingShares: "1", newShares: "1000", newInterest: "1.00" },
    ["equity", "equityOnly", "ebit"],
    {
      figures: "1.00 1.00 1.00 0.0010",
      equityPlan: "0.00 1001 0.0010 1.00 1.00",
      debtPlan: "1.00 1 0.0000 - -",
    },
  ),
  // q3. EBIT below a_A; both EPS show −0.0100.
  epsTieNeither: ma27Contrast(
    {
      contributionMargin: "1.00",
      fixedOperatingCost: "0",
      existingInterest: "101.00",
      preferredDividend: "0",
      taxRate: "0",
      existingShares: "10000",
      newShares: "1",
      newInterest: "0.01",
    },
    ["equity", "neither", "eps"],
    {
      figures: "1.00 1.00 201.01 0.0100",
      equityPlan: "101.00 10001 -0.0100 - -",
      debtPlan: "101.01 10000 -0.0100 - -",
    },
  ),
  // n3′. 20 characters calculate the sample.
  twentyCharacters: ma27Contrast({ contributionMargin: "00000000003000000.00" }, ["debt", "both"], {
    figures: "1600000.00 1.88 1500000.00 0.7500",
    equityPlan: "200000.00 1200000 0.8125 1.23 2.31",
    debtPlan: "400000.00 1000000 0.8250 1.45 2.73",
  }),
  // wDOL. M at most, F = M − 0.01: DOL 99,999,999,999.00.
  widestOperatingLeverage: ma27Contrast(
    { contributionMargin: MAX, fixedOperatingCost: "999999999.98" },
    ["equity", "neither"],
    {
      figures: "0.01 99999999999.00 1500000.00 0.7500",
      equityPlan: "200000.00 1200000 -0.1875 - -",
      debtPlan: "400000.00 1000000 -0.3750 - -",
    },
  ),
  // wA. Plan A's leverage at its bound.
  widestEquityLeverage: ma27Contrast(
    {
      contributionMargin: MAX,
      fixedOperatingCost: "0.00",
      existingInterest: "999999900.00",
      preferredDividend: "99.98",
      taxRate: "0.01",
    },
    ["equity", "equityOnly"],
    {
      figures: "999999999.99 1.00 1001199999.99 0.9999",
      equityPlan: "999999900.00 1200000 0.0000 999899999990001.00 999899999990001.00",
      debtPlan: "1000199900.00 1000000 -0.2000 - -",
    },
  ),
  // wB. Plan B's leverage at its bound.
  widestDebtLeverage: ma27Contrast(
    {
      contributionMargin: MAX,
      fixedOperatingCost: "0.00",
      existingInterest: "0.00",
      preferredDividend: "99.98",
      taxRate: "0.01",
      newInterest: "999999900.00",
    },
    ["equity", "both"],
    {
      figures: "999999999.99 1.00 5999999499.99 4999.4995",
      equityPlan: "0.00 1200000 833.2499 1.00 1.00",
      debtPlan: "999999900.00 1000000 0.0000 999899999990001.00 999899999990001.00",
    },
  ),
  // wS. The widest EBIT*.
  widestIndifference: ma27Contrast(
    {
      existingInterest: MAX,
      preferredDividend: MAX,
      taxRate: "99.99",
      existingShares: "9999999999",
      newShares: "1",
      newInterest: MAX,
    },
    ["equity", "neither", "eps"],
    {
      figures: "1600000.00 1.88 10000010000899999899.99 100000.0000",
      equityPlan: "999999999.99 10000000000 -0.1000 - -",
      debtPlan: "1999999999.98 9999999999 -0.1000 - -",
    },
  ),
  // wE. The widest positive EPS.
  widestEps: ma27Contrast(
    {
      contributionMargin: MAX,
      fixedOperatingCost: "0.00",
      existingInterest: "0.00",
      preferredDividend: "0.00",
      taxRate: "0.00",
      existingShares: "1",
      newInterest: "0.01",
    },
    ["debt", "both"],
    {
      figures: "999999999.99 1.00 0.01 0.0000",
      equityPlan: "0.00 200001 4999.9750 1.00 1.00",
      debtPlan: "0.01 1 999999999.9800 1.00 1.00",
    },
  ),
  // wN. The widest negative EPS.
  lowestEps: ma27Contrast(
    {
      contributionMargin: MAX,
      fixedOperatingCost: "999999999.98",
      existingInterest: MAX,
      preferredDividend: MAX,
      taxRate: "0.00",
      existingShares: "1",
      newShares: "1",
      newInterest: MAX,
    },
    ["equity", "neither"],
    {
      figures: "0.01 99999999999.00 3999999999.96 999999999.9900",
      equityPlan: "999999999.99 2 -999999999.9850 - -",
      debtPlan: "1999999999.98 1 -2999999999.9600 - -",
    },
  ),
} satisfies Record<string, FinancialLeverageContrast>;
