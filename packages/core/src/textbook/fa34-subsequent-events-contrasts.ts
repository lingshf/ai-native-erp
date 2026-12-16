// FA-34 (FAMA-66, D1261): the task book's contrasts a–f, d1–d3 and w1–w4 (n1–n3 are in
// fa34-subsequent-events.ts), every figure by hand and checked by the integer-cent script
// design/tasks/FAMA-66-evidence/recompute-fama66.py (D841, rule 34). Each row is
// [D, T, N, R, U], then the two claims.
import { fa34Contrast } from "./fa34-subsequent-events.ts";
import type { SubsequentEventsContrast } from "./subsequent-events-types.ts";

const MAX = "999999999.99";
const NEG = "-999999999.99";
const zero = ["0.00", "0.00", "0.00", "0.00", "0.00"] as const;
const noTaxNoReserve = { taxRate: "0", reserveRate: "0" } as const;

export const fa34Contrasts = {
  // a. The settlement is below the provision: the loss decreases.
  lossDecrease: fa34Contrast(
    { settlement: "600000" },
    ["-200000.00", "-50000.00", "-150000.00", "-15000.00", "-135000.00"],
    ["adjusting", "loss_decrease"],
  ),
  // b. The settlement equals the provision: nothing is adjusted.
  noChange: fa34Contrast({ settlement: "800000" }, zero, ["adjusting", "none"]),
  // c. The condition did not exist at the reporting date: a non-adjusting event.
  nonAdjusting: fa34Contrast({ conditionExisted: "no" }, zero, ["non_adjusting", "none"]),
  // d1. T is exactly half a cent and rounds up.
  halfUp: fa34Contrast(
    { recognisedProvision: "0", settlement: "0.02" },
    ["0.02", "0.01", "0.01", "0.00", "0.01"],
    ["adjusting", "loss_increase"],
  ),
  // d2. A negative half cent rounds away from zero.
  halfDown: fa34Contrast(
    { recognisedProvision: "0.02", settlement: "0" },
    ["-0.02", "-0.01", "-0.01", "0.00", "-0.01"],
    ["adjusting", "loss_decrease"],
  ),
  // d3. Under half a cent is dropped.
  belowHalf: fa34Contrast(
    { recognisedProvision: "0", settlement: "0.01", taxRate: "33.33" },
    ["0.01", "0.00", "0.01", "0.00", "0.01"],
    ["adjusting", "loss_increase"],
  ),
  // e. No tax and no reserve: the whole loss reaches retained earnings.
  untaxed: fa34Contrast(
    { recognisedProvision: "0", ...noTaxNoReserve },
    ["1000000.00", "0.00", "1000000.00", "0.00", "1000000.00"],
    ["adjusting", "loss_increase"],
  ),
  // f. A 100% tax rate: the tax takes the whole loss.
  fullyTaxed: fa34Contrast(
    { recognisedProvision: "0", taxRate: "100" },
    ["1000000.00", "1000000.00", "0.00", "0.00", "0.00"],
    ["adjusting", "loss_increase"],
  ),
  // w1–w4. The widest amounts, M and −M.
  w1: fa34Contrast(
    { recognisedProvision: "0", settlement: MAX, ...noTaxNoReserve },
    [MAX, "0.00", MAX, "0.00", MAX],
    ["adjusting", "loss_increase"],
  ),
  w2: fa34Contrast(
    { recognisedProvision: MAX, settlement: "0", taxRate: "100", reserveRate: "0" },
    [NEG, NEG, "0.00", "0.00", "0.00"],
    ["adjusting", "loss_decrease"],
  ),
  w3: fa34Contrast(
    { recognisedProvision: "0", settlement: MAX, taxRate: "0", reserveRate: "100" },
    [MAX, "0.00", MAX, MAX, "0.00"],
    ["adjusting", "loss_increase"],
  ),
  w4: fa34Contrast(
    { recognisedProvision: MAX, settlement: "0", ...noTaxNoReserve },
    [NEG, "0.00", NEG, "0.00", NEG],
    ["adjusting", "loss_decrease"],
  ),
} as const satisfies Record<string, SubsequentEventsContrast>;
