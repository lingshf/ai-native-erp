import type { JobCostingFigures, JobCostingInputs, JobCostingIssue } from "./job-costing.ts";

// GL-COST-01 (D1049): cost postings — a costing run posted to the general ledger as one journal.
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
/** Only job order costing posts today; the run table already admits the other methods. */
export const costingSourceTypes = ["jobCosting"] as const;
export type CostingSourceType = (typeof costingSourceTypes)[number];
/** §1: the batch number, 1–40 characters of the company code character set. */
export const COSTING_SOURCE_REF = /^[A-Z0-9][A-Z0-9_.:-]{0,39}$/u;
export const COSTING_PAGE_SIZE = 50;

export interface CostingPostingRequest {
  readonly sourceType: CostingSourceType;
  readonly sourceRef: string;
  readonly accountingDate: string;
  readonly inputs: JobCostingInputs;
  readonly accounts: CostingAccounts;
}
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
  | "plan_mismatch";
export type CostingPlanMismatch = "balance" | "journals" | "lines";
/** One rejection; `path` names the form field: `inputs`, `accounts.<role>`, `lines`, `company` or `plan`. */
export type CostingPostingIssue =
  | ({ readonly path: "inputs" } & JobCostingIssue)
  | { readonly path: `accounts.${CostingRole}`; readonly code: CostingAccountCode }
  | { readonly path: "lines"; readonly code: "nothing_to_post" }
  | {
      readonly path: "lines";
      readonly code: "amount_too_large";
      readonly roles: readonly CostingRole[];
    }
  | { readonly path: "company"; readonly code: "currency_scale" }
  | { readonly path: "plan"; readonly code: "plan_mismatch"; readonly reason: CostingPlanMismatch };
export interface CostingInvalid {
  readonly status: "invalid";
  readonly issues: readonly CostingPostingIssue[];
}

/** A planned journal line; amounts are decimal strings, the empty side is "0.00". */
export interface CostingPreviewLine {
  readonly role: CostingRole;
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
}
export type CostingPostingPreviewResult = CostingPostingPreview | CostingInvalid;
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
      readonly status: "reversed";
      readonly existing: { readonly journalId: string; readonly sameCommand: boolean };
    };
export interface CostingReversalReceipt {
  readonly runId: string;
  readonly journalId: string;
}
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
export interface CostingSnapshotLine {
  readonly lineNo: number;
  readonly role: CostingRole;
  readonly account: string;
  readonly debit: string;
  readonly credit: string;
  readonly dimensions: Readonly<Record<string, string | null>>;
}
export interface CostingPostingRunDetail extends CostingPostingRunSummary {
  readonly inputs: JobCostingInputs;
  readonly accounts: CostingAccounts;
  readonly figures: JobCostingFigures;
  readonly lines: readonly CostingSnapshotLine[];
}
