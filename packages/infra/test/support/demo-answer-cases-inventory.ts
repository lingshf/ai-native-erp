import type { AiInterpretContext } from "@erp/core/application";
import { inventoryMovementKinds } from "@erp/core/application";
import { formatMinor } from "@erp/core/domain";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-15 (D995): the inventoryItem cases for the demo answer length guard (D990, D999) — the FA-2
// NOTEBOOK sample and the widest context the reader can build: all 12 kinds, 10 layers with more
// omitted, quantities and amounts at -Number.MAX_SAFE_INTEGER micros / minor units, and each kind's
// totals at -(2^63 − 1), the widest the scope does not refuse (INVENTORY_KIND_TOTAL_MAX).
const max = Number.MAX_SAFE_INTEGER;
const quantity = "-9007199254.740991";
const amount = formatMinor(-max, 2);
const kindQuantity = "-9223372036854.775807";
const kindValue = "-92233720368547758.07";
const base = { teaching: true, language: "zh", scope: "inventoryItem", method: "FIFO" } as const;

const fa2: AiInterpretContext = {
  ...base,
  currency: "CNY",
  asOf: null,
  balance: { quantity: "60", value: "600.00", averageCost: "10.00" },
  movementsByKind: [
    { kind: "receipt", count: 1, quantity: "200", value: "2000.00" },
    { kind: "issue", count: 1, quantity: "-150", value: "-1500.00" },
    { kind: "sales_return", count: 1, quantity: "10", value: "100.00" },
  ],
  movementCount: 3,
  layers: [
    {
      sequence: 1,
      receivedOn: "2026-01-05",
      originalQuantity: "200",
      originalCost: "2000.00",
      remainingQuantity: "50",
      remainingCost: "500.00",
    },
    {
      sequence: 3,
      receivedOn: "2026-01-15",
      originalQuantity: "10",
      originalCost: "100.00",
      remainingQuantity: "10",
      remainingCost: "100.00",
    },
  ],
  omittedLayers: 0,
  exhaustedLayers: 0,
  layersAreCurrent: true,
};

const widest: AiInterpretContext = {
  ...base,
  currency: "CNY",
  asOf: "2026-12-31",
  balance: { quantity, value: amount, averageCost: `-${"9".repeat(22)}.99` },
  movementsByKind: inventoryMovementKinds.map((kind) => ({
    kind,
    count: max,
    quantity: kindQuantity,
    value: kindValue,
  })),
  movementCount: max,
  layers: Array.from({ length: 10 }, (_layer, at) => ({
    sequence: max - at,
    receivedOn: "2026-12-31",
    originalQuantity: quantity,
    originalCost: amount,
    remainingQuantity: quantity,
    remainingCost: amount,
  })),
  omittedLayers: max,
  exhaustedLayers: max,
  layersAreCurrent: true,
};

const empty: AiInterpretContext = {
  ...base,
  currency: "CNY",
  asOf: "2026-01-01",
  balance: { quantity: "0", value: "0.00", averageCost: null },
  movementsByKind: [],
  movementCount: 0,
  layers: [],
  omittedLayers: 0,
  exhaustedLayers: 0,
  layersAreCurrent: true,
};

export const inventoryAnswerCases: readonly AnswerCase[] = [
  { name: "inventoryItem FA-2", context: fa2 },
  { name: "inventoryItem widest", context: widest },
  { name: "inventoryItem empty", context: empty },
];
