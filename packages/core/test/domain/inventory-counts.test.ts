import { describe, expect, it } from "vitest";
import {
  COUNT_ACTIONS,
  COUNT_STATES,
  type CountState,
  countDifference,
  nextCountState,
  shortagePlan,
  surplusCost,
} from "../../src/domain/inventory-counts.ts";
import {
  consume,
  type FifoInvalidRule,
  type FifoLayer,
  INSUFFICIENT_STOCK,
  receive,
} from "../../src/domain/inventory-fifo.ts";

const UNIT = 1_000_000;
const STOCK = "1300";

function layersOf(...receipts: Array<[sequence: number, units: number, cost: number]>) {
  return receipts.reduce<FifoLayer[]>(
    (layers, [sequence, units, costMinor]) =>
      receive(layers, {
        sequence,
        inventoryAccount: STOCK,
        quantityMicros: units * UNIT,
        costMinor,
      }),
    [],
  );
}

function issueCost(result: ReturnType<typeof shortagePlan>) {
  return result.ok ? result.issue.costMinor : result.code;
}

function ruleOf(action: () => unknown): FifoInvalidRule | undefined {
  try {
    action();
  } catch (error) {
    return (error as { rule?: FifoInvalidRule }).rule;
  }
  return undefined;
}

describe("inventory counts", () => {
  it("difference: surplus, shortage and none carry the absolute quantity", () => {
    expect(countDifference(20 * UNIT, 23 * UNIT)).toEqual({
      kind: "surplus",
      quantityMicros: 3 * UNIT,
    });
    expect(countDifference(20 * UNIT, 13 * UNIT)).toEqual({
      kind: "shortage",
      quantityMicros: 7 * UNIT,
    });
    expect(countDifference(20 * UNIT, 20 * UNIT)).toEqual({ kind: "none", quantityMicros: 0 });
    expect(countDifference(0, 0)).toEqual({ kind: "none", quantityMicros: 0 });
    expect(ruleOf(() => countDifference(-1, 0))).toBe("quantity");
    expect(ruleOf(() => countDifference(0, 0.5))).toBe("quantity");
  });

  it("shortage fifo (INV-AC-32): takes the earliest layers with D650 rounding", () => {
    const layers = layersOf([1, 10, 1_000], [2, 10, 1_300]);
    expect(issueCost(shortagePlan(layers, 7 * UNIT))).toBe(700);
    const twelve = shortagePlan(layers, 12 * UNIT);
    expect(issueCost(twelve)).toBe(1_260);
    expect(twelve.ok && twelve.issue.consumptions.map((item) => item.costMinor)).toEqual([
      1_000, 260,
    ]);
    const short = shortagePlan(layers, 25 * UNIT);
    expect(short).toEqual({
      ok: false,
      code: INSUFFICIENT_STOCK,
      availableMicros: 20 * UNIT,
      requiredMicros: 25 * UNIT,
    });
  });

  it("shortage uses consume (seed 20261201): equal to calling consume directly", () => {
    const random = seededRandom(20261201);
    for (let round = 0; round < 200; round += 1) {
      const layers = layersOf(
        ...Array.from({ length: random(5) }, (_, index): [number, number, number] => [
          index + 1,
          random(20),
          random(100_000) - 1,
        ]),
      );
      const quantity = random(110) * (UNIT / 4);
      expect(shortagePlan(layers, quantity)).toEqual(consume(layers, quantity));
    }
  });

  it("surplus cost (INV-AC-33): manual first, else latest layer half-up, else missing", () => {
    const latest = (sequence: number, units: number, cost: number) => ({
      sequence,
      originalQuantityMicros: units * UNIT,
      originalCostMinor: cost,
    });
    expect(
      surplusCost({
        quantityMicros: 3 * UNIT,
        manualCostMinor: null,
        latestLayer: latest(2, 10, 1_300),
      }),
    ).toEqual({
      missing: false,
      costMinor: 390,
      source: "latestLayer",
      layerSequence: 2,
    });
    expect(
      surplusCost({ quantityMicros: UNIT, manualCostMinor: null, latestLayer: latest(5, 3, 100) }),
    ).toEqual({
      missing: false,
      costMinor: 33,
      source: "latestLayer",
      layerSequence: 5,
    });
    expect(
      surplusCost({ quantityMicros: UNIT, manualCostMinor: 0, latestLayer: latest(5, 3, 100) }),
    ).toEqual({
      missing: false,
      costMinor: 0,
      source: "manual",
    });
    expect(surplusCost({ quantityMicros: UNIT, manualCostMinor: null, latestLayer: null })).toEqual(
      { missing: true },
    );
    expect(
      ruleOf(() => surplusCost({ quantityMicros: 0, manualCostMinor: 1, latestLayer: null })),
    ).toBe("quantity");
    expect(
      ruleOf(() => surplusCost({ quantityMicros: UNIT, manualCostMinor: -1, latestLayer: null })),
    ).toBe("cost");
  });

  it("surplus cost past 2^53 is rejected with OVERFLOW instead of rounding silently", () => {
    const latestLayer = {
      sequence: 1,
      originalQuantityMicros: UNIT,
      originalCostMinor: Number.MAX_SAFE_INTEGER,
    };
    expect(() =>
      surplusCost({ quantityMicros: 3 * UNIT, manualCostMinor: null, latestLayer }),
    ).toThrow(expect.objectContaining({ code: "OVERFLOW" }));
    expect(surplusCost({ quantityMicros: UNIT, manualCostMinor: null, latestLayer })).toMatchObject(
      {
        costMinor: Number.MAX_SAFE_INTEGER,
      },
    );
  });

  it("state table (INV-AC-41): only the four D751 transitions are legal", () => {
    const legal: Record<string, CountState> = {
      "draft:submit": "submitted",
      "submitted:approve": "posted",
      "submitted:reject": "rejected",
      "posted:cancel": "cancelled",
    };
    const cases = COUNT_STATES.flatMap((state) =>
      COUNT_ACTIONS.map((action) => [state, action] as const),
    );
    expect(cases).toHaveLength(20);
    let invalidCount = 0;
    for (const [state, action] of cases) {
      const expected = legal[`${state}:${action}`] ?? { invalid: true, state, action };
      if (typeof expected !== "string") invalidCount += 1;
      expect(nextCountState(state, action), `${state} × ${action}`).toEqual(expected);
    }
    expect(invalidCount).toBe(16);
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
