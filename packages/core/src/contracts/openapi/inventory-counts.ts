import { z } from "zod";
import {
  inventoryCountApproveSchema,
  inventoryCountCancelSchema,
  inventoryCountCompanyQuerySchema,
  inventoryCountIdSchema,
  inventoryCountLinePageSchema,
  inventoryCountLinesQuerySchema,
  inventoryCountListQuerySchema,
  inventoryCountPageSchema,
  inventoryCountPreviewSchema,
  inventoryCountRejectSchema,
  inventoryCountSchema,
  inventoryCountSubmitSchema,
} from "../inventory-counts.ts";
import { tradeOpenApiParts } from "./trade-parts.ts";

const { ref, errors, query, pathParam } = tradeOpenApiParts;
const base = "/api/v1/trade/inventory-counts";
const count = [pathParam("count", inventoryCountIdSchema)];
const ok = (description: string, schema: string) => ({ description, ...ref(schema) });
const read = (operationId: string, parameters: unknown[], response: ReturnType<typeof ok>) => ({
  get: {
    operationId,
    parameters,
    responses: { 200: response, ...errors([400, 403, 404, 405, 500, 503]) },
  },
});
const write = (
  operationId: string,
  parameters: unknown[],
  input: string,
  responses: Record<number, ReturnType<typeof ok>>,
) => ({
  post: {
    operationId,
    parameters,
    requestBody: { required: true, ...ref(input) },
    responses: { ...responses, ...errors([400, 403, 404, 405, 409, 415, 500, 503]) },
  },
});
const previewed = "The journal the action would post (null when none) and its fingerprint.";
const zeroJournalCaveat =
  "D809: when every count movement cost 0 the approval posted no journal, so the cancellation posts no reversal journal either (`journal` is null), yet still reverses the movements, cost layers and consumption; a count with no differences has neither journal nor movements.";
const preview = (operationId: string, input: string, description = previewed) =>
  write(operationId, count, input, { 200: ok(description, "InventoryCountPreview") });
const action = (operationId: string, input: string, description: string) =>
  write(operationId, count, input, { 200: ok(description, "InventoryCount") });

// INV-17b (INV-17 decision 1): there is no endpoint that posts a count without approval.
export const inventoryCountsOpenApi = {
  paths: {
    [base]: {
      ...read(
        "listInventoryCounts",
        query(inventoryCountListQuerySchema),
        ok("Counts by number, newest first; `status` filters by state.", "InventoryCountPage"),
      ),
      ...write("submitInventoryCount", [], "InventoryCountSubmit", {
        201: ok(
          "The submitted count; the same command again returns it unchanged.",
          "InventoryCount",
        ),
      }),
    },
    [`${base}/{count}`]: read(
      "getInventoryCount",
      [...count, ...query(inventoryCountCompanyQuerySchema)],
      ok("One count with its events.", "InventoryCount"),
    ),
    [`${base}/{count}/lines`]: read(
      "listInventoryCountLines",
      [...count, ...query(inventoryCountLinesQuerySchema)],
      ok(
        "Count lines by line number; `onlyDifferences` keeps differing lines.",
        "InventoryCountLinePage",
      ),
    ),
    [`${base}/{count}/approve/preview`]: preview(
      "previewInventoryCountApproval",
      "InventoryCountApprove",
    ),
    [`${base}/{count}/approve`]: action(
      "approveInventoryCount",
      "InventoryCountApprove",
      "The posted count; requires the preview's fingerprint and `acknowledgeSimulated`.",
    ),
    [`${base}/{count}/reject`]: action(
      "rejectInventoryCount",
      "InventoryCountReject",
      "The rejected count; nothing is posted.",
    ),
    [`${base}/{count}/cancel/preview`]: preview(
      "previewInventoryCountCancel",
      "InventoryCountCancel",
      `${previewed} ${zeroJournalCaveat}`,
    ),
    [`${base}/{count}/cancel`]: action(
      "cancelInventoryCount",
      "InventoryCountCancel",
      `The cancelled count with its reversal posted; requires the preview's fingerprint. ${zeroJournalCaveat}`,
    ),
  },
  schemas: {
    InventoryCountSubmit: z.toJSONSchema(inventoryCountSubmitSchema),
    InventoryCountApprove: z.toJSONSchema(inventoryCountApproveSchema),
    InventoryCountReject: z.toJSONSchema(inventoryCountRejectSchema),
    InventoryCountCancel: z.toJSONSchema(inventoryCountCancelSchema),
    InventoryCount: z.toJSONSchema(inventoryCountSchema),
    InventoryCountPage: z.toJSONSchema(inventoryCountPageSchema),
    InventoryCountLinePage: z.toJSONSchema(inventoryCountLinePageSchema),
    InventoryCountPreview: z.toJSONSchema(inventoryCountPreviewSchema),
  },
};
