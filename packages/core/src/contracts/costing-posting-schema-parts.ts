import { z } from "zod";
import { costingSourceTypes } from "./costing-posting.ts";

// GL-COST-03 (D1060): the wire pieces every source type's branches share, so the activity
// costing branches (costing-posting-activity-schema.ts) reuse them instead of copying them.

export const text = z.string().max(40);
export const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u);
export const accountCode = z.string().min(1).max(40);
/** A strict object of the same schema under each of `keys`. */
export const keyed = <K extends string, S extends z.ZodType>(keys: readonly K[], schema: S) =>
  z.strictObject(Object.fromEntries(keys.map((key) => [key, schema])) as Record<K, S>);
export const fingerprint = z.string().regex(/^[0-9a-f]{64}$/u);
export const shown = z.string().max(40);
export const dimensions = z.record(z.string(), z.string().nullable());
export const previewLineOf = <R extends string>(roles: readonly [R, ...R[]]) =>
  z.strictObject({
    role: z.enum(roles),
    account: z.string(),
    name: z.string(),
    category: z.string(),
    reportGroup: z.string(),
    debit: shown,
    credit: shown,
    dimensions,
  });
export const snapshotLineOf = <R extends string>(roles: readonly [R, ...R[]]) =>
  z.strictObject({
    lineNo: z.number(),
    role: z.enum(roles),
    account: z.string(),
    debit: shown,
    credit: shown,
    dimensions,
  });
export const runId = z.string();
export const existing = z.strictObject({ runId, sameCommand: z.boolean() }).optional();
// GL-COST-04 §2 (D1078): the optional general ledger check; amounts signed, debit positive.
const signed = shown;
const checkRow = z.strictObject({ ledger: signed, costing: signed, difference: signed });
const wipCheck = z.strictObject({
  account: accountCode,
  opening: checkRow,
  afterPosting: checkRow,
});
export const processGlCheck = wipCheck.optional();
const glCheckPool = z.strictObject({
  account: accountCode,
  monthBalance: signed,
  allocated: signed,
  remaining: signed,
});
export const activityGlCheck = z.strictObject({ pools: z.array(glCheckPool).max(20) }).optional();
// GL-COST-05 §1 (D1087): job costing reuses both shapes; raw materials, labour and overhead.
export const jobGlCheck = z
  .strictObject({ workInProcess: wipCheck, transfers: z.array(glCheckPool).max(3) })
  .optional();
export const runSummary = z.strictObject({
  runId,
  sourceType: z.enum(costingSourceTypes),
  sourceRef: z.string(),
  period: z.string(),
  accountingDate: day,
  postingJournalId: z.string(),
  reversalJournalId: z.string().nullable(),
  recordedAt: z.string(),
});
