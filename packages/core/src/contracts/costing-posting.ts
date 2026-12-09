import type { ActivityCostingIssue } from "./activity-costing.ts";
import type {
  ActivityCostingPostingPreview,
  ActivityCostingPostingRequest,
  ActivityCostingReversalPreview,
  ActivityCostingRole,
  ActivityCostingRunDetail,
} from "./costing-posting-activity.ts";
import type { JobGlCheck, ProcessGlCheck } from "./costing-posting-gl-check.ts";
import type { JobCostingFigures, JobCostingInputs, JobCostingIssue } from "./job-costing.ts";
import type { ProcessCostingInputs, ProcessCostingIssue } from "./process-costing.ts";

// GL-COST-01 (D1049): cost postings — a costing run posted to the general ledger as one journal.
// GL-COST-02 (D1057) adds process costing (MA-8) as a second source type with four roles;
// GL-COST-03 (D1060) adds activity costing (MA-7), whose types are costing-posting-activity.ts.
// Types and fixed lists only, so the page bundles no schema; the wire schema is
// costing-posting-schema.ts.

/** §2: the six journal line roles, in the journal's fixed order. */
export const costingRoles = [
  "workInProcess",
  "finishedGoods",
  "costOfGoodsSold",
  "rawMaterials",
  "labour",
  "overhead",
] as const;
export type CostingRole = (typeof costingRoles)[number];
export type CostingAccounts = Readonly<Record<CostingRole, string>>;
/** GL-COST-02 §2: the four process costing roles, in the journal's fixed order. */
export const processCostingRoles = [
  "finishedGoods",
  "workInProcess",
  "rawMaterials",
  "conversion",
] as const;
export type ProcessCostingRole = (typeof processCostingRoles)[number];
export type ProcessCostingAccounts = Readonly<Record<ProcessCostingRole, string>>;
/** Any role a posted line carries, whichever source type posted it. */
export type CostingLineRole = CostingRole | ProcessCostingRole | ActivityCostingRole;
export const costingSourceTypes = ["jobCosting", "processCosting", "activityCosting"] as const;
export type CostingSourceType = (typeof costingSourceTypes)[number];
/** GL-COST-02 §1: the MA-8 method whose figures are posted; chosen, never defaulted. */
export const processCostingMethods = ["weightedAverage", "fifo"] as const;
export type ProcessCostingMethod = (typeof processCostingMethods)[number];
/** §1: the batch number, 1–40 characters of the company code character set. */
export const COSTING_SOURCE_REF = /^[A-Z0-9][A-Z0-9_.:-]{0,39}$/u;
export const COSTING_PAGE_SIZE = 50;

export interface JobCostingPostingRequest {
  readonly sourceType: "jobCosting";
  readonly sourceRef: string;
  readonly accountingDate: string;
  readonly inputs: JobCostingInputs;
  readonly accounts: CostingAccounts;
}
export interface ProcessCostingPostingRequest {
  readonly sourceType: "processCosting";
  readonly sourceRef: string;
  readonly accountingDate: string;
  readonly method: ProcessCostingMethod;
  readonly inputs: ProcessCostingInputs;
  readonly accounts: ProcessCostingAccounts;
}
export type CostingPostingRequest =
  | JobCostingPostingRequest
  | ProcessCostingPostingRequest
  | ActivityCostingPostingRequest;
export type CostingPostingConfirm = CostingPostingRequest & { readonly fingerprint: string };
export interface CostingReversalRequest {
  readonly accountingDate: string;
}
export type CostingReversalConfirm = CostingReversalRequest & { readonly fingerprint: string };

export type CostingAccountCode =
  | "account_missing"
  | "account_inactive"
  | "account_manual"
  | "account_control"
  | "account_kind"
  | "account_duplicate";
export type CostingIssueCode =
  | CostingAccountCode
  | "nothing_to_post"
  | "amount_too_large"
  | "currency_scale"
  | "plan_mismatch"
  | "method_not_applicable"
  | "pool_count_mismatch";
export type CostingPlanMismatch = "balance" | "journals" | "lines";
/**
 * One rejection; `path` names the form field: `inputs`, `method`, `accounts.<role>`,
 * `accounts.pools(.<i>)`, `lines`, `company` or `plan`.
 */
export type CostingPostingIssue =
  | ({ readonly path: "inputs" } & JobCostingIssue)
  | ({ readonly path: "inputs" } & ProcessCostingIssue)
  | ({ readonly path: "inputs" } & ActivityCostingIssue)
  | { readonly path: "accounts.pools"; readonly code: "pool_count_mismatch" }
  | { readonly path: `accounts.pools.${number}`; readonly code: CostingAccountCode }
  | {
      readonly path: "method";
      readonly code: "method_not_applicable";
      readonly reason: "openingNotCompleted" | "zeroEquivalentUnits";
    }
  | { readonly path: `accounts.${CostingLineRole}`; readonly code: CostingAccountCode }
  | { readonly path: "lines"; readonly code: "nothing_to_post" }
  | {
      readonly path: "lines";
      readonly code: "amount_too_large";
      readonly roles: readonly CostingLineRole[];
    }
  | { readonly path: "company"; readonly code: "currency_scale" }
  | { readonly path: "plan"; readonly code: "plan_mismatch"; readonly reason: CostingPlanMismatch };
export interface CostingInvalid {
  readonly status: "invalid";
  readonly issues: readonly CostingPostingIssue[];
}

/** A planned journal line; amounts are decimal strings, the empty side is "0.00". */
export interface CostingPreviewLine<Role extends CostingLineRole = CostingRole> {
  readonly role: Role;
  readonly account: string;
  readonly name: string;
  readonly category: string;
  readonly reportGroup: string;
  readonly debit: string;
  readonly credit: string;
  readonly dimensions: Readonly<Record<string, string | null>>;
}
export interface CostingPostingPreview {
  readonly status: "ok";
  readonly figures: JobCostingFigures;
  readonly lines: readonly CostingPreviewLine[];
  readonly fingerprint: string;
  /** The run already recorded for this company, source type, batch number and period. */
  readonly existing?: { readonly runId: string; readonly sameCommand: boolean };
  /** GL-COST-05 (D1087): only on a preview without `existing`. */
  readonly glCheck?: JobGlCheck;
}
/** GL-COST-02 §5: the process costing summary, display strings; the rounding is signed. */
export interface ProcessPostingFigures {
  readonly openingWip: string;
  readonly currentMaterials: string;
  readonly currentConversion: string;
  readonly totalCost: string;
  readonly completed: string;
  readonly endingWip: string;
  /** Total cost less completed: what the journal leaves in work in process (§2). */
  readonly postedEndingWip: string;
  /** Posted less shown ending work in process: "-0.01" or "0.00" (§2). */
  readonly roundingAdjustment: string;
}
export type ProcessPreviewLine = CostingPreviewLine<ProcessCostingRole>;
/** Unlike the job costing preview, it names its source type, so the two never overlap (§5). */
export interface ProcessCostingPostingPreview {
  readonly status: "ok";
  readonly sourceType: "processCosting";
  readonly method: ProcessCostingMethod;
  readonly figures: ProcessPostingFigures;
  readonly lines: readonly ProcessPreviewLine[];
  readonly fingerprint: string;
  readonly existing?: { readonly runId: string; readonly sameCommand: boolean };
  readonly glCheck?: ProcessGlCheck;
}
export type CostingPostingPreviewResult =
  | CostingPostingPreview
  | ProcessCostingPostingPreview
  | ActivityCostingPostingPreview
  | CostingInvalid;
export interface CostingPostingReceipt {
  readonly runId: string;
  readonly journalId: string;
}
export type CostingReversalPreview =
  | {
      readonly status: "ok";
      readonly lines: readonly CostingPreviewLine[];
      readonly fingerprint: string;
    }
  | {
      readonly status: "ok";
      readonly sourceType: "processCosting";
      readonly lines: readonly ProcessPreviewLine[];
      readonly fingerprint: string;
    }
  | ActivityCostingReversalPreview
  | {
      readonly status: "reversed";
      readonly existing: { readonly journalId: string; readonly sameCommand: boolean };
    };
export type CostingReversalReceipt = CostingPostingReceipt;
/** What a confirm did: `created` is false when the same command had already been written. */
export type CostingConfirmOutcome =
  | {
      readonly status: "posted";
      readonly runId: string;
      readonly journalId: string;
      readonly created: boolean;
    }
  | CostingInvalid
  | {
      readonly status: "conflict";
      readonly reason: "already_posted" | "already_reversed" | "stale";
      readonly runId?: string;
    }
  /** A derived id or receipt key is already taken (§5); nothing was written. */
  | { readonly status: "collision" };

export interface CostingPostingRunSummary {
  readonly runId: string;
  readonly sourceType: CostingSourceType;
  readonly sourceRef: string;
  readonly period: string;
  readonly accountingDate: string;
  readonly postingJournalId: string;
  readonly reversalJournalId: string | null;
  readonly recordedAt: string;
}
export interface CostingPostingRunPage {
  readonly items: readonly CostingPostingRunSummary[];
  readonly nextCursor: string | null;
}
/** A line as recorded with the run: identical to the posted journal's line (§2a). */
export interface CostingSnapshotLine<Role extends CostingLineRole = CostingRole> {
  readonly lineNo: number;
  readonly role: Role;
  readonly account: string;
  readonly debit: string;
  readonly credit: string;
  readonly dimensions: Readonly<Record<string, string | null>>;
}
export interface JobCostingRunDetail extends CostingPostingRunSummary {
  readonly sourceType: "jobCosting";
  readonly inputs: JobCostingInputs;
  readonly accounts: CostingAccounts;
  readonly figures: JobCostingFigures;
  readonly lines: readonly CostingSnapshotLine[];
}
export interface ProcessCostingRunDetail extends CostingPostingRunSummary {
  readonly sourceType: "processCosting";
  readonly method: ProcessCostingMethod;
  readonly inputs: ProcessCostingInputs;
  readonly accounts: ProcessCostingAccounts;
  readonly figures: ProcessPostingFigures;
  readonly lines: readonly CostingSnapshotLine<ProcessCostingRole>[];
}
export type CostingPostingRunDetail =
  | JobCostingRunDetail
  | ProcessCostingRunDetail
  | ActivityCostingRunDetail;
export * from "./costing-posting-activity.ts";
