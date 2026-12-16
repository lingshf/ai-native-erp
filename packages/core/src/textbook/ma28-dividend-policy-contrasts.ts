// MA-28 (FAMA-68, D1265): the task book's contrasts a–h, d1–d3 and w1–w4 (n1–n3 are in
// ma28-dividend-policy.ts), every figure by hand and checked by the integer-cent script
// design/tasks/FAMA-68-evidence/recompute-fama68.py (D841, rule 34). Each row is
// [E, Dr, Rr, Xr, Dp, Rp, Δ], then the two claims.
import type { DividendPolicyContrast } from "./dividend-policy-types.ts";
import { ma28Contrast } from "./ma28-dividend-policy.ts";

const MAX = "999999999.99";
const NEG = "-999999999.99";
const Z = "0.00";
const C = "0.01";
const need = "1080000.00";

export const ma28Contrasts = {
  // a. Net income below the equity need: no dividend, 80,000.00 of new equity.
  shortfall: ma28Contrast(
    { netIncome: "1000000" },
    [need, Z, "1000000.00", "80000.00", "400000.00", "600000.00", "-400000.00"],
    ["none", "fixed_higher"],
  ),
  // b. Net income exactly the equity need: everything retained, nothing raised.
  exact: ma28Contrast(
    { netIncome: "1080000" },
    [need, Z, need, Z, "432000.00", "648000.00", "-432000.00"],
    ["none", "fixed_higher"],
  ),
  // c. No fixed payout.
  noPayout: ma28Contrast(
    { payoutRatio: "0" },
    [need, "920000.00", need, Z, Z, "2000000.00", "920000.00"],
    ["pays", "residual_higher"],
  ),
  // d. The whole net income paid out.
  fullPayout: ma28Contrast(
    { payoutRatio: "100" },
    [need, "920000.00", need, Z, "2000000.00", Z, "-1080000.00"],
    ["pays", "fixed_higher"],
  ),
  // e. No equity in the target structure: the residual policy pays it all.
  noEquity: ma28Contrast(
    { targetEquityRatio: "0" },
    [Z, "2000000.00", Z, Z, "800000.00", "1200000.00", "1200000.00"],
    ["pays", "residual_higher"],
  ),
  // f. All equity.
  allEquity: ma28Contrast(
    { targetEquityRatio: "100" },
    ["1800000.00", "200000.00", "1800000.00", Z, "800000.00", "1200000.00", "-600000.00"],
    ["pays", "fixed_higher"],
  ),
  // g. A 46% payout pays what the residual policy does.
  samePaid: ma28Contrast(
    { payoutRatio: "46" },
    [need, "920000.00", need, Z, "920000.00", need, Z],
    ["pays", "equal"],
  ),
  // h. A shortfall and no fixed payout: neither policy pays.
  neitherPays: ma28Contrast(
    { netIncome: "1000000", payoutRatio: "0" },
    [need, Z, "1000000.00", "80000.00", Z, "1000000.00", Z],
    ["none", "equal"],
  ),
  // d1. Dp is exactly half a cent and rounds up.
  halfPayout: ma28Contrast(
    { netIncome: "0.01", investmentRequirement: "0", payoutRatio: "50" },
    [Z, C, Z, Z, C, Z, Z],
    ["pays", "equal"],
  ),
  // d2. E is exactly half a cent and rounds up; Dp = 0.008 rounds to 0.01.
  halfNeed: ma28Contrast(
    { netIncome: "0.02", investmentRequirement: "0.01", targetEquityRatio: "50" },
    [C, C, C, Z, C, C, Z],
    ["pays", "equal"],
  ),
  // d3. Under half a cent is dropped from E and Dp.
  belowHalf: ma28Contrast(
    {
      netIncome: "0.01",
      investmentRequirement: "0.01",
      targetEquityRatio: "49.99",
      payoutRatio: "49.99",
    },
    [Z, C, Z, Z, Z, C, C],
    ["pays", "residual_higher"],
  ),
  // w1–w4. The widest amounts, M and −M.
  w1: ma28Contrast(
    { netIncome: MAX, investmentRequirement: "0", targetEquityRatio: "0", payoutRatio: "0" },
    [Z, MAX, Z, Z, Z, MAX, MAX],
    ["pays", "residual_higher"],
  ),
  w2: ma28Contrast(
    { netIncome: MAX, investmentRequirement: MAX, targetEquityRatio: "100", payoutRatio: "100" },
    [MAX, Z, MAX, Z, MAX, Z, NEG],
    ["none", "fixed_higher"],
  ),
  w3: ma28Contrast(
    { netIncome: "0", investmentRequirement: MAX, targetEquityRatio: "100" },
    [MAX, Z, Z, MAX, Z, Z, Z],
    ["none", "equal"],
  ),
  w4: ma28Contrast(
    { netIncome: MAX, investmentRequirement: MAX, targetEquityRatio: "0", payoutRatio: "100" },
    [Z, MAX, Z, Z, MAX, Z, Z],
    ["pays", "equal"],
  ),
} as const satisfies Record<string, DividendPolicyContrast>;
