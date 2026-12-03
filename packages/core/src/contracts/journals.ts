import { z } from "zod";
import { companyCodeSchema, revisionSchema } from "./master-data.ts";
import { dimensionMapSchema, dimensionCodeSchema, dimensionValueCodeSchema } from "./dimensions.ts";
const id = z.uuidv4();
const fingerprint = z.string().regex(/^[0-9a-f]{64}$/u);
const operation = z.enum(["journal", "reverse", "replace", "reclassify"]);
const kind = z.enum(["normal", "adjusting"]);
const sourceRef = z.string().regex(/^[ -~]{0,100}$/u);
const suspense = z
  .strictObject({
    owner: z.string().max(80),
    reason: z.string().max(200),
    reviewDate: z.string().max(10),
  })
  .nullable();
export const journalInputLineSchema = z.strictObject({
  account: z.string().regex(/^(?:[1-9]\d{3})?$/u),
  debit: z.string().max(40),
  credit: z.string().max(40),
  dimensions: dimensionMapSchema,
  suspense,
});
export const journalDraftSchema = z.strictObject({
  id,
  revision: revisionSchema,
  sourceRef,
  date: z.string().max(10),
  documentDate: z.string().max(10).optional(),
  taxDate: z.string().max(10).optional(),
  memo: z.string().max(200),
  kind,
  operation,
  originalId: id.nullable(),
  headerDimensions: dimensionMapSchema,
  lines: z.array(journalInputLineSchema).max(500),
});
/** AI-10 (D870): `aiFilled` is the user-reported "AI drafted" label, outside the draft and its fingerprint. */
export const journalSaveSchema = z.strictObject({
  company: companyCodeSchema,
  draft: journalDraftSchema,
  aiFilled: z.boolean().optional(),
});
/** A saved draft as read back: the draft plus its label. */
export const journalSavedDraftSchema = z.strictObject({
  ...journalDraftSchema.shape,
  aiFilled: z.boolean(),
});
const selection = { company: companyCodeSchema, draftId: id, revision: revisionSchema };
export const journalPreviewRequestSchema = z.strictObject({
  company: companyCodeSchema,
  draft: journalDraftSchema,
});
export const journalConfirmSchema = z.strictObject({
  ...selection,
  fingerprint,
  idempotencyKey: id,
  confirmation: z.literal("POST"),
});
export const journalDeleteSchema = z.strictObject({
  company: companyCodeSchema,
  revision: revisionSchema,
});
export const journalDeletedSchema = z.strictObject({ deleted: id });
export const journalDetailQuerySchema = z.strictObject({ company: companyCodeSchema });
export const journalListQuerySchema = z.strictObject({
  company: companyCodeSchema,
  status: z.enum(["draft", "posted"]).default("posted"),
  limit: z
    .string()
    .regex(/^(?:[1-9]\d?|[1-4]\d{2}|500)$/u)
    .default("100"),
  cursor: id.optional(),
});
const minor = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const origins = z.record(
  dimensionCodeSchema,
  z.array(
    z.strictObject({
      source: z.string().max(200),
      previous: dimensionValueCodeSchema.nullable().optional(),
      value: dimensionValueCodeSchema.nullable(),
    }),
  ),
);
export const journalLineSchema = z.strictObject({
  account: z.string().regex(/^[1-9]\d{3}$/u),
  debit: minor,
  credit: minor,
  dimensions: dimensionMapSchema,
  dimensionOrigins: origins,
  role: z.enum(["business", "balance", "historical"]),
  suspense,
  balancing: z
    .strictObject({
      dimension: dimensionCodeSchema,
      value: dimensionValueCodeSchema,
      businessNet: z.number().int().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER),
      configurationRevision: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
    })
    .nullable(),
  historical: z.strictObject({ entryId: id, lineNo: z.number().int().min(1).max(2000) }).nullable(),
  group: z.enum(["originalReverse", "newAllocation"]).nullable(),
  /** FX-05: only on a trade preview's transaction lines of a foreign-currency document. */
  fx: z
    .strictObject({
      currency: z.string().regex(/^[A-Z]{3}$/u),
      debitTxnMinor: minor,
      creditTxnMinor: minor,
    })
    .optional(),
});
const planned = {
  kind: z.enum(["normal", "adjusting", "closing"]),
  role: z.enum(["normal", "reversal", "reclassification"]),
  lines: z.array(journalLineSchema).min(2).max(2000),
  debit: minor,
  credit: minor,
};
/** A posted journal as stored; reads add the AI-10 label (`journalEntrySchema`). */
export const journalStoredEntrySchema = z.strictObject({
  ...planned,
  id,
  sourceRef,
  date: z.iso.date(),
  documentDate: z.iso.date(),
  taxDate: z.iso.date(),
  module: companyCodeSchema.nullable().default(null),
  memo: z.string().max(200),
  operation,
  postedAt: z.iso.datetime(),
  fingerprint,
});
export const journalEntrySchema = z.strictObject({
  ...journalStoredEntrySchema.shape,
  aiFilled: z.boolean(),
});
const correction = z.strictObject({
  originalId: id,
  outputId: id,
  operation: z.enum(["reverse", "replace", "reclassify"]),
  date: z.iso.date(),
  sequence: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
});
export const journalDetailSchema = z.strictObject({
  entry: journalEntrySchema,
  chain: z.array(correction),
  businessEventId: id.nullable(),
});
export const journalPlanSchema = z.strictObject({
  version: z.literal(1),
  company: companyCodeSchema,
  currency: z.string().regex(/^[A-Z]{3}$/u),
  scale: z.number().int().min(0).max(4),
  draftId: id,
  draftRevision: revisionSchema,
  sourceRef,
  date: z.iso.date(),
  documentDate: z.iso.date(),
  taxDate: z.iso.date(),
  module: companyCodeSchema.nullable().default(null),
  memo: z.string().max(200),
  operation,
  originalId: id.nullable(),
  journals: z.array(z.strictObject(planned)).min(1).max(2),
});
export const journalPreviewSchema = z.strictObject({ fingerprint, plan: journalPlanSchema });
export const journalReceiptSchema = z.strictObject({
  company: companyCodeSchema,
  sourceRef,
  idempotencyKey: id,
  draftId: id,
  draftRevision: revisionSchema,
  fingerprint,
  operation: z.enum([
    "journal",
    "reverse",
    "replace",
    "reclassify",
    "cash_service",
    "cash_service.cancel",
    "statistics",
    "clearing.match",
    "period.close",
  ]),
  module: companyCodeSchema.nullable().default(null),
  journalIds: z.array(id).max(10),
  postedAt: z.iso.datetime(),
});
export const journalPageSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        id,
        date: z.string().max(10),
        sourceRef,
        memo: z.string().max(200),
        operation,
        revision: revisionSchema.nullable(),
        aiFilled: z.boolean(),
      }),
    )
    .max(500),
  nextCursor: id.nullable(),
});
export type JournalDraftDto = z.infer<typeof journalDraftSchema>;
export type JournalSavedDraftDto = z.infer<typeof journalSavedDraftSchema>;
export type JournalPreviewDto = z.infer<typeof journalPreviewSchema>;
export type JournalEntryDto = z.infer<typeof journalEntrySchema>;
export type JournalPageDto = z.infer<typeof journalPageSchema>;
export type JournalReceiptDto = z.infer<typeof journalReceiptSchema>;
export type JournalDetailDto = z.infer<typeof journalDetailSchema>;
