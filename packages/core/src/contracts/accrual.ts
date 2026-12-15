// FG32-B (D1208, D1209): accrued expenses and revenue — one accrual posts journal A on the last
// day of month M and is reversed by R on the first day of M+1 (or voided by V on A's date).
// Types and fixed lists only, so the page bundles no schema (see accrual-schema.ts). Amounts
// travel as whole cents (`…Minor`); the company currency always has two places.

export const accrualKinds = ["expense", "revenue"] as const;
export type AccrualKind = (typeof accrualKinds)[number];
export const ACCRUAL_NAME_MAX = 80;
export const ACCRUAL_BASIS_MAX = 200;
export const ACCRUAL_PAGE_SIZE = 50;
/** §4 D1209 ①: the period close lists at most this many pending accruals, then their count. */
export const ACCRUAL_PENDING_SHOWN = 50;
export const ACCRUAL_PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/u;

/** §2: a new accrual. `kind` is null until the user picks one. */
export interface AccrualRequest {
  readonly kind: AccrualKind | null;
  readonly name: string;
  readonly basis: string;
  readonly amountMinor: number;
  readonly period: string;
  readonly balanceAccount: string;
  readonly plAccount: string;
}
export interface AccrualConfirm extends AccrualRequest {
  readonly commandKey: string;
  readonly fingerprint: string;
}

export type AccrualAccountCode =
  | "account_missing"
  | "account_inactive"
  | "account_manual"
  | "account_control"
  | "account_kind"
  | "account_duplicate";
export type AccrualFieldCode = "kind" | "name" | "basis" | "amount" | "currency_scale" | "period";
export type AccrualIssueCode = AccrualFieldCode | AccrualAccountCode;
export interface AccrualIssue {
  readonly path: keyof AccrualRequest | "company";
  readonly code: AccrualIssueCode;
}

/** §4: paired when M+1 is open at the confirm, pending (R later) when it is missing or frozen. */
export type AccrualPath = "paired" | "pending";
export type AccrualOutcome = "reversed" | "voided";
export type AccrualStatus = "pending" | AccrualOutcome;
/** §4: a 409 names the field it is about; `period_closed` tells M from M+1. */
export type AccrualConflictField = "period" | "reversalPeriod" | "amountMinor";

export interface AccrualEntryLine {
  readonly account: string;
  readonly name: string;
  readonly debitMinor: number;
  readonly creditMinor: number;
}
export interface AccrualEntryView {
  readonly date: string;
  readonly lines: readonly AccrualEntryLine[];
}
export interface AccrualPreview {
  readonly path: AccrualPath;
  readonly accrualDate: string;
  readonly reversalDate: string;
  readonly accrual: AccrualEntryView;
  /** The paired path's R; null on the pending path. */
  readonly reversal: AccrualEntryView | null;
  readonly fingerprint: string;
}
export type AccrualCreateConflict =
  | "period_closed"
  | "duplicate"
  | "turnover_exceeded"
  | "stale"
  | "command_reused";
export interface AccrualConflict<Reason extends string> {
  readonly status: "conflict";
  readonly reason: Reason;
  readonly field?: AccrualConflictField;
}
export type AccrualPreviewResult =
  | { readonly status: "ok"; readonly preview: AccrualPreview }
  | { readonly status: "invalid"; readonly issues: readonly AccrualIssue[] }
  | AccrualConflict<AccrualCreateConflict>;
export type AccrualCreateOutcome =
  | { readonly status: "created" | "replayed"; readonly accrualId: string }
  | { readonly status: "invalid"; readonly issues: readonly AccrualIssue[] }
  | AccrualConflict<AccrualCreateConflict>
  | { readonly status: "collision" };

export interface AccrualSummary {
  readonly id: string;
  readonly kind: AccrualKind;
  readonly name: string;
  readonly amountMinor: number;
  readonly period: string;
  readonly accrualDate: string;
  readonly reversalDate: string;
  readonly status: AccrualStatus;
  readonly createdAt: string;
}
/** The journal that settled an accrual, and the A it reverses (`journal_corrections`). */
export interface AccrualSettlementView {
  readonly outcome: AccrualOutcome;
  readonly entryId: string;
  readonly date: string;
  readonly originalId: string;
}
export interface AccrualDetail extends AccrualSummary {
  readonly basis: string;
  readonly balanceAccount: string;
  readonly plAccount: string;
  readonly accrualEntryId: string;
  readonly settlement: AccrualSettlementView | null;
}
export interface AccrualPage {
  readonly items: readonly AccrualSummary[];
  readonly next: string | null;
  readonly pendingCount: number;
}

/** §7: generating R or voiding with V takes no input but the preview's key and fingerprint. */
export interface AccrualSettleCommand {
  readonly commandKey: string;
  readonly fingerprint: string;
}
export interface AccrualSettlePreview extends AccrualEntryView {
  readonly outcome: AccrualOutcome;
  readonly fingerprint: string;
}
export interface AccrualSettleReceipt {
  readonly accrualId: string;
  readonly outcome: AccrualOutcome;
  readonly entryId: string;
  readonly date: string;
}
export type AccrualSettleConflict =
  | "already_settled"
  | "period_closed"
  | "turnover_exceeded"
  | "stale"
  | "command_reused";
export type AccrualSettleResult =
  | { readonly status: "preview"; readonly preview: AccrualSettlePreview }
  | { readonly status: "created" | "replayed"; readonly receipt: AccrualSettleReceipt }
  | (AccrualConflict<AccrualSettleConflict> & { readonly outcome?: AccrualOutcome })
  | { readonly status: "collision" };

/** §4 D1209 ①: a pending accrual whose R falls in a month being closed. */
export interface PendingAccrual {
  readonly id: string;
  readonly name: string;
  readonly period: string;
  readonly accrualEntryId: string;
  readonly reversalDate: string;
}
/** §4 D1209 ②: what opening a month did to the accruals due in it. */
export interface AccrualReversals {
  readonly posted: number;
  readonly pending: number;
}
