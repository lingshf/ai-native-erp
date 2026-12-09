// FAMA-39 (D1090) AC 1–2: MA-16's hand-calculated figures and the contrasts, every key and its
// order; the two refusals; and, over 1,000 seeded random inputs, absorption profit − variable
// profit = ending fixed − beginning fixed = retained − released, the direction following its sign.
import { describe, expect, it } from "vitest";
import {
  calculateVariableCosting,
  type VariableCostingFigures,
  type VariableCostingInputs,
} from "@erp/core/contracts/variable-costing";
import { ma16Contrasts, ma16Refusals, ma16VariableCosting as ma16 } from "@erp/core/textbook";

/** Two-place decimal text as whole cents. */
const cents = (text: string) => BigInt(text.replace(".", ""));
const figuresOf = (inputs: VariableCostingInputs) => {
  const result = calculateVariableCosting(inputs);
  if (result.status !== "ok") throw new Error(`field issues: ${JSON.stringify(result.issues)}`);
  return result;
};

describe("MA-16 variable and absorption costing", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateVariableCosting(ma16.inputs))).toBe(
      JSON.stringify(ma16.expected),
    );
  });

  it.each(Object.entries(ma16Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateVariableCosting(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });

  it.each(Object.entries(ma16Refusals))("refuses %s with one field issue", (_, refusal) => {
    expect(calculateVariableCosting(refusal.inputs)).toEqual({
      status: "fieldIssues",
      issues: [{ path: [refusal.field], code: refusal.code }],
    });
  });

  it("case 9: a 0 sale beside a beginning layer is allowed, 0 production is not", () => {
    const { inputs } = ma16Contrasts.nothingSold;
    expect(calculateVariableCosting({ ...inputs, productionUnits: "0" })).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["productionUnits"], code: "too_small" }],
    });
  });

  it("case 3: the 3.3333 shown is never multiplied by the ending units (33,330.00)", () => {
    const figures = figuresOf(ma16Contrasts.rounding.inputs);
    expect(figures.unitFixedOverheadShown).toBe("3.3333");
    expect(figures.retainedCurrentFixed).not.toBe("33330.00");
  });
});

/** A seeded linear congruential generator: the same 1,000 cases on every run. */
function generator(seed: number) {
  let state = BigInt(seed);
  return (bound: number) => {
    state = (state * 6364136223846793005n + 1442695040888963407n) % 2n ** 64n;
    return Number((state >> 33n) % BigInt(bound));
  };
}
const money = (centsValue: number) => (centsValue / 100).toFixed(2);

function randomInputs(next: (bound: number) => number): VariableCostingInputs {
  const beginningUnits = next(4) === 0 ? 0 : next(50_000);
  const productionUnits = 1 + next(50_000);
  return {
    unitPrice: money(1 + next(10_000_000)),
    unitVariableProductionCost: money(next(5_000_000)),
    fixedManufacturingOverhead: money(next(1_000_000_000)),
    unitVariableSellingAdmin: money(next(1_000_000)),
    fixedSellingAdmin: money(next(500_000_000)),
    beginningUnits: String(beginningUnits),
    beginningFixedOverheadPerUnit: beginningUnits === 0 ? "0.00" : money(next(100_000)),
    productionUnits: String(productionUnits),
    salesUnits: String(next(beginningUnits + productionUnits + 1)),
  };
}

function expectReconciled(inputs: VariableCostingInputs, figures: VariableCostingFigures) {
  const difference = cents(figures.difference);
  const profits =
    cents(figures.absorptionCosting.operatingProfit) -
    cents(figures.variableCosting.operatingProfit);
  expect(difference).toBe(profits);
  expect(difference).toBe(cents(figures.endingFixed) - cents(figures.beginningFixed));
  expect(difference).toBe(cents(figures.retainedCurrentFixed) - cents(figures.releasedFixed));
  const sign = difference > 0n ? "absorptionHigher" : difference < 0n ? "variableHigher" : "equal";
  expect(figures.direction).toBe(sign);
  const { units, fromBeginning, fromCurrent } = figures.endingInventory;
  const available = Number(inputs.beginningUnits) + Number(inputs.productionUnits);
  expect(units).toBe(available - Number(inputs.salesUnits));
  expect(units).toBe(fromBeginning + fromCurrent);
  // The one rounding: retained × P is within P / 2 of F × endingFromCurrent.
  const P = BigInt(inputs.productionUnits);
  const off =
    cents(figures.retainedCurrentFixed) * P -
    cents(inputs.fixedManufacturingOverhead) * BigInt(fromCurrent);
  expect(2n * (off < 0n ? -off : off) <= P).toBe(true);
}

describe("MA-16 reconciliation over 1,000 seeded random inputs", () => {
  it("every case: the difference is the fixed overhead moved through inventory", () => {
    const next = generator(20260516);
    for (let i = 0; i < 1000; i += 1) {
      const inputs = randomInputs(next);
      expectReconciled(inputs, figuresOf(inputs));
    }
  });
});
