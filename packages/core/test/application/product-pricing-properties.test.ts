// FAMA-76 (D1310) AC 1: over 20,000 seeded random inputs (seed 76) the page's result equals an
// independent oracle written from the task book's formulas, rounding half a cent away from zero.
// On every result: UMC = VMC + FOHu, TC = TP − TPr, gap = UMC − TC; every row within the task
// book's 宽度 bounds (gap from −9,999,999.98 to 1,002,999,999.96; TPr may round up to TP, so TC
// = 0.00 occurs, as the book's recompute counts it — TPr ≤ TP, not < TP); grouped, every row at most 16
// characters; and the claims are the gate's (gap > 0, P1 > TP). All four claim cells occur.
import {
  calculateProductPricing,
  type ProductPricingInput,
} from "@erp/core/contracts/product-pricing";
import { describe, expect, it } from "vitest";
import { cellOf, everyCell, figuresOf, rowsOf } from "../support/product-pricing.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const R = 10_000n;

const cents = (text: string) => BigInt(text.replace(".", ""));
const signed = (units: bigint) =>
  `${units < 0n ? "-" : ""}${twoPlaces(units < 0n ? -units : units)}`;
const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);

/** x ÷ d (x ≥ 0, d > 0) rounded half up — away from zero, as no row here is negative. */
const halfUp = (x: bigint, d: bigint) => (2n * x + d) / (2n * d);

/** A value from `low` to `high` of a random magnitude that often lands on either end. */
function amount(next: Next, low: bigint, high: bigint) {
  const roll = next(8n);
  if (roll < 2n) return roll === 0n ? low : high;
  const top = 10n ** inRange(next, 0n, 11n);
  return inRange(next, low, top < high ? (top > low ? top : low) : high);
}

function randomInput(next: Next): ProductPricingInput {
  return {
    directMaterials: twoPlaces(amount(next, 1n, 99_999_999n)),
    directLabour: twoPlaces(amount(next, 0n, 99_999_999n)),
    variableOverhead: twoPlaces(amount(next, 0n, 99_999_999n)),
    fixedOverhead: twoPlaces(amount(next, 0n, 99_999_999_999n)),
    quantity: String(amount(next, 1n, 9_999_999n)),
    fullCostMarkup: twoPlaces(amount(next, 0n, 50_000n)),
    variableCostMarkup: twoPlaces(amount(next, 0n, 100_000n)),
    targetPrice: twoPlaces(amount(next, 1n, 999_999_999n)),
    targetMargin: twoPlaces(amount(next, 0n, 9_999n)),
  };
}

/** The task book's rows (D1310 计算) in cents. */
function oracleCents(input: ProductPricingInput) {
  const [dm, dl, voh, foh, , m1, m2, tp, tm] = Object.values(input).map(cents) as bigint[];
  const quantity = BigInt(input.quantity);
  const vmc = dm + dl + voh;
  const fohu = halfUp(foh, quantity);
  const umc = vmc + fohu;
  const tpr = halfUp(tp * tm, R);
  return {
    vmc,
    fohu,
    umc,
    p1: halfUp(umc * (R + m1), R),
    p2: halfUp(vmc * (R + m2), R),
    tp,
    tpr,
    tc: tp - tpr,
    gap: umc - (tp - tpr),
  };
}

/** The task book's figures and claims, keys in the result's order. */
function oracle(input: ProductPricingInput) {
  const rows = oracleCents(input);
  return {
    status: "calculated",
    unitVariableCost: signed(rows.vmc),
    unitFixedOverhead: signed(rows.fohu),
    unitManufacturingCost: signed(rows.umc),
    fullCostPlusPrice: signed(rows.p1),
    variableCostPlusPrice: signed(rows.p2),
    unitTargetProfit: signed(rows.tpr),
    targetCost: signed(rows.tc),
    costGap: signed(rows.gap),
    claims: {
      gap: rows.gap > 0n ? "aboveTarget" : "withinTarget",
      fullPrice: rows.p1 > rows.tp ? "aboveMarket" : "notAboveMarket",
    },
  };
}

const next = seededGenerator(76);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const where = (input: ProductPricingInput) => `input ${JSON.stringify(input)}`;
const within = (value: bigint, low: bigint, high: bigint) => low <= value && value <= high;

describe("MA-33 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order", () => {
    for (const input of inputs) {
      const result = calculateProductPricing(input);
      expect(JSON.stringify(result), where(input)).toBe(JSON.stringify(oracle(input)));
    }
  });

  it("each result: the table adds up and every row stays within the 宽度 bounds", () => {
    for (const input of inputs) {
      const [vmc, fohu, umc, p1, p2, tp, tpr, tc, gap] = rowsOf(input).map((row) =>
        cents(row.replaceAll(",", "")),
      ) as bigint[];
      const facts = [
        umc === vmc + fohu && tc === tp - tpr && gap === umc - tc,
        within(vmc, 1n, 299_999_997n) && within(fohu, 0n, 99_999_999_999n),
        within(umc, 1n, 100_299_999_996n) && within(p1, umc, 601_799_999_976n),
        within(p2, vmc, 3_299_999_967n),
        within(tpr, 0n, tp) && within(tc, 0n, 999_999_999n),
        within(gap, -999_999_998n, 100_299_999_996n),
      ];
      expect(facts, where(input)).toEqual([true, true, true, true, true, true]);
    }
  });

  it("each result: every grouped row is at most 16 characters", () => {
    for (const input of inputs) {
      const widest = Math.max(...rowsOf(input).map((row) => row.length));
      expect(widest, where(input)).toBeLessThanOrEqual(16);
    }
  });

  it("each result: the claims are the gate's — gap > 0, P1 > TP", () => {
    for (const input of inputs) {
      const figures = figuresOf(input);
      const gap = cents(figures.costGap) > 0n ? "aboveTarget" : "withinTarget";
      const above = cents(figures.fullCostPlusPrice) > cents(input.targetPrice);
      const fullPrice = above ? "aboveMarket" : "notAboveMarket";
      expect(figures.claims, where(input)).toEqual({ gap, fullPrice });
    }
  });

  it("all four claim cells occur", () => {
    const cells = new Set(inputs.map(cellOf));
    expect([...cells].sort()).toEqual([...everyCell].sort());
  });
});
