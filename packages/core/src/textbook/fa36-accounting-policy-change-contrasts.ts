// FA-36 (FAMA-69, D1271): the task book's contrasts a, b, b2, c–c3, e–g, d1–d6 and w1–w4 (n1–n3
// are in fa36-accounting-policy-change.ts), every figure by hand and checked by the integer-cent
// script design/tasks/FAMA-69-evidence/recompute-fama69.py (D841, rule 34). Each row is
// [T0, N0, T1, N1, C, R, U, T2, N2], then the three claims.
import type { AccountingPolicyChangeContrast } from "./accounting-policy-change-types.ts";
import { fa36Contrast } from "./fa36-accounting-policy-change.ts";

const M = "999999999.99";
const NEG_M = "-999999999.99";
const TWO_M = "1999999999.98";
const NEG_TWO_M = "-1999999999.98";
const Z = "0.00";
const notComputed = [null, null, null, null, null, Z, Z] as const;
const noTaxNoReserve = { taxRate: "0", reserveRate: "0" } as const;
const sampleEarlier = ["175000.00", "525000.00", "125000.00", "375000.00"] as const;
const sampleCumulative = [...sampleEarlier, "900000.00", "90000.00", "810000.00"] as const;
const sampleCurrent = ["50000.00", "150000.00"] as const;
const onlyEarlier = (earlierDifference: string) =>
  ({ earlierDifference, priorDifference: "0", currentDifference: "0" }) as const;

export const fa36Contrasts = {
  // a. The earlier years lose more than last year gains: the cumulative effect is a decrease.
  cumulativeDecrease: fa36Contrast(
    { earlierDifference: "-900000", priorDifference: "100000" },
    [
      "-225000.00",
      "-675000.00",
      "25000.00",
      "75000.00",
      "-600000.00",
      "-60000.00",
      "-540000.00",
      ...sampleCurrent,
    ],
    ["retrospective_application", "decrease", "increase"],
  ),
  // b. Last year cancels the earlier years: no cumulative effect.
  cumulativeNone: fa36Contrast(
    { priorDifference: "-700000" },
    ["175000.00", "525000.00", "-175000.00", "-525000.00", Z, Z, Z, ...sampleCurrent],
    ["retrospective_application", "none", "increase"],
  ),
  // b2. No difference anywhere.
  noDifference: fa36Contrast(
    { earlierDifference: "0", priorDifference: "0", currentDifference: "0" },
    [Z, Z, Z, Z, Z, Z, Z, Z, Z],
    ["retrospective_application", "none", "none"],
  ),
  // c. Impracticable: applied prospectively; nothing before this year is computed.
  prospective: fa36Contrast(
    { practicable: "no" },
    [...notComputed, ...sampleCurrent],
    ["prospective_application", "not_determined", "increase"],
  ),
  // c2. Prospective, this year's profit falls.
  prospectiveDecrease: fa36Contrast(
    { practicable: "no", currentDifference: "-200000" },
    [...notComputed, "-50000.00", "-150000.00"],
    ["prospective_application", "not_determined", "decrease"],
  ),
  // c3. Prospective, no difference this year.
  prospectiveNone: fa36Contrast(
    { practicable: "no", currentDifference: "0" },
    [...notComputed, Z, Z],
    ["prospective_application", "not_determined", "none"],
  ),
  // e. No tax and no reserve: every difference reaches the net figures whole.
  untaxed: fa36Contrast(
    noTaxNoReserve,
    [Z, "700000.00", Z, "500000.00", "1200000.00", Z, "1200000.00", Z, "200000.00"],
    ["retrospective_application", "increase", "increase"],
  ),
  // f. A 100% tax rate: the tax takes everything, so this year's net profit is unaffected.
  fullyTaxed: fa36Contrast(
    { taxRate: "100" },
    ["700000.00", Z, "500000.00", Z, Z, Z, Z, "200000.00", Z],
    ["retrospective_application", "none", "none"],
  ),
  // g. This year's profit falls while the cumulative effect rises.
  currentDecrease: fa36Contrast(
    { currentDifference: "-200000" },
    [...sampleCumulative, "-50000.00", "-150000.00"],
    ["retrospective_application", "increase", "decrease"],
  ),
  // d1. T0 is exactly half a cent and rounds up.
  halfUp: fa36Contrast(
    onlyEarlier("0.02"),
    ["0.01", "0.01", Z, Z, "0.01", Z, "0.01", Z, Z],
    ["retrospective_application", "increase", "none"],
  ),
  // d2. A negative half cent rounds away from zero.
  halfDown: fa36Contrast(
    onlyEarlier("-0.02"),
    ["-0.01", "-0.01", Z, Z, "-0.01", Z, "-0.01", Z, Z],
    ["retrospective_application", "decrease", "none"],
  ),
  // d3. Under half a cent is dropped.
  belowHalf: fa36Contrast(
    { ...onlyEarlier("0.01"), taxRate: "33.33" },
    [Z, "0.01", Z, Z, "0.01", Z, "0.01", Z, Z],
    ["retrospective_application", "increase", "none"],
  ),
  // d4. R is exactly half a cent and rounds up.
  reserveHalfUp: fa36Contrast(
    { ...onlyEarlier("0.01"), taxRate: "0", reserveRate: "50" },
    [Z, "0.01", Z, Z, "0.01", "0.01", Z, Z, Z],
    ["retrospective_application", "increase", "none"],
  ),
  // d5. A negative half-cent R rounds away from zero.
  reserveHalfDown: fa36Contrast(
    { ...onlyEarlier("-0.01"), taxRate: "0", reserveRate: "50" },
    [Z, "-0.01", Z, Z, "-0.01", "-0.01", Z, Z, Z],
    ["retrospective_application", "decrease", "none"],
  ),
  // d6. T2 is exactly half a cent and rounds up.
  currentHalfUp: fa36Contrast(
    { earlierDifference: "0", priorDifference: "0", currentDifference: "0.02" },
    [Z, Z, Z, Z, Z, Z, Z, "0.01", "0.01"],
    ["retrospective_application", "none", "increase"],
  ),
  // w1–w4. The widest amounts: M, −M, 2M and −2M.
  w1: fa36Contrast(
    { earlierDifference: M, priorDifference: M, currentDifference: M, ...noTaxNoReserve },
    [Z, M, Z, M, TWO_M, Z, TWO_M, Z, M],
    ["retrospective_application", "increase", "increase"],
  ),
  w2: fa36Contrast(
    {
      earlierDifference: NEG_M,
      priorDifference: NEG_M,
      currentDifference: NEG_M,
      taxRate: "0",
      reserveRate: "100",
    },
    [Z, NEG_M, Z, NEG_M, NEG_TWO_M, NEG_TWO_M, Z, Z, NEG_M],
    ["retrospective_application", "decrease", "decrease"],
  ),
  w3: fa36Contrast(
    { earlierDifference: NEG_M, priorDifference: NEG_M, currentDifference: NEG_M, taxRate: "100" },
    [NEG_M, Z, NEG_M, Z, Z, Z, Z, NEG_M, Z],
    ["retrospective_application", "none", "none"],
  ),
  w4: fa36Contrast(
    { earlierDifference: NEG_M, priorDifference: NEG_M, currentDifference: "0", ...noTaxNoReserve },
    [Z, NEG_M, Z, NEG_M, NEG_TWO_M, Z, NEG_TWO_M, Z, Z],
    ["retrospective_application", "decrease", "none"],
  ),
} as const satisfies Record<string, AccountingPolicyChangeContrast>;
