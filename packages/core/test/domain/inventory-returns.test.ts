import { describe, expect, it } from "vitest";
import type { FifoConsumption, FifoLayer } from "../../src/domain/inventory-fifo.ts";
import {
  INVENTORY_RETURN_LAYER_SHORT,
  purchaseReturnCost,
  SALES_RETURN_OVER_ISSUED,
  type SalesReturnPlanResult,
  salesReturnPlan,
} from "../../src/domain/inventory-returns.ts";

const UNIT = 1_000_000;

function layerWith(units: number, costMinor: number): FifoLayer {
  return {
    sequence: 1,
    inventoryAccount: "1300",
    originalQuantityMicros: 10 * UNIT,
    originalCostMinor: 1_000,
    remainingQuantityMicros: units * UNIT,
    remainingCostMinor: costMinor,
  };
}

function consumption(layerSequence: number, account: string, units: number, cost: number) {
  return {
    layerSequence,
    inventoryAccount: account,
    quantityMicros: units * UNIT,
    costMinor: cost,
  };
}

function planLines(result: SalesReturnPlanResult) {
  if (!result.ok) throw new Error(`unexpected ${result.code}`);
  return result.lines.map((line) => [
    line.inventoryAccount,
    line.quantityMicros / UNIT,
    line.costMinor,
  ]);
}

function planCost(result: SalesReturnPlanResult): number {
  if (!result.ok) throw new Error(`unexpected ${result.code}`);
  return result.lines.reduce((total, line) => total + line.costMinor, 0);
}

describe("purchaseReturnCost", () => {
  it("purchase return cost: partial takes round half-up, emptying takes the rest", () => {
    expect(purchaseReturnCost(layerWith(10, 1_000), 3 * UNIT)).toEqual({
      ok: true,
      costMinor: 300,
    });
    expect(purchaseReturnCost(layerWith(7, 700), 7 * UNIT)).toEqual({ ok: true, costMinor: 700 });
    expect(purchaseReturnCost(layerWith(3, 100), 1 * UNIT)).toEqual({ ok: true, costMinor: 33 });
  });

  it("purchase return layer short: reports the layer's remaining quantity", () => {
    expect(purchaseReturnCost(layerWith(2, 200), 3 * UNIT)).toEqual({
      ok: false,
      code: INVENTORY_RETURN_LAYER_SHORT,
      availableMicros: 2 * UNIT,
      requiredMicros: 3 * UNIT,
    });
  });
});

describe("salesReturnPlan", () => {
  const issue = [consumption(1, "1310", 4, 400), consumption(2, "1320", 6, 610)];

  it("sales return reverse order: newest layer first, cumulative quota per consumption", () => {
    expect(planLines(salesReturnPlan(issue, 0, 5 * UNIT))).toEqual([["1320", 5, 508]]);
    const second = salesReturnPlan(issue, 5 * UNIT, 5 * UNIT);
    expect(planLines(second)).toEqual([
      ["1320", 1, 102],
      ["1310", 4, 400],
    ]);
    expect(second.ok && second.lines.map((line) => line.parts)).toEqual([
      [{ layerSequence: 2, quantityMicros: UNIT, costMinor: 102 }],
      [{ layerSequence: 1, quantityMicros: 4 * UNIT, costMinor: 400 }],
    ]);
  });

  it("sales return groups consumptions of one account into one line", () => {
    const sameAccount = [consumption(1, "1310", 1, 100), consumption(3, "1310", 1, 50)];
    const result = salesReturnPlan(sameAccount, 0, 2 * UNIT);
    expect(planLines(result)).toEqual([["1310", 2, 150]]);
    expect(result.ok && result.lines[0]?.parts.map((part) => part.layerSequence)).toEqual([3, 1]);
  });

  it("sales return over issued: cumulative return above the issue is reported", () => {
    expect(salesReturnPlan(issue, 8 * UNIT, 3 * UNIT)).toEqual({
      ok: false,
      code: SALES_RETURN_OVER_ISSUED,
      issuedMicros: 10 * UNIT,
      requiredMicros: 11 * UNIT,
    });
  });

  it("sales return rejects malformed quantities and unordered consumptions", () => {
    const invalidQuantity = expect.objectContaining({ code: "INVALID_INPUT", rule: "quantity" });
    expect(() => salesReturnPlan(issue, 0, 0)).toThrowError(invalidQuantity);
    expect(() => salesReturnPlan(issue, -1, UNIT)).toThrowError(invalidQuantity);
    expect(() => salesReturnPlan([...issue].reverse(), 0, UNIT)).toThrowError(
      expect.objectContaining({ code: "INVALID_INPUT", rule: "sequence-order" }),
    );
  });

  it("sales return is linear: each consumption is read a constant number of times", () => {
    const count = 50_000;
    const sameAccount = Array.from({ length: count }, (_, index) =>
      consumption(index + 1, "1310", 1, 3),
    );
    let reads = 0;
    const counted = new Proxy(sameAccount, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) reads += 1;
        return Reflect.get(target, key, receiver);
      },
    });
    const result = salesReturnPlan(counted, 0, count * UNIT);
    expect(reads).toBeLessThanOrEqual(3 * count);
    expect(result.ok && result.lines[0]?.parts.length).toBe(count);
    expect(planCost(result)).toBe(3 * count);
  });

  it("sales return cumulative quota (seed 20261130): cost depends only on the cumulative quantity", () => {
    const random = seededRandom(20261130);
    for (let round = 0; round < 200; round += 1) {
      const consumptions = randomIssue(random);
      const issued = consumptions.reduce((total, item) => total + item.quantityMicros, 0);
      let returned = 0;
      let cumulativeCost = 0;
      for (const quantity of randomSplit(random, issued)) {
        cumulativeCost += planCost(salesReturnPlan(consumptions, returned, quantity));
        returned += quantity;
        expect(cumulativeCost).toBe(planCost(salesReturnPlan(consumptions, 0, returned)));
      }
      expect(cumulativeCost).toBe(consumptions.reduce((total, item) => total + item.costMinor, 0));
    }
  });
});

/** Mulberry32: a small deterministic generator so the property test is reproducible. */
function seededRandom(seed: number): (limit: number) => number {
  let state = seed >>> 0;
  return (limit) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return (((mixed ^ (mixed >>> 14)) >>> 0) % limit) + 1;
  };
}

function randomIssue(random: (limit: number) => number): FifoConsumption[] {
  return Array.from({ length: random(4) }, (_, index) => ({
    layerSequence: index + 1,
    inventoryAccount: random(2) === 1 ? "1310" : "1320",
    quantityMicros: random(7_000_000),
    costMinor: random(100_000) - 1,
  }));
}

function randomSplit(random: (limit: number) => number, total: number): number[] {
  const quantities: number[] = [];
  for (let left = total; left > 0; ) {
    const quantity = random(left);
    quantities.push(quantity);
    left -= quantity;
  }
  return quantities;
}
