import { describe, expect, it } from "vitest";
import {
  consume,
  consumeLines,
  type FifoConsumption,
  type FifoInvalidRule,
  type FifoLayer,
  INSUFFICIENT_STOCK,
  receive,
  restore,
  reverseReceipt,
} from "../../src/domain/inventory-fifo.ts";
import { DomainError } from "../../src/domain/index.ts";

const UNIT = 1_000_000;
const STOCK = "1300";
const STOCK_RELINKED = "1310";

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

function remaining(layers: readonly FifoLayer[]) {
  return layers.map((layer) => [
    layer.sequence,
    layer.remainingQuantityMicros / UNIT,
    layer.remainingCostMinor,
  ]);
}

function consumed(result: ReturnType<typeof consume>) {
  if (!result.ok) throw new Error(`unexpected ${result.code}`);
  return result;
}

function expectInvalid(action: () => unknown, rule: FifoInvalidRule) {
  let thrown: unknown;
  try {
    action();
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(DomainError);
  expect(thrown).toMatchObject({ code: "INVALID_INPUT", rule });
}

describe("receive", () => {
  it("appends a layer whose remaining equals its original, zero cost included", () => {
    const layers = layersOf([1, 10, 1000], [2, 5, 0]);
    expect(layers[1]).toEqual({
      sequence: 2,
      inventoryAccount: STOCK,
      originalQuantityMicros: 5 * UNIT,
      originalCostMinor: 0,
      remainingQuantityMicros: 5 * UNIT,
      remainingCostMinor: 0,
    });
  });

  it("rejects a non-positive quantity, a negative cost and a sequence that does not advance", () => {
    const layers = layersOf([5, 1, 10]);
    const receipt = { sequence: 6, inventoryAccount: STOCK, quantityMicros: UNIT, costMinor: 1 };
    expectInvalid(() => receive(layers, { ...receipt, quantityMicros: 0 }), "quantity");
    expectInvalid(() => receive(layers, { ...receipt, quantityMicros: 0.5 }), "quantity");
    expectInvalid(() => receive(layers, { ...receipt, costMinor: -1 }), "cost");
    expectInvalid(() => receive(layers, { ...receipt, sequence: 5 }), "sequence-order");
  });
});

describe("consume", () => {
  it("takes from the earliest layer first and crosses into the next", () => {
    const layers = layersOf([1, 10, 1000], [2, 5, 600]);
    const result = consumed(consume(layers, 12 * UNIT));
    expect(result.issue).toEqual({
      consumptions: [
        { layerSequence: 1, inventoryAccount: STOCK, quantityMicros: 10 * UNIT, costMinor: 1000 },
        { layerSequence: 2, inventoryAccount: STOCK, quantityMicros: 2 * UNIT, costMinor: 240 },
      ],
      costMinor: 1240,
    });
    expect(remaining(result.layers)).toEqual([
      [1, 0, 0],
      [2, 3, 360],
    ]);
    expect(remaining(layers)).toEqual([
      [1, 10, 1000],
      [2, 5, 600],
    ]);
  });

  it("rounds partial takes half-up and lets the last take absorb the remainder", () => {
    let layers = layersOf([1, 3, 100]);
    const costs: number[] = [];
    for (let take = 0; take < 3; take++) {
      const result = consumed(consume(layers, UNIT));
      costs.push(result.issue.costMinor);
      layers = result.layers;
    }
    // 100/3 = 33.33 → 33; 67/2 = 33.5 → 34 (half-up); the emptying take gets the last 33.
    expect(costs).toEqual([33, 34, 33]);
    expect(remaining(layers)).toEqual([[1, 0, 0]]);
  });

  it("keeps exact rational precision when cost × quantity exceeds the safe integer range", () => {
    const layers = layersOf([1, 9_000_000, 9_007_199_254]);
    const result = consumed(consume(layers, 3_000_000 * UNIT + 1));
    expect(result.issue.costMinor).toBe(3_002_399_751);
  });

  it("records a consumption with zero cost when it takes from a zero-cost layer", () => {
    const result = consumed(consume(layersOf([1, 2, 0], [2, 2, 50]), 3 * UNIT));
    expect(result.issue.consumptions.map((item) => item.costMinor)).toEqual([0, 25]);
    expect(result.issue.costMinor).toBe(25);
  });

  it("orders by sequence and skips emptied layers regardless of input order", () => {
    const [first, second, third] = layersOf([1, 1, 10], [2, 2, 20], [3, 3, 30]);
    const emptied = consumed(consume([first], UNIT)).layers;
    const result = consumed(consume([third, second, ...emptied], 3 * UNIT));
    expect(result.issue.consumptions.map((item) => item.layerSequence)).toEqual([2, 3]);
  });

  it("rejects short stock without taking anything and reports available and required", () => {
    const layers = layersOf([1, 2, 20], [2, 1, 10]);
    expect(consume(layers, 3 * UNIT + 1)).toEqual({
      ok: false,
      code: INSUFFICIENT_STOCK,
      availableMicros: 3 * UNIT,
      requiredMicros: 3 * UNIT + 1,
    });
    expect(consume([], UNIT)).toMatchObject({ ok: false, availableMicros: 0 });
    expect(remaining(layers)).toEqual([
      [1, 2, 20],
      [2, 1, 10],
    ]);
    expectInvalid(() => consume(layers, 0), "quantity");
  });
});

describe("consumeLines", () => {
  it("consumes lines of one invoice in line-number order", () => {
    const layers = layersOf([1, 10, 100], [2, 5, 100]);
    const result = consumeLines(layers, [
      { lineNumber: 2, quantityMicros: 4 * UNIT },
      { lineNumber: 1, quantityMicros: 7 * UNIT },
    ]);
    if (!result.ok) throw new Error(result.code);
    expect(result.issues.get(1)?.consumptions.map((item) => item.layerSequence)).toEqual([1]);
    expect(
      result.issues.get(2)?.consumptions.map((item) => [item.layerSequence, item.costMinor]),
    ).toEqual([
      [1, 30],
      [2, 20],
    ]);
    expect(remaining(result.layers)).toEqual([
      [1, 0, 0],
      [2, 4, 80],
    ]);
  });

  it("rejects the whole group when the lines together exceed stock", () => {
    const layers = layersOf([1, 5, 50]);
    const lines = [
      { lineNumber: 1, quantityMicros: 3 * UNIT },
      { lineNumber: 2, quantityMicros: 3 * UNIT },
    ];
    expect(consumeLines(layers, lines)).toEqual({
      ok: false,
      code: INSUFFICIENT_STOCK,
      availableMicros: 5 * UNIT,
      requiredMicros: 6 * UNIT,
    });
    expectInvalid(() => consumeLines(layers, [lines[0], lines[0]]), "line-number");
  });
});

describe("restore", () => {
  it("returns consumptions to their layers exactly", () => {
    const layers = layersOf([1, 3, 100], [2, 3, 100]);
    const first = consumed(consume(layers, UNIT));
    const second = consumed(consume(first.layers, 4 * UNIT));
    expect(restore(second.layers, second.issue.consumptions)).toEqual(first.layers);
    expect(restore(first.layers, first.issue.consumptions)).toEqual(layers);
  });

  it("rejects an unknown layer, a different account and a restore above the original", () => {
    const layers = layersOf([1, 3, 100]);
    const taken = consumed(consume(layers, UNIT)).issue.consumptions[0];
    expectInvalid(() => restore(layers, [{ ...taken, layerSequence: 9 }]), "layer");
    expectInvalid(
      () => restore(layers, [{ ...taken, inventoryAccount: STOCK_RELINKED }]),
      "layer-account",
    );
    expectInvalid(() => restore(layers, [taken]), "restore-exceeds-original");
  });
});

describe("reverseReceipt", () => {
  it("empties an untouched layer and returns its original quantity and cost", () => {
    const layers = layersOf([1, 3, 100], [2, 2, 40]);
    const reversal = reverseReceipt(layers, 2);
    expect(reversal).toMatchObject({ quantityMicros: 2 * UNIT, costMinor: 40 });
    expect(reversal.layers[1]).toMatchObject({
      originalQuantityMicros: 2 * UNIT,
      remainingQuantityMicros: 0,
      remainingCostMinor: 0,
    });
  });

  it("rejects an unknown or consumed layer", () => {
    const layers = layersOf([1, 3, 100]);
    expectInvalid(() => reverseReceipt(layers, 2), "layer");
    const after = consumed(consume(layers, UNIT)).layers;
    expectInvalid(() => reverseReceipt(after, 1), "layer-consumed");
  });
});

describe("safe integer totals", () => {
  const MAX = Number.MAX_SAFE_INTEGER;
  const overflow = { code: "OVERFLOW" };
  const twoLayers = (quantities: [number, number], costs: [number, number]) =>
    [1, 2].reduce<FifoLayer[]>(
      (layers, sequence, index) =>
        receive(layers, {
          sequence,
          inventoryAccount: STOCK,
          quantityMicros: quantities[index],
          costMinor: costs[index],
        }),
      [],
    );

  it("rejects available stock whose total passes the safe range instead of rounding", () => {
    const layers = twoLayers([MAX, 2], [0, 0]);
    expect(() => consume(layers, 1)).toThrowError(expect.objectContaining(overflow));
  });

  it("rejects an issue cost across layers that passes the safe range", () => {
    const layers = twoLayers([1, 1], [MAX, 2]);
    expect(() => consume(layers, 2)).toThrowError(expect.objectContaining(overflow));
  });

  it("rejects a line group whose required total passes the safe range", () => {
    const lines = [
      { lineNumber: 1, quantityMicros: MAX },
      { lineNumber: 2, quantityMicros: 2 },
    ];
    expect(() => consumeLines(layersOf([1, 1, 0]), lines)).toThrowError(
      expect.objectContaining(overflow),
    );
  });

  it("keeps totals exact up to the safe limit", () => {
    const result = consumed(consume(twoLayers([MAX - 1, 1], [MAX - 1, 1]), MAX));
    expect(result.issue.costMinor).toBe(MAX);
  });
});

type MovementKind = "receipt" | "receipt_reversal" | "issue" | "issue_reversal";
type Group =
  | { kind: "receipt"; layerSequence: number }
  | { kind: "issue"; consumptions: FifoConsumption[]; before: FifoLayer[] };
interface Totals {
  quantityMicros: number;
  costMinor: number;
}

const SEEDS = [1, 7, 42, 20261128];
const STEPS = 400;
const ACCOUNTS = [STOCK, STOCK_RELINKED];

/** mulberry32: a fixed-seed generator so every run replays the same sequence (R4). */
function generator(seed: number) {
  let state = seed;
  return (limit: number) => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return (((mixed ^ (mixed >>> 14)) >>> 0) % limit) as number;
  };
}

class Replay {
  layers: FifoLayer[] = [];
  readonly groups: Group[] = [];
  readonly kinds = new Set<MovementKind>();
  readonly ledger = new Map(
    ACCOUNTS.map((account) => [account, { quantityMicros: 0, costMinor: 0 }]),
  );
  private sequence = 0;

  constructor(private readonly next: (limit: number) => number) {}

  step() {
    const roll = this.next(10);
    if (roll < 4) this.receive();
    else if (roll < 8) this.issue();
    else this.cancelLast();
  }

  private book(kind: MovementKind, account: string, sign: 1 | -1, amounts: Totals) {
    const totals = this.ledger.get(account) as Totals;
    totals.quantityMicros += sign * amounts.quantityMicros;
    totals.costMinor += sign * amounts.costMinor;
    this.kinds.add(kind);
  }

  private receive() {
    const receipt = {
      sequence: ++this.sequence,
      inventoryAccount: ACCOUNTS[this.next(ACCOUNTS.length)],
      quantityMicros: 1 + this.next(20 * UNIT),
      costMinor: this.next(5) === 0 ? 0 : this.next(100_000),
    };
    this.layers = receive(this.layers, receipt);
    this.groups.push({ kind: "receipt", layerSequence: receipt.sequence });
    this.book("receipt", receipt.inventoryAccount, 1, receipt);
  }

  private issue() {
    const lines = Array.from({ length: 1 + this.next(3) }, (_, index) => ({
      lineNumber: index + 1,
      quantityMicros: 1 + this.next(8 * UNIT),
    }));
    const before = this.layers;
    const result = consumeLines(before, lines);
    if (!result.ok) return expect(this.layers).toBe(before);
    this.sequence++;
    const consumptions = [...result.issues.values()].flatMap((issue) => issue.consumptions);
    this.layers = result.layers;
    this.groups.push({ kind: "issue", consumptions, before });
    for (const item of consumptions) this.book("issue", item.inventoryAccount, -1, item);
  }

  private cancelLast() {
    const group = this.groups.pop();
    if (!group) return;
    this.sequence++;
    if (group.kind === "issue") {
      this.layers = restore(this.layers, group.consumptions);
      const known = new Set(group.before.map((layer) => layer.sequence));
      expect(this.layers.filter((layer) => known.has(layer.sequence))).toEqual(group.before);
      // Receipts taken after the snapshot were already reversed; R8 keeps their emptied layers.
      for (const layer of this.layers.filter((item) => !known.has(item.sequence)))
        expect(layer.remainingQuantityMicros).toBe(0);
      for (const item of group.consumptions)
        this.book("issue_reversal", item.inventoryAccount, 1, item);
      return;
    }
    const account = this.layers.find((layer) => layer.sequence === group.layerSequence)
      ?.inventoryAccount as string;
    const reversal = reverseReceipt(this.layers, group.layerSequence);
    this.layers = reversal.layers;
    this.book("receipt_reversal", account, -1, reversal);
  }

  remainingByAccount(account: string): Totals {
    const own = this.layers.filter((layer) => layer.inventoryAccount === account);
    return {
      quantityMicros: own.reduce((total, layer) => total + layer.remainingQuantityMicros, 0),
      costMinor: own.reduce((total, layer) => total + layer.remainingCostMinor, 0),
    };
  }
}

describe("conservation over deterministic sequences", () => {
  it.each(SEEDS)(
    "seed %i: Σreceipt − Σreceipt_reversal − Σissue + Σissue_reversal = Σremaining per account",
    (seed) => {
      const replay = new Replay(generator(seed));
      for (let step = 0; step < STEPS; step++) {
        replay.step();
        for (const account of ACCOUNTS)
          expect(replay.remainingByAccount(account)).toEqual(replay.ledger.get(account));
      }
      expect([...replay.kinds].sort()).toEqual([
        "issue",
        "issue_reversal",
        "receipt",
        "receipt_reversal",
      ]);
      for (const layer of replay.layers) {
        expect(layer.remainingQuantityMicros).toBeGreaterThanOrEqual(0);
        expect(layer.remainingCostMinor).toBeGreaterThanOrEqual(0);
      }
    },
  );
});
