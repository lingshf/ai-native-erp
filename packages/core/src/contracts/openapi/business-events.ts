import { z } from "zod";
import {
  businessConfirmSchema,
  businessEventSchema,
  businessEventsPageSchema,
  businessListQuerySchema,
  businessMasterSaveSchema,
  businessMasterSchema,
  businessMastersPageSchema,
  businessPreviewRequestSchema,
  businessPreviewSchema,
  businessResultSchema,
  businessSelectionSchema,
  journalEnqueueSchema,
  openClearingPageSchema,
  openClearingQuerySchema,
  postingRuleSaveSchema,
  postingRuleSchema,
  postingRulesPageSchema,
  queueListQuerySchema,
  transferConfirmSchema,
  transferQueuePageSchema,
  transferQueueSchema,
  transferWithdrawSchema,
} from "../business-events.ts";

/** The module's private `id` (z.uuidv4()), reached through an exported schema. */
const id = transferQueueSchema.shape.id;
const components = {
  BusinessMaster: businessMasterSchema,
  BusinessMasterSave: businessMasterSaveSchema,
  PostingRule: postingRuleSchema,
  PostingRuleSave: postingRuleSaveSchema,
  BusinessMastersPage: businessMastersPageSchema,
  PostingRulesPage: postingRulesPageSchema,
  BusinessEvent: businessEventSchema,
  BusinessPreview: businessPreviewSchema,
  BusinessPreviewRequest: businessPreviewRequestSchema,
  BusinessConfirm: businessConfirmSchema,
  BusinessResult: businessResultSchema,
  BusinessEventsPage: businessEventsPageSchema,
  TransferQueuePage: transferQueuePageSchema,
  JournalEnqueue: journalEnqueueSchema,
  TransferConfirm: transferConfirmSchema,
  TransferWithdraw: transferWithdrawSchema,
  BusinessSelection: businessSelectionSchema,
  OpenClearingPage: openClearingPageSchema,
};
function endpoint(
  operationId: string,
  output: keyof typeof components,
  input?: keyof typeof components,
  query?: z.ZodType,
  withId = false,
) {
  const definition = query ? z.toJSONSchema(query) : undefined;
  return {
    operationId,
    parameters: [
      ...(withId ? [{ name: "id", in: "path", required: true, schema: z.toJSONSchema(id) }] : []),
      ...Object.entries(definition?.properties ?? {}).map(([name, schema]) => ({
        name,
        in: "query",
        required: definition?.required?.includes(name) ?? false,
        schema,
      })),
    ],
    ...(input
      ? {
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: `#/components/schemas/${input}` } } },
          },
        }
      : {}),
    responses: Object.fromEntries(
      [200, 400, 403, 404, 405, 409, 415, 500, 503].map((value) => [
        value,
        {
          description: value === 200 ? "Explicit scoped result." : "Explicit safe error.",
          content: {
            "application/json": {
              schema: { $ref: `#/components/schemas/${value === 200 ? output : "ErrorResponse"}` },
            },
          },
        },
      ]),
    ),
  };
}
export const businessEventsOpenApi = {
  schemas: Object.fromEntries(
    Object.entries(components).map(([name, schema]) => [name, z.toJSONSchema(schema)]),
  ),
  paths: {
    "/api/v1/services": {
      get: endpoint(
        "listBusinessServices",
        "BusinessMastersPage",
        undefined,
        businessListQuerySchema,
      ),
      post: endpoint("saveBusinessService", "BusinessMaster", "BusinessMasterSave"),
    },
    "/api/v1/parties": {
      get: endpoint(
        "listBusinessParties",
        "BusinessMastersPage",
        undefined,
        businessListQuerySchema,
      ),
      post: endpoint("saveBusinessParty", "BusinessMaster", "BusinessMasterSave"),
    },
    "/api/v1/posting-rules": {
      get: endpoint("listPostingRules", "PostingRulesPage", undefined, businessListQuerySchema),
      post: endpoint("savePostingRule", "PostingRule", "PostingRuleSave"),
    },
    "/api/v1/events": {
      get: endpoint("listBusinessEvents", "BusinessEventsPage", undefined, businessListQuerySchema),
    },
    "/api/v1/events/preview": {
      post: endpoint("previewBusinessEvent", "BusinessPreview", "BusinessPreviewRequest"),
    },
    "/api/v1/events/confirm": {
      post: endpoint("confirmBusinessEvent", "BusinessResult", "BusinessConfirm"),
    },
    "/api/v1/events/open-items": {
      get: endpoint(
        "listOpenClearingItems",
        "OpenClearingPage",
        undefined,
        openClearingQuerySchema,
      ),
    },
    "/api/v1/events/{id}": {
      get: endpoint("getBusinessEvent", "BusinessResult", undefined, businessSelectionSchema, true),
    },
    "/api/v1/transfer-queue": {
      get: endpoint("listTransferQueue", "TransferQueuePage", undefined, queueListQuerySchema),
      post: endpoint("enqueueJournal", "BusinessResult", "JournalEnqueue"),
    },
    "/api/v1/transfer-queue/{id}/preview": {
      post: endpoint(
        "previewQueueTransfer",
        "BusinessPreview",
        "BusinessSelection",
        undefined,
        true,
      ),
    },
    "/api/v1/transfer-queue/{id}/confirm": {
      post: endpoint("confirmQueueTransfer", "BusinessResult", "TransferConfirm", undefined, true),
    },
    "/api/v1/transfer-queue/{id}/withdraw": {
      post: endpoint(
        "withdrawQueueTransfer",
        "BusinessResult",
        "TransferWithdraw",
        undefined,
        true,
      ),
    },
  },
};
