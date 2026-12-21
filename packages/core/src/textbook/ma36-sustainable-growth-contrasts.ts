// MA-36 (FAMA-80, D1316): the task book's contrasts a–e, f′, w1 and w2 (f and n1–n4 are in
// ma36-sustainable-growth.ts), every figure by hand and checked by the exact-fraction script
// design/tasks/FAMA-80-evidence/recompute-fama80.py (D841, rule 34). Each row is [ROE, g,
// required retention], then the claim; a, the sample and b witness the three values, c and d the
// two equality boundaries, c′ a planned growth that shows equal to g yet exceeds it.
import { ma36Contrast } from "./ma36-sustainable-growth.ts";
import type { SustainableGrowthContrast } from "./sustainable-growth-types.ts";

export const ma36Contrasts = {
  // a. Planned growth of 8%: within the sustainable rate.
  within: ma36Contrast({ plannedGrowth: "8" }, ["20.00", "8.70", "37.04"], "within"),
  // b. Planned growth of 50%: retention alone would have to exceed 100%.
  cannotClose: ma36Contrast(
    { plannedGrowth: "50" },
    ["20.00", "8.70", "166.67"],
    "retentionCannotClose",
  ),
  // c. All profit retained and 25% planned: exactly the sustainable rate, which is within.
  equalToRate: ma36Contrast(
    { retentionRatio: "100", plannedGrowth: "25" },
    ["20.00", "25.00", "100.00"],
    "within",
  ),
  // c′. 8.70% planned shows the same as g, yet the exact g is 2/23 ≈ 8.6957%.
  shownEqual: ma36Contrast(
    { plannedGrowth: "8.70" },
    ["20.00", "8.70", "40.02"],
    "retentionCloses",
  ),
  // d. 25% planned needs exactly 100% retention, which retention can still reach.
  fullRetention: ma36Contrast(
    { plannedGrowth: "25" },
    ["20.00", "8.70", "100.00"],
    "retentionCloses",
  ),
  // e. Nothing retained and nothing planned.
  noRetention: ma36Contrast(
    { retentionRatio: "0", plannedGrowth: "0" },
    ["20.00", "0.00", "0.00"],
    "within",
  ),
  // f′. Just below the whole-set rule.
  belowRule: ma36Contrast(
    { profitMargin: "50", retentionRatio: "99.99" },
    ["100.00", "999900.00", "10.71"],
    "within",
  ),
  // w1. The widest g: x = 1 − 10^-12.
  w1: ma36Contrast(
    {
      profitMargin: "99.01",
      assetTurnover: "37.37",
      equityMultiplier: "3.51",
      retentionRatio: "0.77",
      plannedGrowth: "100",
    },
    ["12987.01", "99999999999900.00", "0.39"],
    "within",
  ),
  // w2. The widest required retention: the smallest ROE with 100% planned.
  w2: ma36Contrast(
    {
      profitMargin: "0.01",
      assetTurnover: "0.01",
      equityMultiplier: "1.00",
      retentionRatio: "100",
      plannedGrowth: "100",
    },
    ["0.00", "0.00", "50000000.00"],
    "retentionCannotClose",
  ),
} as const satisfies Record<string, SustainableGrowthContrast>;
