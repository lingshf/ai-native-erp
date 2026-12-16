// FA-35 (FAMA-67, D1263): the task book's contrasts a–f (with c2 and c3), d1–d3 and w1–w4 (n1–n3
// are in fa35-error-correction.ts), every figure by hand and checked by the integer-cent script
// design/tasks/FAMA-67-evidence/recompute-fama67.py (D841, rule 34). Each row is [D, T, N, R, U],
// then the two claims.
import type { ErrorCorrectionContrast } from "./error-correction-types.ts";
import { fa35Contrast } from "./fa35-error-correction.ts";

const MAX = "999999999.99";
const NEG = "-999999999.99";
const zero = ["0.00", "0.00", "0.00", "0.00", "0.00"] as const;
const noTaxNoReserve = { taxRate: "0", reserveRate: "0" } as const;
const understated = ["-300000.00", "-75000.00", "-225000.00"] as const;

export const fa35Contrasts = {
  // a. More expense was recorded than should have been: the prior profit was understated.
  profitUnderstated: fa35Contrast(
    { recordedExpense: "800000" },
    [...understated, "-22500.00", "-202500.00"],
    ["retrospective_restatement", "profit_understated"],
  ),
  // b. The recorded expense was right: nothing to correct.
  noDifference: fa35Contrast({ recordedExpense: "500000" }, zero, [
    "retrospective_restatement",
    "none",
  ]),
  // c. An immaterial error is corrected in the current period: R and U are 0.
  immaterial: fa35Contrast(
    { material: "no" },
    ["500000.00", "125000.00", "375000.00", "0.00", "0.00"],
    ["current_period", "profit_overstated"],
  ),
  // c2. An immaterial error that understated the prior profit.
  immaterialUnderstated: fa35Contrast(
    { material: "no", recordedExpense: "800000" },
    [...understated, "0.00", "0.00"],
    ["current_period", "profit_understated"],
  ),
  // c3. An immaterial error with nothing to correct.
  immaterialNoDifference: fa35Contrast({ material: "no", recordedExpense: "500000" }, zero, [
    "current_period",
    "none",
  ]),
  // d1. T is exactly half a cent and rounds up.
  halfUp: fa35Contrast(
    { recordedExpense: "0", correctExpense: "0.02" },
    ["0.02", "0.01", "0.01", "0.00", "0.01"],
    ["retrospective_restatement", "profit_overstated"],
  ),
  // d2. A negative half cent rounds away from zero.
  halfDown: fa35Contrast(
    { recordedExpense: "0.02", correctExpense: "0" },
    ["-0.02", "-0.01", "-0.01", "0.00", "-0.01"],
    ["retrospective_restatement", "profit_understated"],
  ),
  // d3. Under half a cent is dropped.
  belowHalf: fa35Contrast(
    { recordedExpense: "0", correctExpense: "0.01", taxRate: "33.33" },
    ["0.01", "0.00", "0.01", "0.00", "0.01"],
    ["retrospective_restatement", "profit_overstated"],
  ),
  // e. No tax and no reserve: the whole adjustment reaches the undistributed profit.
  untaxed: fa35Contrast(
    noTaxNoReserve,
    ["500000.00", "0.00", "500000.00", "0.00", "500000.00"],
    ["retrospective_restatement", "profit_overstated"],
  ),
  // f. A 100% tax rate: the tax takes the whole adjustment.
  fullyTaxed: fa35Contrast(
    { taxRate: "100" },
    ["500000.00", "500000.00", "0.00", "0.00", "0.00"],
    ["retrospective_restatement", "profit_overstated"],
  ),
  // w1–w4. The widest amounts, M and −M.
  w1: fa35Contrast(
    { recordedExpense: "0", correctExpense: MAX, ...noTaxNoReserve },
    [MAX, "0.00", MAX, "0.00", MAX],
    ["retrospective_restatement", "profit_overstated"],
  ),
  w2: fa35Contrast(
    { recordedExpense: MAX, correctExpense: "0", taxRate: "100", reserveRate: "0" },
    [NEG, NEG, "0.00", "0.00", "0.00"],
    ["retrospective_restatement", "profit_understated"],
  ),
  w3: fa35Contrast(
    { recordedExpense: "0", correctExpense: MAX, taxRate: "0", reserveRate: "100" },
    [MAX, "0.00", MAX, MAX, "0.00"],
    ["retrospective_restatement", "profit_overstated"],
  ),
  w4: fa35Contrast(
    { recordedExpense: MAX, correctExpense: "0", ...noTaxNoReserve },
    [NEG, "0.00", NEG, "0.00", NEG],
    ["retrospective_restatement", "profit_understated"],
  ),
} as const satisfies Record<string, ErrorCorrectionContrast>;
