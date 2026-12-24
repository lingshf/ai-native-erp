// FA-45 (FAMA-92, D1347): the contrasts, each changing only the fields it names; every figure is a
// constant from design/tasks/FAMA-92-evidence/recompute-fama92.py.
import {
  type Fa45Allocation,
  fa45Allocation,
  fa45Contrast,
  fa45Standalone,
} from "./fa45-customer-loyalty-points.ts";
import type { CustomerLoyaltyPointsContrast } from "./customer-loyalty-points-types.ts";

/** P = S = 109,500: each side gets exactly its stand-alone price. */
const atStandalone: Fa45Allocation = ["100000.00", "9500.00", "91.32", "8.68"];
/** P = 120,000: a premium over S. */
const premium: Fa45Allocation = ["109589.04", "10410.96", "91.32", "8.68"];
const widest = "999999999.99";
const widestPoints = "9999999";

/** The sample and a–h witness the nine claim combinations; t, q, x1′, x3′, r1, r2, u, w are edges. */
export const fa45Contrasts: Readonly<Record<string, CustomerLoyaltyPointsContrast>> = {
  // The textbook's second period: E rises to 9,700 and the first period's revenue is deducted.
  t: fa45Contrast(
    { pointsRedeemed: "8500", expectedTotalRedemption: "9700", priorPointsRevenue: "4109.59" },
    fa45Standalone,
    fa45Allocation,
    ["7602.50", "3492.91", "1073.29"],
    ["discounted", "partial"],
  ),
  a: fa45Contrast(
    { pointsRedeemed: "0" },
    fa45Standalone,
    fa45Allocation,
    ["0.00", "0.00", "8675.80"],
    ["discounted", "none"],
  ),
  b: fa45Contrast(
    { pointsRedeemed: "9500" },
    fa45Standalone,
    fa45Allocation,
    ["8675.80", "8675.80", "0.00"],
    ["discounted", "complete"],
  ),
  c: fa45Contrast(
    { contractPrice: "109500.00" },
    fa45Standalone,
    atStandalone,
    ["4500.00", "4500.00", "5000.00"],
    ["atStandalone", "partial"],
  ),
  d: fa45Contrast(
    { contractPrice: "109500.00", pointsRedeemed: "0" },
    fa45Standalone,
    atStandalone,
    ["0.00", "0.00", "9500.00"],
    ["atStandalone", "none"],
  ),
  e: fa45Contrast(
    { contractPrice: "109500.00", pointsRedeemed: "9500" },
    fa45Standalone,
    atStandalone,
    ["9500.00", "9500.00", "0.00"],
    ["atStandalone", "complete"],
  ),
  f: fa45Contrast(
    { contractPrice: "120000.00" },
    fa45Standalone,
    premium,
    ["4931.51", "4931.51", "5479.45"],
    ["premium", "partial"],
  ),
  g: fa45Contrast(
    { contractPrice: "120000.00", pointsRedeemed: "0" },
    fa45Standalone,
    premium,
    ["0.00", "0.00", "10410.96"],
    ["premium", "none"],
  ),
  h: fa45Contrast(
    { contractPrice: "120000.00", pointsRedeemed: "9500" },
    fa45Standalone,
    premium,
    ["10410.96", "10410.96", "0.00"],
    ["premium", "complete"],
  ),
  // Q equals the exact C: nothing this period, and no rule is broken.
  q: fa45Contrast(
    { contractPrice: "109500.00", priorPointsRevenue: "4500.00" },
    fa45Standalone,
    atStandalone,
    ["4500.00", "0.00", "5000.00"],
    ["atStandalone", "partial"],
  ),
  // E = N is allowed.
  "x1′": fa45Contrast(
    { expectedTotalRedemption: "10000" },
    fa45Standalone,
    fa45Allocation,
    ["3904.11", "3904.11", "4771.69"],
    ["discounted", "partial"],
  ),
  // Q just below the exact C 4,109.589…: 0.01 this period.
  "x3′": fa45Contrast(
    { priorPointsRevenue: "4109.58" },
    fa45Standalone,
    fa45Allocation,
    ["4109.59", "0.01", "4566.21"],
    ["discounted", "partial"],
  ),
  // G and A are exactly 0.005 each and show 0.01, one cent more than P: the rounding footnote.
  r1: fa45Contrast(
    { contractPrice: "0.01", goodsStandalonePrice: "9500.00" },
    ["9500.00", "19000.00"],
    ["0.01", "0.01", "50.00", "50.00"],
    ["0.00", "0.00", "0.00"],
    ["discounted", "partial"],
  ),
  // The ratios 12.345% and 87.655% show 12.35 and 87.66, which add to 100.01.
  r2: fa45Contrast(
    { goodsStandalonePrice: "12345.00", pointsGranted: "87655", expectedRedemptionRate: "100.00" },
    ["87655.00", "100000.00"],
    ["12345.00", "87655.00", "12.35", "87.66"],
    ["41520.79", "41520.79", "46134.21"],
    ["atStandalone", "partial"],
  ),
  // u and r at their lower bounds: Sp is exactly 0.01.
  u: fa45Contrast(
    { pointValue: "0.01", expectedRedemptionRate: "0.01" },
    ["0.01", "100000.01"],
    ["99999.99", "0.01", "100.00", "0.00"],
    ["0.00", "0.00", "0.01"],
    ["discounted", "partial"],
  ),
  // The widest figures: S is 16 characters grouped.
  w: fa45Contrast(
    {
      contractPrice: widest,
      goodsStandalonePrice: widest,
      pointsGranted: widestPoints,
      pointValue: "99.99",
      expectedRedemptionRate: "100.00",
      pointsRedeemed: widestPoints,
      expectedTotalRedemption: widestPoints,
      priorPointsRevenue: "0.00",
    },
    ["999899900.01", "1999899900.00"],
    ["500025026.24", "499974973.75", "50.00", "50.00"],
    ["499974973.75", "499974973.75", "0.00"],
    ["discounted", "complete"],
  ),
};
