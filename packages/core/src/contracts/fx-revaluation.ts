import { z } from "zod";
import { tradeContractParts } from "./trade-documents.ts";

const { day, minor, fingerprint } = tradeContractParts;

// FX-07 (fx design §7; D793, D796): revaluation preview, confirm, history, lines and cancel.
const scope = z.enum(["items", "cash", "gl"]);
const signed = z.number().int().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER);
const count = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const runId = z.string().regex(/^[0-9A-Za-z_-]{1,64}$/u);
const objectId = z.string().regex(/^[!-~]{1,100}$/u);
const runsLimit = z.string().regex(/^(?:[1-9]\d?|100)$/u);
const linesLimit = z.string().regex(/^(?:[1-9]\d?|[1-4]\d{2}|500)$/u);

export const fxRevaluationRunIdSchema = runId;
export const fxRevaluationInputSchema = z.strictObject({ scope, revaluationDate: day });
export const fxRevaluationConfirmSchema = fxRevaluationInputSchema.extend({ fingerprint });
/** FX-13b (D828): a later preview page is the objects after `cursor` of the plan `fingerprint` names. */
export const fxRevaluationPreviewInputSchema = fxRevaluationInputSchema
  .extend({ cursor: objectId.optional(), fingerprint: fingerprint.optional() })
  .refine((input) => input.cursor === undefined || input.fingerprint !== undefined, {
    path: ["fingerprint"],
  });
export const fxRevaluationCancelInputSchema = z.strictObject({ accountingDate: day });
export const fxRevaluationCancelConfirmSchema = fxRevaluationCancelInputSchema.extend({
  fingerprint,
});
export const fxRevaluationRunsQuerySchema = z.strictObject({
  scope: scope.optional(),
  limit: runsLimit.optional(),
  cursor: runId.optional(),
});
export const fxRevaluationLinesQuerySchema = z.strictObject({
  limit: linesLimit.optional(),
  cursor: objectId.optional(),
});

export const fxRevaluationLineSchema = z.strictObject({
  objectKind: z.enum(["item", "account"]),
  objectId,
  currency: z.string().regex(/^[A-Z]{3}$/u),
  balanceTxnMinor: signed,
  validFrom: day,
  version: count,
  rateE8: count,
  factor: count,
  targetAccMinor: signed,
  beforeAccMinor: signed,
  deltaAccMinor: signed,
});
const closingRate = z.strictObject({
  currency: z.string().regex(/^[A-Z]{3}$/u),
  validFrom: day,
  version: count,
  rate: z.string(),
  factor: count,
});
const journalSizes = z.array(z.strictObject({ lines: count }));
const runSummary = z.strictObject({
  objectCount: count,
  gainMinor: minor,
  lossMinor: minor,
  journals: journalSizes,
  rates: z.array(closingRate),
  settingsRevision: count,
});
const cancelSummary = z.strictObject({
  cancels: runId,
  unrealizedCount: count,
  journals: journalSizes,
});
export const fxRevaluationPreviewSchema = z.strictObject({
  empty: z.boolean(),
  summary: runSummary,
  objects: z.array(fxRevaluationLineSchema).max(100),
  objectCount: count,
  fingerprint,
  nextCursor: objectId.nullable(),
});
const receipt = {
  runId: runId.nullable(),
  boundarySequence: count.nullable(),
  journalIds: z.array(z.string()),
};
export const fxRevaluationReceiptSchema = z.strictObject({ ...receipt, summary: runSummary });
export const fxRevaluationCancelPreviewSchema = z.strictObject({
  summary: cancelSummary,
  fingerprint,
});
export const fxRevaluationCancelReceiptSchema = z.strictObject({
  ...receipt,
  summary: cancelSummary,
});
export const fxRevaluationRunSchema = z.strictObject({
  runId,
  scope,
  revaluationDate: day,
  accountingDate: day,
  boundarySequence: count,
  cancels: runId.nullable(),
  settingsRevision: count,
  recordedAt: z.string().min(1).max(40),
  cancelledBy: runId.nullable(),
  journalIds: z.array(z.string()),
  /** FX-13b (D828): a cancel run shows its target's object count and the negated totals. */
  objectCount: count,
  gainMinor: signed,
  lossMinor: signed,
});
export const fxRevaluationRunPageSchema = z.strictObject({
  items: z.array(fxRevaluationRunSchema).max(100),
  nextCursor: runId.nullable(),
});
export const fxRevaluationLinePageSchema = z.strictObject({
  items: z.array(fxRevaluationLineSchema).max(500),
  nextCursor: objectId.nullable(),
});
