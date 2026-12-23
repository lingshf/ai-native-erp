// MA-38 (FAMA-83, D1322): the task book's contrasts a–g, f′, w1 and w2 (n1–n4 are in
// ma38-portfolio-risk.ts), every figure by hand and checked by the exact-fraction script
// design/tasks/FAMA-83-evidence/recompute-fama83.py (D841, rule 34). Each row is [wB, Rp, σp, σ̄],
// then the claim; the sample, a and b witness the three values, f and f′ figures that show
// equal yet differ, d and e one security only, g a riskless A and w2 a risk that falls to 0.
import { ma38Contrast } from "./ma38-portfolio-risk.ts";
import type { PortfolioRiskContrast } from "./portfolio-risk-types.ts";

/** w1 and w2: every return and standard deviation 100%. */
const widest = { returnA: "100", stdDevA: "100", returnB: "100", stdDevB: "100" };

export const ma38Contrasts = {
  // a. Perfectly positively correlated: no risk is spread.
  perfect: ma38Contrast(
    { correlation: "1.00" },
    ["50.00", "14.00", "16.00", "16.00"],
    "noReduction",
  ),
  // b. Perfectly negatively correlated.
  opposite: ma38Contrast(
    { correlation: "-1.00" },
    ["50.00", "14.00", "4.00", "16.00"],
    "belowLowerAsset",
  ),
  // c. Uncorrelated: √136.
  uncorrelated: ma38Contrast(
    { correlation: "0" },
    ["50.00", "14.00", "11.66", "16.00"],
    "belowLowerAsset",
  ),
  // d. All in A.
  onlyA: ma38Contrast({ weightA: "100" }, ["0.00", "10.00", "12.00", "12.00"], "noReduction"),
  // e. All in B.
  onlyB: ma38Contrast({ weightA: "0" }, ["100.00", "18.00", "20.00", "20.00"], "noReduction"),
  // g. A is riskless.
  risklessA: ma38Contrast({ stdDevA: "0" }, ["50.00", "14.00", "10.00", "10.00"], "noReduction"),
  // f. σp and σ̄ both show 19.92%, yet σp is exactly below σ̄.
  shownEqual: ma38Contrast(
    { weightA: "1", correlation: "0.99" },
    ["99.00", "17.92", "19.92", "19.92"],
    "belowWeightedAverage",
  ),
  // f′. σp shows 12.00%, A's own, yet is exactly below it.
  shownLower: ma38Contrast(
    { weightA: "56", correlation: "0.18" },
    ["44.00", "13.52", "12.00", "15.52"],
    "belowLowerAsset",
  ),
  // w1. The widest results.
  w1: ma38Contrast(
    { ...widest, correlation: "1.00" },
    ["50.00", "100.00", "100.00", "100.00"],
    "noReduction",
  ),
  // w2. The widest correlation; the risk falls to 0.
  w2: ma38Contrast(
    { ...widest, correlation: "-1.00" },
    ["50.00", "100.00", "0.00", "100.00"],
    "belowLowerAsset",
  ),
} as const satisfies Record<string, PortfolioRiskContrast>;
