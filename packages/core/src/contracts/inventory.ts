import { z } from "zod";
import { companyCodeSchema } from "./master-data.ts";
import { tradeContractParts, tradeOpenApiParts } from "./trade-documents.ts";

const { day, minor, limit } = tradeContractParts;
const { ref, errors, query, pathParam } = tradeOpenApiParts;

// INV-06: read-only inventory views. Quantities are integer micros (1 unit = 1,000,000).
const signed = z.number().int().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER);
const sequence = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
/** A movement-ledger cursor: the last row's accounting date and sequence, `YYYY-MM-DD.n`. */
const movementCursor = z.string().regex(/^\d{4}-\d{2}-\d{2}\.[1-9]\d{0,15}$/u);
const layerCursor = z.string().regex(/^[1-9]\d{0,15}$/u);
const page = <T extends z.ZodType>(item: T, cursor: z.ZodType<string>) =>
  z.strictObject({ items: z.array(item).max(500), nextCursor: cursor.nullable() });

export const inventoryMovementKindSchema = z.enum([
  "receipt",
  "issue",
  "receipt_reversal",
  "issue_reversal",
  "purchase_return",
  "sales_return",
  "purchase_return_reversal",
  "sales_return_reversal",
  "count_surplus",
  "count_shortage",
  "count_surplus_reversal",
  "count_shortage_reversal",
]);
export const inventoryBalanceQuerySchema = z.strictObject({
  company: companyCodeSchema,
  asOf: day.optional(),
});
export const inventoryListQuerySchema = inventoryBalanceQuerySchema.extend({
  prefix: companyCodeSchema.optional(),
  limit,
  cursor: companyCodeSchema.optional(),
});
export const inventoryMovementQuerySchema = inventoryBalanceQuerySchema.extend({
  limit,
  cursor: movementCursor.optional(),
});
export const inventoryLayerQuerySchema = z.strictObject({
  company: companyCodeSchema,
  limit,
  cursor: layerCursor.optional(),
});

/** On-hand stock of one product: open layers now, or signed movements up to `asOf`. */
export const inventoryBalanceSchema = z.strictObject({
  product: companyCodeSchema,
  name: z.string().min(1).max(160),
  quantityMicros: minor,
  valueMinor: minor,
});
/**
 * Signed quantity and cost (in positive, out negative) and the balance after the movement. An
 * invoice movement names its invoice, a count movement (INV-14, §16.7) its count; the other
 * source is null. The count keys may be absent, so pre-count invoice rows still parse.
 */
export const inventoryMovementLineSchema = z.strictObject({
  sequence,
  kind: inventoryMovementKindSchema,
  accountingDate: day,
  documentId: z.string().length(36).nullable(),
  side: z.enum(["AP", "AR"]).nullable(),
  externalNo: z.string().min(1).max(100).nullable(),
  countId: z.string().min(1).max(64).nullish(),
  countNumber: z.string().length(9).nullish(),
  quantityMicros: signed,
  costMinor: signed,
  balanceQuantityMicros: minor,
  balanceValueMinor: minor,
});
/** A cost layer with quantity left, in FIFO order; layers are always the current state. */
export const inventoryLayerLineSchema = z.strictObject({
  sequence,
  receivedOn: day,
  inventoryAccount: z.string().regex(/^[1-9]\d{3}$/u),
  originalQuantityMicros: minor,
  originalCostMinor: minor,
  remainingQuantityMicros: minor,
  remainingCostMinor: minor,
});
export const inventoryPageSchema = page(inventoryBalanceSchema, companyCodeSchema);
export const inventoryMovementPageSchema = page(inventoryMovementLineSchema, movementCursor);
export const inventoryLayerPageSchema = page(inventoryLayerLineSchema, layerCursor);
export type InventoryBalanceDto = z.infer<typeof inventoryBalanceSchema>;
export type InventoryMovementLineDto = z.infer<typeof inventoryMovementLineSchema>;
export type InventoryLayerLineDto = z.infer<typeof inventoryLayerLineSchema>;

const productParameter = [pathParam("product", companyCodeSchema)];
const readErrors = errors([400, 403, 404, 405, 500, 503]);
export const inventoryOpenApi = {
  paths: {
    "/api/v1/trade/inventory": {
      get: {
        operationId: "listInventory",
        parameters: query(inventoryListQuerySchema),
        responses: {
          200: {
            description:
              "Stock products by code with on-hand quantity and value: open layers, or signed movements up to asOf.",
            ...ref("InventoryPage"),
          },
          ...readErrors,
        },
      },
    },
    "/api/v1/trade/inventory/{product}": {
      get: {
        operationId: "getInventoryBalance",
        parameters: [...productParameter, ...query(inventoryBalanceQuerySchema)],
        responses: {
          200: { description: "One stock product's on-hand.", ...ref("InventoryBalance") },
          ...readErrors,
        },
      },
    },
    "/api/v1/trade/inventory/{product}/movements": {
      get: {
        operationId: "listInventoryMovements",
        parameters: [...productParameter, ...query(inventoryMovementQuerySchema)],
        responses: {
          200: {
            description: "Movement ledger by date and sequence with running balance, up to asOf.",
            ...ref("InventoryMovementPage"),
          },
          ...readErrors,
        },
      },
    },
    "/api/v1/trade/inventory/{product}/layers": {
      get: {
        operationId: "listInventoryLayers",
        parameters: [...productParameter, ...query(inventoryLayerQuerySchema)],
        responses: {
          200: {
            description: "Current cost layers with quantity left, oldest first (FIFO).",
            ...ref("InventoryLayerPage"),
          },
          ...readErrors,
        },
      },
    },
  },
  schemas: {
    InventoryBalance: z.toJSONSchema(inventoryBalanceSchema),
    InventoryPage: z.toJSONSchema(inventoryPageSchema),
    InventoryMovementPage: z.toJSONSchema(inventoryMovementPageSchema),
    InventoryLayerPage: z.toJSONSchema(inventoryLayerPageSchema),
  },
};
