import { z } from "zod";
import {
  inventoryBalanceQuerySchema,
  inventoryBalanceSchema,
  inventoryLayerPageSchema,
  inventoryLayerQuerySchema,
  inventoryListQuerySchema,
  inventoryMovementPageSchema,
  inventoryMovementQuerySchema,
  inventoryPageSchema,
} from "../inventory.ts";
import { companyCodeSchema } from "../master-data.ts";
import { tradeOpenApiParts } from "./trade-parts.ts";

const { ref, errors, query, pathParam } = tradeOpenApiParts;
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
