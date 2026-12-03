import { z } from "zod";
import {
  journalConfirmSchema,
  journalDeleteSchema,
  journalDeletedSchema,
  journalDetailQuerySchema,
  journalDetailSchema,
  journalDraftSchema,
  journalEntrySchema,
  journalListQuerySchema,
  journalPageSchema,
  journalPreviewRequestSchema,
  journalPreviewSchema,
  journalReceiptSchema,
  journalSaveSchema,
  journalSavedDraftSchema,
} from "../journals.ts";

/** The module's private `id` (z.uuidv4()), reached through an exported schema. */
const id = journalEntrySchema.shape.id;
const components = {
  JournalDraft: journalDraftSchema,
  JournalSavedDraft: journalSavedDraftSchema,
  JournalSave: journalSaveSchema,
  JournalPreviewRequest: journalPreviewRequestSchema,
  JournalPreview: journalPreviewSchema,
  JournalConfirm: journalConfirmSchema,
  JournalReceipt: journalReceiptSchema,
  JournalDelete: journalDeleteSchema,
  JournalDeleted: journalDeletedSchema,
  JournalDetail: journalDetailSchema,
  JournalPage: journalPageSchema,
};
function httpOperation(
  operationId: string,
  output: keyof typeof components,
  input?: keyof typeof components,
  query?: z.ZodType,
  withId = false,
) {
  const querySchema = query ? z.toJSONSchema(query) : undefined;
  return {
    operationId,
    parameters: [
      ...(withId ? [{ name: "id", in: "path", required: true, schema: z.toJSONSchema(id) }] : []),
      ...Object.entries(querySchema?.properties ?? {}).map(([name, schema]) => ({
        name,
        in: "query",
        required: querySchema?.required?.includes(name) ?? false,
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
      [
        200,
        ...(operationId.startsWith("create") ? [201] : []),
        400,
        403,
        404,
        405,
        409,
        415,
        500,
        503,
      ].map((status) => [
        String(status),
        {
          description: status < 300 ? "Explicit local journal result." : "Redacted journal error.",
          content: {
            "application/json": {
              schema: { $ref: `#/components/schemas/${status < 300 ? output : "ErrorResponse"}` },
            },
          },
        },
      ]),
    ),
  };
}
export const journalsOpenApi = {
  paths: {
    "/api/v1/journals": {
      get: httpOperation("listJournals", "JournalPage", undefined, journalListQuerySchema),
    },
    "/api/v1/journals/drafts": {
      post: httpOperation("createJournalDraft", "JournalSavedDraft", "JournalSave"),
    },
    "/api/v1/journals/drafts/{id}": {
      get: httpOperation(
        "getJournalDraft",
        "JournalSavedDraft",
        undefined,
        journalDetailQuerySchema,
        true,
      ),
      put: httpOperation("saveJournalDraft", "JournalSavedDraft", "JournalSave", undefined, true),
      delete: httpOperation(
        "deleteJournalDraft",
        "JournalDeleted",
        "JournalDelete",
        undefined,
        true,
      ),
    },
    "/api/v1/journals/{id}": {
      get: httpOperation("getJournal", "JournalDetail", undefined, journalDetailQuerySchema, true),
    },
    "/api/v1/journals/preview": {
      post: httpOperation("previewJournal", "JournalPreview", "JournalPreviewRequest"),
    },
    "/api/v1/journals/confirm": {
      post: httpOperation("confirmJournal", "JournalReceipt", "JournalConfirm"),
    },
    ...Object.fromEntries(
      ["reverse", "replace", "reclassify"].map((action) => [
        `/api/v1/journals/${action}`,
        { post: httpOperation(`createJournal${action}`, "JournalSavedDraft", "JournalSave") },
      ]),
    ),
  },
  schemas: Object.fromEntries(
    Object.entries(components).map(([name, schema]) => [name, z.toJSONSchema(schema)]),
  ),
};
