import { z } from "zod";
import {
  COSTING_SOURCE_REF,
  costingRoles,
  processCostingMethods,
  processCostingRoles,
} from "./costing-posting.ts";
import {
  activityPreview,
  activityRequest,
  activityReversalPreview,
  activityRunDetail,
} from "./costing-posting-activity-schema.ts";
import {
  accountCode,
  day,
  existing,
  fingerprint,
  jobGlCheck,
  keyed,
  previewLineOf,
  processGlCheck,
  runId,
  runSummary,
  shown,
  snapshotLineOf,
  text,
} from "./costing-posting-schema-parts.ts";
import { jobStatuses } from "./job-costing.ts";
import { processCostingFields } from "./process-costing.ts";

// GL-COST-01 (D1049): the wire schema of the cost posting routes. The job costing inputs keep
// strings only here; their field rules (MA-15) come back from the service as `invalid` issues,
// beside each cell, as the preview shows them. GL-COST-02 (D1057) §5: requests and details are
// told apart by `sourceType`; the job costing branches stay exactly as GL-COST-01 sent them.
// GL-COST-03 (D1060) adds the activity costing branches of costing-posting-activity-schema.ts.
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
const accounts = keyed(costingRoles, accountCode);
const processInputs = keyed(processCostingFields, text);
const processAccounts = keyed(processCostingRoles, accountCode);
const method = z.enum(processCostingMethods);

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
  activityRequest,
]);
export const costingPostingConfirmSchema = z.discriminatedUnion("sourceType", [
  jobRequest.extend({ fingerprint }),
  processRequest.extend({ fingerprint }),
  activityRequest.extend({ fingerprint }),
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
const previewLine = previewLineOf(costingRoles);
const processPreviewLine = previewLineOf(processCostingRoles);
const issue = z.looseObject({ path: z.string(), code: z.string() });
const invalid = z.strictObject({ status: z.literal("invalid"), issues: z.array(issue) });
const ok = z.literal("ok");
const processSource = z.literal("processCosting");

/** Several `ok` branches, so a plain union: only the job costing one lacks `sourceType`. */
export const costingPreviewResultSchema = z.union([
  z.strictObject({
    status: ok,
    figures,
    lines: z.array(previewLine),
    fingerprint,
    existing,
    glCheck: jobGlCheck,
  }),
  z.strictObject({
    status: ok,
    sourceType: processSource,
    method,
    figures: processFigures,
    lines: z.array(processPreviewLine),
    fingerprint,
    existing,
    glCheck: processGlCheck,
  }),
  activityPreview,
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
  activityReversalPreview,
  z.strictObject({
    status: z.literal("reversed"),
    existing: z.strictObject({ journalId: z.string(), sameCommand: z.boolean() }),
  }),
]);
export const costingRunPageSchema = z.strictObject({
  items: z.array(runSummary),
  nextCursor: z.string().nullable(),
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
  activityRunDetail,
]);
