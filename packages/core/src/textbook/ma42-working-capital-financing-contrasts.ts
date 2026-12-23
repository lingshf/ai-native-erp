// MA-42 (FAMA-91, D1341): the task book's contrasts a–e, z′, z″, r, g′, o, x2′, w and w2 (the rule
// breaks x1, x2 and x1+x2 and the field errors n1–n8 are in ma42-working-capital-financing.ts),
// every figure from the exact-fraction script design/tasks/FAMA-91-evidence/recompute-fama91.py
// (D841, rule 34). Each contrast is long-term sources, then the trough's and the peak's column
// [operating current assets, total assets, temporary debt, idle funds, ratio], then the claims.
// The sample, a, b, c and d witness the five reachable claim pairs; z′ and z″ show 1.00 at the
// trough yet are above and below 1; e shows 1.00 at the peak with 0.01 of temporary debt.
import {
  ma42Claims as claims,
  ma42Contrast as contrast,
} from "./ma42-working-capital-financing.ts";
import type { WorkingCapitalFinancingContrast } from "./working-capital-financing-types.ts";

const max = "999999999.99";
const troughOfSample = ["2000000.00", "7000000.00", "0.00", "500000.00", "1.25"] as const;

export const ma42Contrasts = {
  // a. EQ 3,500,000: the trough ratio is exactly 1.
  matching: contrast(
    { equity: "3500000" },
    "7000000.00",
    ["2000000.00", "7000000.00", "0.00", "0.00", "1.00"],
    ["5000000.00", "10000000.00", "3000000.00", "0.00", "0.40"],
    claims("matching", "some"),
  ),
  // b. EQ 3,000,000: temporary debt funds part of the permanent assets.
  aggressive: contrast(
    { equity: "3000000" },
    "6500000.00",
    ["2000000.00", "7000000.00", "500000.00", "0.00", "0.75"],
    ["5000000.00", "10000000.00", "3500000.00", "0.00", "0.30"],
    claims("aggressive", "some"),
  ),
  // c. VCA 500,000: long-term sources fund the peak too.
  noPeakBorrowing: contrast(
    { volatileCurrentAssets: "500000" },
    "7500000.00",
    troughOfSample,
    ["2500000.00", "7500000.00", "0.00", "0.00", "1.00"],
    claims("conservative", "none"),
  ),
  // d. EQ 3,500,000, VCA 0: matching with no seasonal need.
  matchingNoPeak: contrast(
    { equity: "3500000", volatileCurrentAssets: "0" },
    "7000000.00",
    ["2000000.00", "7000000.00", "0.00", "0.00", "1.00"],
    ["2000000.00", "7000000.00", "0.00", "0.00", "1.00"],
    claims("matching", "none"),
  ),
  // e. VCA 500,000.01: the peak needs 0.01 of temporary debt; its ratio shows 1.00.
  peakCent: contrast(
    { volatileCurrentAssets: "500000.01" },
    "7500000.00",
    troughOfSample,
    ["2500000.01", "7500000.01", "0.01", "0.00", "1.00"],
    claims("conservative", "some"),
  ),
  // z′. EQ 3,500,000.01: the trough ratio shows 1.00 but is exactly above 1.
  troughJustAbove: contrast(
    { equity: "3500000.01" },
    "7000000.01",
    ["2000000.00", "7000000.00", "0.00", "0.01", "1.00"],
    ["5000000.00", "10000000.00", "2999999.99", "0.00", "0.40"],
    claims("conservative", "some"),
  ),
  // z″. EQ 3,499,999.99: the trough ratio shows 1.00 but is exactly below 1.
  troughJustBelow: contrast(
    { equity: "3499999.99" },
    "6999999.99",
    ["2000000.00", "7000000.00", "0.01", "0.00", "1.00"],
    ["5000000.00", "10000000.00", "3000000.01", "0.00", "0.40"],
    claims("aggressive", "some"),
  ),
  // r. VCA 1,500,000: the peak ratio 2.5 ÷ 3.5 = 5/7 rounds to 0.71.
  roundedPeak: contrast(
    { volatileCurrentAssets: "1500000" },
    "7500000.00",
    troughOfSample,
    ["3500000.00", "8500000.00", "1000000.00", "0.00", "0.71"],
    claims("conservative", "some"),
  ),
  // g′. LA 7,500,000: long-term sources exactly cover long-term assets; both ratios 0.
  sourcesEqualLongTermAssets: contrast(
    { longTermAssets: "7500000" },
    "7500000.00",
    ["2000000.00", "9500000.00", "2000000.00", "0.00", "0.00"],
    ["5000000.00", "12500000.00", "5000000.00", "0.00", "0.00"],
    claims("aggressive", "some"),
  ),
  // o. LA, EQ, LD and OCL all 0: the lower bounds.
  lowerBounds: contrast(
    { longTermAssets: "0", equity: "0", longTermDebt: "0", operatingCurrentLiabilities: "0" },
    "0.00",
    ["2000000.00", "2000000.00", "2000000.00", "0.00", "0.00"],
    ["5000000.00", "5000000.00", "5000000.00", "0.00", "0.00"],
    claims("aggressive", "some"),
  ),
  // x2′. SCA 25,000: a trough ratio of exactly 100 is allowed.
  ratioHundred: contrast(
    { stableCurrentAssets: "25000" },
    "7500000.00",
    ["25000.00", "5025000.00", "0.00", "2475000.00", "100.00"],
    ["3025000.00", "8025000.00", "525000.00", "0.00", "0.83"],
    claims("conservative", "some"),
  ),
  // w. LA 0, the other five at the upper bound: the widest sources and idle funds.
  widest: contrast(
    {
      ...{ longTermAssets: "0", stableCurrentAssets: max, volatileCurrentAssets: max },
      ...{ equity: max, longTermDebt: max, operatingCurrentLiabilities: max },
    },
    "2999999999.97",
    [max, max, "0.00", "1999999999.98", "3.00"],
    ["1999999999.98", "1999999999.98", "0.00", max, "1.50"],
    claims("conservative", "none"),
  ),
  // w2. LA, SCA, VCA and EQ at the upper bound, LD and OCL 0: the widest peak assets and debt.
  widestDebt: contrast(
    {
      ...{ longTermAssets: max, stableCurrentAssets: max, volatileCurrentAssets: max },
      ...{ equity: max, longTermDebt: "0", operatingCurrentLiabilities: "0" },
    },
    max,
    [max, "1999999999.98", max, "0.00", "0.00"],
    ["1999999999.98", "2999999999.97", "1999999999.98", "0.00", "0.00"],
    claims("aggressive", "some"),
  ),
} as const satisfies Record<string, WorkingCapitalFinancingContrast>;
