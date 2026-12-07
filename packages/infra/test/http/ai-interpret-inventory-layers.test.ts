import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  FA2,
  inventoryBody,
  inventoryInterpretHarness,
  NOTEBOOK,
  sentContext,
} from "../support/ai-interpret-inventory-http.ts";
import { seedLayeredProduct } from "../support/ai-interpret-inventory-layers.ts";

// AI-15 (D995) AC 3: a product with 12 open layers after 2 used-up ones lists the first 10 open
// layers and counts the rest; one whose only layer is used up has no average cost. Layer `at` holds
// 1 unit at (at + 1) × 1.00 (ai-interpret-inventory-layers.ts), so the hand totals are:
// 14 receipts 1.00 + … + 14.00 = 105.00, 2 issues 1.00 + 2.00 = 3.00, and the balance
// 12 units for 102.00, an average of 8.50.
const start = inventoryInterpretHarness();

const layer = (at: number, sequence: number) => ({
  sequence,
  receivedOn: `2026-01-${String(at + 1).padStart(2, "0")}`,
  originalQuantity: "1",
  originalCost: `${at + 1}.00`,
  remainingQuantity: "1",
  remainingCost: `${at + 1}.00`,
});

it("lists 10 of 12 open layers by sequence and counts used-up layers apart (AC3)", async () => {
  const { target, adapter } = await start();
  seedLayeredProduct(target.filename, {
    company: FA2,
    from: NOTEBOOK,
    code: "PEN",
    open: 12,
    exhausted: 2,
  });
  await askInterpret(target, inventoryBody("PEN"));
  const context = sentContext(adapter);
  expect(context).toMatchObject({
    balance: { quantity: "12", value: "102.00", averageCost: "8.50" },
    movementsByKind: [
      { kind: "receipt", count: 14, quantity: "14", value: "105.00" },
      { kind: "issue", count: 2, quantity: "-2", value: "-3.00" },
    ],
    movementCount: 16,
    omittedLayers: 2,
    exhaustedLayers: 2,
    layersAreCurrent: true,
  });
  const sequences = context.layers.map((listed) => listed.sequence);
  expect(sequences).toEqual([...sequences].sort((a, b) => a - b));
  expect(context.layers).toEqual(sequences.map((sequence, at) => layer(at + 2, sequence)));

  await askInterpret(target, inventoryBody("PEN", { asOf: "2026-01-05" }));
  expect(sentContext(adapter)).toMatchObject({
    balance: { quantity: "3", value: "12.00", averageCost: "4.00" },
    movementCount: 7,
    layers: context.layers,
    omittedLayers: 2,
    exhaustedLayers: 2,
  });
}, 60_000);

it("sends a null average cost and no layers when the stock is used up (AC3)", async () => {
  const { target, adapter } = await start();
  seedLayeredProduct(target.filename, {
    company: FA2,
    from: NOTEBOOK,
    code: "GONE",
    open: 0,
    exhausted: 1,
  });
  await askInterpret(target, inventoryBody("GONE", {}, { language: "en", teaching: true }));
  expect(sentContext(adapter)).toMatchObject({
    balance: { quantity: "0", value: "0.00", averageCost: null },
    movementsByKind: [
      { kind: "receipt", count: 1, quantity: "1", value: "1.00" },
      { kind: "issue", count: 1, quantity: "-1", value: "-1.00" },
    ],
    movementCount: 2,
    layers: [],
    omittedLayers: 0,
    exhaustedLayers: 1,
  });
}, 60_000);

it("keeps per-kind totals past 2^53 micros exact with no stock left (AC3)", async () => {
  const { target, adapter } = await start();
  seedLayeredProduct(target.filename, {
    company: FA2,
    from: NOTEBOOK,
    code: "HUGE",
    open: 0,
    exhausted: 2,
    micros: [4_503_599_627_370_497n, 4_503_599_627_370_496n],
  });
  await askInterpret(target, inventoryBody("HUGE"));
  expect(sentContext(adapter)).toMatchObject({
    balance: { quantity: "0", value: "0.00", averageCost: null },
    movementsByKind: [
      { kind: "receipt", count: 2, quantity: "9007199254.740993", value: "3.00" },
      { kind: "issue", count: 2, quantity: "-9007199254.740993", value: "-3.00" },
    ],
    movementCount: 4,
    layers: [],
    exhaustedLayers: 2,
  });
}, 60_000);

// Review 6228405787: 1,024 used-up layers of 2^53 − 1 micros and one of `last` total
// 2^63 − 1,024 + `last` per kind. With 1,023 that is 2^63 − 1, the widest sum one stored integer
// holds (INVENTORY_KIND_TOTAL_MAX); with 1,024 it is 2^63, which SQLite's sum() cannot add. Costs
// are (at + 1) × 1.00, so 1,025 layers total 1,025 × 1,026 ÷ 2 = 525,825.00.
it("reads per-kind totals up to 2^63 − 1 exactly and refuses wider ones as scope_too_large (AC3)", async () => {
  const { target, adapter } = await start();
  const seed = (code: string, last: bigint) =>
    seedLayeredProduct(target.filename, {
      company: FA2,
      from: NOTEBOOK,
      code,
      open: 0,
      exhausted: 1025,
      micros: [...Array.from({ length: 1024 }, () => BigInt(Number.MAX_SAFE_INTEGER)), last],
    });
  seed("EDGE", 1023n);
  seed("PAST", 1024n);
  await askInterpret(target, inventoryBody("EDGE"));
  expect(sentContext(adapter)).toMatchObject({
    balance: { quantity: "0", value: "0.00", averageCost: null },
    movementsByKind: [
      { kind: "receipt", count: 1025, quantity: "9223372036854.775807", value: "525825.00" },
      { kind: "issue", count: 1025, quantity: "-9223372036854.775807", value: "-525825.00" },
    ],
    movementCount: 2050,
  });
  const past = await target.send("interpret", inventoryBody("PAST"));
  expect(past.status).toBe(200);
  expect(await past.json()).toEqual({
    status: "invalid",
    issues: [{ path: ["movementsByKind"], code: "scope_too_large" }],
  });
  expect(adapter.calls).toHaveLength(1);
}, 60_000);
