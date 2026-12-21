// MA-32 (FAMA-73, D1299): the task book's contrasts a–e, n2′, n4″, t1, t2 and w1–w3 (n1–n4 are
// in ma32-enterprise-valuation.ts), every figure by hand and checked by the integer-cent script
// design/tasks/FAMA-73-evidence/recompute-fama73.py (D841, rule 34). Each row is
// [PV1, PV2, PV3, PVF, TV, PVTV, E, Q], then the claims; together they witness all four claim
// cells. t1 and t2 complete the script's single-figure rows with its own `compute`; t2 sets
// g = 0, as w = 0.16% needs a growth rate below it.
import { ma32Contrast, ma32EntityFigures } from "./ma32-enterprise-valuation.ts";
import type { EnterpriseValuationContrast } from "./enterprise-valuation-types.ts";

const F_MAX = "999999.99";
const ND_MAX = "999999999.99";
const highWacc = { wacc: "30", growthRate: "0" } as const;
const highWaccFigures = [
  "461.54",
  "414.20",
  "364.13",
  "1239.87",
  "2666.67",
  "1213.78",
  "2453.65",
] as const;
const edge = { wacc: "50.01", growthRate: "50" } as const;
const halfCent = { wacc: "0.16", growthRate: "0" } as const;

export const ma32Contrasts = {
  // a. A high cost of capital and no growth: the forecast years dominate; equity below zero.
  highWacc: ma32Contrast(highWacc, [...highWaccFigures, "-546.35"], ["notDominant", "nonPositive"]),
  // b. Net debt above the entity value.
  heavyDebt: ma32Contrast(
    { netDebt: "20000" },
    [...ma32EntityFigures, "-5652.90"],
    ["dominant", "nonPositive"],
  ),
  // c. As a, with net financial assets: equity above zero.
  netAssets: ma32Contrast(
    { ...highWacc, netDebt: "-500" },
    [...highWaccFigures, "2953.65"],
    ["notDominant", "positive"],
  ),
  // d. Net debt equal to the entity value: zero equity is not positive.
  zeroEquity: ma32Contrast(
    { netDebt: "14347.10" },
    [...ma32EntityFigures, "0.00"],
    ["dominant", "nonPositive"],
  ),
  // e. A negative first year.
  negativeYear: ma32Contrast(
    { fcf1: "-500", fcf2: "200" },
    ["-454.55", "165.29", "601.05", "311.79", "16800.00", "12622.09", "12933.88", "9933.88"],
    ["dominant", "positive"],
  ),
  // n2′. A growth rate of "-0" reads as 0 (the script's `compute` with g = 0).
  negativeZero: ma32Contrast(
    { growthRate: "-0" },
    ["545.45", "578.51", "601.05", "1725.01", "8000.00", "6010.52", "7735.53", "4735.53"],
    ["dominant", "positive"],
  ),
  // t1. PVTV from the exact TV (1.43), not the rounded 1.91 (which would give 1.44).
  exactTerminal: ma32Contrast(
    { fcf3: "0.11", growthRate: "4" },
    ["545.45", "578.51", "0.08", "1124.04", "1.91", "1.43", "1125.47", "-1874.53"],
    ["notDominant", "nonPositive"],
  ),
  // t2. PV1 is exactly half a cent above 3.12 and rounds away from zero.
  halfCentUp: ma32Contrast(
    { ...halfCent, fcf1: "3.13" },
    ["3.13", "697.77", "796.17", "1497.07", "500000.00", "497607.66", "499104.73", "496104.73"],
    ["dominant", "positive"],
  ),
  // t2. The same half cent below zero rounds away from zero too.
  halfCentDown: ma32Contrast(
    { ...halfCent, fcf1: "-3.13" },
    ["-3.13", "697.77", "796.17", "1490.81", "500000.00", "497607.66", "499098.47", "496098.47"],
    ["dominant", "positive"],
  ),
  // w1. The widest equity: the largest flows, the lowest cost of capital, net financial assets.
  w1: ma32Contrast(
    { fcf1: F_MAX, fcf2: F_MAX, fcf3: F_MAX, wacc: "0.01", growthRate: "0", netDebt: `-${ND_MAX}` },
    [
      "999900.00",
      "999800.02",
      "999700.05",
      "2999400.07",
      "9999999900.00",
      "9997000499.93",
      "9999999900.00",
      "10999999899.99",
    ],
    ["dominant", "positive"],
  ),
  // w2. The lowest equity: negative forecast years and the largest net debt.
  w2: ma32Contrast(
    {
      fcf1: `-${F_MAX}`,
      fcf2: `-${F_MAX}`,
      fcf3: "0.01",
      wacc: "0.01",
      growthRate: "0",
      netDebt: ND_MAX,
    },
    [
      "-999900.00",
      "-999800.02",
      "0.01",
      "-1999700.01",
      "100.00",
      "99.97",
      "-1999600.04",
      "-1001999600.03",
    ],
    ["dominant", "nonPositive"],
  ),
  // w3 (and n4″). The cost of capital only 0.01% above the growth rate: the widest TV.
  w3: ma32Contrast(
    { fcf1: F_MAX, fcf2: F_MAX, fcf3: F_MAX, ...edge, netDebt: "0" },
    [
      "666622.22",
      "444385.19",
      "296237.04",
      "1407244.45",
      "14999999850.00",
      "4443555629.63",
      "4444962874.08",
      "4444962874.08",
    ],
    ["dominant", "positive"],
  ),
} as const satisfies Record<string, EnterpriseValuationContrast>;
