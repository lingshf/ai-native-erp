import { z } from "zod";
import { COSTING_SOURCE_REF, costingRoles, costingSourceTypes } from "./costing-posting.ts";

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
