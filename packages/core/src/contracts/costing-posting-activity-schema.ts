import { z } from "zod";
import { COSTING_SOURCE_REF } from "./costing-posting.ts";
import { activityCostingPostingRoles } from "./costing-posting-activity.ts";
import {
  accountCode,
  activityGlCheck,
  day,
  existing,
  fingerprint,
  previewLineOf,
  runSummary,
  shown,
  snapshotLineOf,
  text,
} from "./costing-posting-schema-parts.ts";

// GL-COST-03 §5 (D1060): the activity costing branches. The rows have exactly the fields and raw
// lengths of MA-7's `activityCostingInputSchema` (a name or driver up to 80 UTF-16 units, the rest
// up to 40 characters, 20 rows); every input rule comes back from `activityCostingIssues` as an
// `invalid` issue, so nothing here trims, cuts or refines.
const MAX_ROWS = 20;
const name = z.string().max(80);
const product = z.strictObject({ name, units: text, unitDirectCost: text, laborHours: text });
const activity = z.strictObject({
  name,
  cost: text,
  driver: name,
  usage: z.array(text).max(MAX_ROWS),
});
export const activityInputs = z.strictObject({
  products: z.array(product).max(MAX_ROWS),
  activities: z.array(activity).max(MAX_ROWS),
});
export const activityAccounts = z.strictObject({
  workInProcess: accountCode,
  pools: z.array(accountCode).max(MAX_ROWS),
});
const source = z.literal("activityCosting");

export const activityRequest = z.strictObject({
  sourceType: source,
  sourceRef: z.string().regex(COSTING_SOURCE_REF),
  accountingDate: day,
  inputs: activityInputs,
  accounts: activityAccounts,
});

const activityFigures = z.strictObject({
  totalCost: shown,
  products: z.array(z.strictObject({ name: z.string(), abcOverhead: shown })),
  allocatedShown: shown,
  roundingAdjustment: shown,
});
const activityNumber = z.number().int().min(1).nullable();
const activityPreviewLine = previewLineOf(activityCostingPostingRoles).extend({
  activity: activityNumber,
});
const ok = z.literal("ok");

export const activityPreview = z.strictObject({
  status: ok,
  sourceType: source,
  figures: activityFigures,
  lines: z.array(activityPreviewLine),
  fingerprint,
  existing,
  glCheck: activityGlCheck,
});
export const activityReversalPreview = z.strictObject({
  status: ok,
  sourceType: source,
  lines: z.array(activityPreviewLine),
  fingerprint,
});
export const activityRunDetail = runSummary.extend({
  sourceType: source,
  inputs: activityInputs,
  accounts: activityAccounts,
  figures: activityFigures,
  lines: z.array(snapshotLineOf(activityCostingPostingRoles).extend({ activity: activityNumber })),
});
