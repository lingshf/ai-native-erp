import { z } from "zod";
import {
  COSTING_SOURCE_REF,
  costingRoles,
  costingSourceTypes,
  processCostingMethods,
  processCostingRoles,
} from "./costing-posting.ts";
import { jobStatuses } from "./job-costing.ts";
import { processCostingFields } from "./process-costing.ts";

// GL-COST-01 (D1049): the wire schema of the cost posting routes. The job costing inputs keep
// strings only here; their field rules (MA-15) come back from the service as `invalid` issues,
// beside each cell, as the preview shows them. GL-COST-02 (D1057) §5: requests and details are
// told apart by `sourceType`; the job costing branches stay exactly as GL-COST-01 sent them.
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
/** A strict object of the same schema under each of `keys`. */
const keyed = <K extends string, S extends z.ZodType>(keys: readonly K[], schema: S) =>
  z.strictObject(Object.fromEntries(keys.map((key) => [key, schema])) as Record<K, S>);
const accounts = keyed(costingRoles, accountCode);
const processInputs = keyed(processCostingFields, text);
const processAccounts = keyed(processCostingRoles, accountCode);
const method = z.enum(processCostingMethods);
const fingerprint = z.string().regex(/^[0-9a-f]{64}$/u);

const jobRequest = z.strictObject({
  sourceType: z.literal("jobCosting"),
  sourceRef: z.string().regex(COSTING_SOURCE_REF),
  accountingDate: day,
  inputs,
  accounts,
});
const processRequest = z.strictObject({
  sourceType: z.literal("processCosting"),
  sourceRef: z.string().regex(COSTING_SOURCE_REF),
  accountingDate: day,
  method,
  inputs: processInputs,
  accounts: processAccounts,
});
export const costingPostingRequestSchema = z.discriminatedUnion("sourceType", [
  jobRequest,
  processRequest,
]);
export const costingPostingConfirmSchema = z.discriminatedUnion("sourceType", [
  jobRequest.extend({ fingerprint }),
  processRequest.extend({ fingerprint }),
]);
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
/** GL-COST-02 §5: the process costing summary, the eight display strings of §7 `amounts`. */
const processFigures = keyed(
  [
    "openingWip",
    "currentMaterials",
    "currentConversion",
    "totalCost",
    "completed",
    "endingWip",
    "postedEndingWip",
    "roundingAdjustment",
  ],
  shown,
);
const previewLineOf = <R extends string>(roles: readonly [R, ...R[]]) =>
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
const previewLine = previewLineOf(costingRoles);
const processPreviewLine = previewLineOf(processCostingRoles);
const issue = z.looseObject({ path: z.string(), code: z.string() });
const invalid = z.strictObject({ status: z.literal("invalid"), issues: z.array(issue) });
const runId = z.string();
const existing = z.strictObject({ runId, sameCommand: z.boolean() }).optional();
const ok = z.literal("ok");
const processSource = z.literal("processCosting");

/** Two `ok` branches, so a plain union: only the process costing one carries `sourceType`. */
export const costingPreviewResultSchema = z.union([
  z.strictObject({ status: ok, figures, lines: z.array(previewLine), fingerprint, existing }),
  z.strictObject({
    status: ok,
    sourceType: processSource,
    method,
    figures: processFigures,
    lines: z.array(processPreviewLine),
    fingerprint,
    existing,
  }),
  invalid,
]);
export const costingReceiptSchema = z.strictObject({ runId, journalId: z.string() });
export const costingReversalPreviewSchema = z.union([
  z.strictObject({ status: ok, lines: z.array(previewLine), fingerprint }),
  z.strictObject({
    status: ok,
    sourceType: processSource,
    lines: z.array(processPreviewLine),
    fingerprint,
  }),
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
const snapshotLineOf = <R extends string>(roles: readonly [R, ...R[]]) =>
  z.strictObject({
    lineNo: z.number(),
    role: z.enum(roles),
    account: z.string(),
    debit: shown,
    credit: shown,
    dimensions,
  });
export const costingRunDetailSchema = z.discriminatedUnion("sourceType", [
  runSummary.extend({
    sourceType: z.literal("jobCosting"),
    inputs,
    accounts,
    figures,
    lines: z.array(snapshotLineOf(costingRoles)),
  }),
  runSummary.extend({
    sourceType: processSource,
    method,
    inputs: processInputs,
    accounts: processAccounts,
    figures: processFigures,
    lines: z.array(snapshotLineOf(processCostingRoles)),
  }),
]);
