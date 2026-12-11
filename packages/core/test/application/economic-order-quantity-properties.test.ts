// FAMA-49 (D1142) AC 1: over 500 seeded random inputs, up to case 8's size, Q has the least exact
// annual cost of all whole quantities, the smaller on a tie (the cost is convex in Q, so its
// neighbours suffice); a custom quantity never costs less once rounded; the total and the sum of
// its parts differ by at most a cent; and ROP = ⌈DL / W⌉ + SS. The exact cost is computed here
// independently of the calculation, as a fraction compared by cross-multiplying.
import {
  calculateEconomicOrderQuantity,
  type EconomicOrderQuantityFigures,
  type EconomicOrderQuantityInput,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";

/** A seeded linear congruential generator: the same cases on every run. */
function generator(seed: number) {
  let state = BigInt(seed);
  return (bound: bigint) => {
    state = (state * 6364136223846793005n + 1442695040888963407n) % 2n ** 64n;
    return (state >> 11n) % bound;
  };
}

const decimal = (cents: bigint) => `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
const cents = (amount: string) => {
  const [whole = "0", fraction = ""] = amount.split(".");
  return BigInt(whole + fraction.padEnd(2, "0"));
};

/** Sizes spread over every order of magnitude, so some cases fall below one unit and some tie. */
function randomInput(next: (bound: bigint) => bigint): EconomicOrderQuantityInput {
  const count = (min: bigint) => min + next(10n ** (next(9n) + 1n) - min);
  const cost = () => decimal(1n + next(10n ** (next(11n) + 1n) - 1n));
  const workingDays = 1n + next(366n);
  const custom = next(3n) === 0n ? {} : { customQuantity: String(count(1n)) };
  return {
    demand: String(count(1n)),
    orderCost: cost(),
    holdingCost: cost(),
    workingDays: String(workingDays),
    leadDays: String(next(workingDays + 1n)),
    safetyStock: String(count(0n)),
    ...custom,
  };
}

/** The annual ordering and holding cost of `quantity`, as cents × 2Q: 2DK + Q²H. */
function exactCost(input: EconomicOrderQuantityInput, quantity: bigint) {
  const twiceOrdering = 2n * BigInt(input.demand) * cents(input.orderCost);
  return twiceOrdering + quantity * quantity * cents(input.holdingCost);
}
/** tc(a) compared with tc(b): negative, zero or positive. */
function compareCost(input: EconomicOrderQuantityInput, a: bigint, b: bigint) {
  const difference = exactCost(input, a) * b - exactCost(input, b) * a;
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
}

function figuresOf(input: EconomicOrderQuantityInput): EconomicOrderQuantityFigures {
  const { result } = calculateEconomicOrderQuantity(input);
  if (result.status !== "ok") throw new Error(JSON.stringify(input));
  return result;
}

function checkCase(input: EconomicOrderQuantityInput) {
  const figures = figuresOf(input);
  const quantity = BigInt(figures.quantity);
  expect(compareCost(input, quantity, quantity + 1n)).toBeLessThanOrEqual(0);
  if (quantity > 1n) expect(compareCost(input, quantity - 1n, quantity)).toBe(1);
  const parts = [figures.orderingCost, figures.holdingCost, figures.safetyStockCost];
  const sum = parts.reduce((total, part) => total + cents(part), 0n);
  const gap = sum - cents(figures.total);
  expect(gap >= -1n && gap <= 1n).toBe(true);
  const demandInLead = BigInt(input.demand) * BigInt(input.leadDays);
  const workingDays = BigInt(input.workingDays);
  const roundedUp = (demandInLead + workingDays - 1n) / workingDays;
  expect(figures.reorderPoint).toBe(String(roundedUp + BigInt(input.safetyStock)));
  if (figures.custom) expect(cents(figures.custom.extra)).toBeGreaterThanOrEqual(0n);
  return figures;
}

describe("MA-20 cheapest quantity, rounding and reorder point", () => {
  it("hold over 500 random inputs", () => {
    const next = generator(49);
    const inputs = Array.from({ length: 500 }, () => randomInput(next));
    const results = inputs.map(checkCase);
    // Enough cases compare neighbours and carry a custom quantity for the rules to be tested.
    expect(results.filter((figures) => figures.candidates.length === 2).length).toBeGreaterThan(
      100,
    );
    expect(results.filter((figures) => figures.custom).length).toBeGreaterThan(100);
  });
});
