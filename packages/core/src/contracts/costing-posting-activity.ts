import type { ActivityCostingInputs } from "./activity-costing.ts";
import type {
  CostingPostingRunSummary,
  CostingPreviewLine,
  CostingSnapshotLine,
} from "./costing-posting.ts";
import type { ActivityGlCheck } from "./costing-posting-gl-check.ts";

export * from "./costing-posting-gl-check.ts";

// GL-COST-03 (D1060): activity-based costing (MA-7) posted as one journal: the work in process
// debit, then one activity cost pool credit per activity with a cost. Types and the role list
// only; costing-posting.ts re-exports them, so the page imports one contract.

/** §2: the two activity costing roles; `activityPool` repeats, once per activity with a cost. */
export const activityCostingPostingRoles = ["workInProcess", "activityPool"] as const;
export type ActivityCostingRole = (typeof activityCostingPostingRoles)[number];
/** The work in process account, and one cost pool account per activity, in activity order. */
export interface ActivityCostingAccounts {
  readonly workInProcess: string;
  readonly pools: readonly string[];
}
export interface ActivityCostingPostingRequest {
  readonly sourceType: "activityCosting";
  readonly sourceRef: string;
  readonly accountingDate: string;
  readonly inputs: ActivityCostingInputs;
  readonly accounts: ActivityCostingAccounts;
}
/** §1: the summary as display strings; products' allocations are shown, never posted. */
export interface ActivityPostingFigures {
  readonly totalCost: string;
  readonly products: readonly { readonly name: string; readonly abcOverhead: string }[];
  readonly allocatedShown: string;
  /** Total cost less the shown allocations; signed, within ±0.05. */
  readonly roundingAdjustment: string;
}
/** A line with the activity row (from 1) it credits; null for work in process. */
export type ActivityPreviewLine = CostingPreviewLine<ActivityCostingRole> & {
  readonly activity: number | null;
};
export type ActivitySnapshotLine = CostingSnapshotLine<ActivityCostingRole> & {
  readonly activity: number | null;
};
export interface ActivityCostingPostingPreview {
  readonly status: "ok";
  readonly sourceType: "activityCosting";
  readonly figures: ActivityPostingFigures;
  readonly lines: readonly ActivityPreviewLine[];
  readonly fingerprint: string;
  readonly existing?: { readonly runId: string; readonly sameCommand: boolean };
  readonly glCheck?: ActivityGlCheck;
}
export interface ActivityCostingReversalPreview {
  readonly status: "ok";
  readonly sourceType: "activityCosting";
  readonly lines: readonly ActivityPreviewLine[];
  readonly fingerprint: string;
}
export interface ActivityCostingRunDetail extends CostingPostingRunSummary {
  readonly sourceType: "activityCosting";
  readonly inputs: ActivityCostingInputs;
  readonly accounts: ActivityCostingAccounts;
  readonly figures: ActivityPostingFigures;
  readonly lines: readonly ActivitySnapshotLine[];
}
