import { z } from "zod";
import { COSTING_SOURCE_REF, costingRoles, costingSourceTypes } from "./costing-posting.ts";
import { jobStatuses } from "./job-costing.ts";

// GL-COST-01 (D1049): the wire schema of the cost posting routes. The job costing inputs keep
// strings only here; their field rules (MA-15) come back from the service as `invalid` issues,
// beside each cell, as the preview shows them.
const text = z.string().max(40);
const job = z.strictObject({
  status: text,
  units: text,
  directMaterials: text,
  directLabour: text,
  labourHours: text,
});
const inputs = z.strictObject({
  budgetedOverhead: text,
  budgetedLabourHours: text,
  actualOverhead: text,
  jobs: z.array(job).max(20),
});
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u);
const accountCode = z.string().min(1).max(40);
const accounts = z.strictObject(
  Object.fromEntries(costingRoles.map((role) => [role, accountCode])) as Record<
    (typeof costingRoles)[number],
    typeof accountCode
  >,
);
const fingerprint = z.string().regex(/^[0-9a-f]{64}$/u);

export const costingPostingRequestSchema = z.strictObject({
  sourceType: z.enum(costingSourceTypes),
  sourceRef: z.string().regex(COSTING_SOURCE_REF),
  accountingDate: day,
  inputs,
  accounts,
});
export const costingPostingConfirmSchema = costingPostingRequestSchema.extend({ fingerprint });
export const costingReversalRequestSchema = z.strictObject({ accountingDate: day });
export const costingReversalConfirmSchema = costingReversalRequestSchema.extend({ fingerprint });
export const costingRunIdSchema = z.uuidv4();
export const costingRunsQuerySchema = z.strictObject({
  cursor: z
    .string()
    .regex(/^[0-9a-f]{2,200}$/u)
    .optional(),
});

// The responses the page reads (masterRequest checks each before use).
const shown = z.string().max(40);
const role = z.enum(costingRoles);
const dimensions = z.record(z.string(), z.string().nullable());
const totals = z.strictObject({
  directMaterials: shown,
  directLabour: shown,
  appliedOverhead: shown,
  totalCost: shown,
});
const figures = z.strictObject({
  predeterminedRate: shown,
  jobs: z.array(
    totals.extend({
      job: shown,
      status: z.enum(jobStatuses),
      units: shown,
      unitCost: shown.nullable(),
    }),
  ),
  totals,
  workInProcess: shown,
  finishedGoods: shown,
  costOfGoodsSold: shown,
  actualOverhead: shown,
  overheadDifference: shown,
  differenceEffect: z.enum(["under", "over", "zero"]),
  adjustedCostOfGoodsSold: shown,
});
const previewLine = z.strictObject({
  role,
  account: z.string(),
  name: z.string(),
  category: z.string(),
  reportGroup: z.string(),
  debit: shown,
  credit: shown,
  dimensions,
});
const issue = z.looseObject({ path: z.string(), code: z.string() });
const invalid = z.strictObject({ status: z.literal("invalid"), issues: z.array(issue) });
const runId = z.string();

export const costingPreviewResultSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("ok"),
    figures,
    lines: z.array(previewLine),
    fingerprint,
    existing: z.strictObject({ runId, sameCommand: z.boolean() }).optional(),
  }),
  invalid,
]);
export const costingReceiptSchema = z.strictObject({ runId, journalId: z.string() });
export const costingReversalPreviewSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("ok"), lines: z.array(previewLine), fingerprint }),
  z.strictObject({
    status: z.literal("reversed"),
    existing: z.strictObject({ journalId: z.string(), sameCommand: z.boolean() }),
  }),
]);
const runSummary = z.strictObject({
  runId,
  sourceType: z.enum(costingSourceTypes),
  sourceRef: z.string(),
  period: z.string(),
  accountingDate: day,
  postingJournalId: z.string(),
  reversalJournalId: z.string().nullable(),
  recordedAt: z.string(),
});
export const costingRunPageSchema = z.strictObject({
  items: z.array(runSummary),
  nextCursor: z.string().nullable(),
});
export const costingRunDetailSchema = runSummary.extend({
  inputs,
  accounts,
  figures,
  lines: z.array(
    z.strictObject({
      lineNo: z.number(),
      role,
      account: z.string(),
      debit: shown,
      credit: shown,
      dimensions,
    }),
  ),
});
