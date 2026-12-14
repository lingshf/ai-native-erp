// FG32-A (D1197): prepaid-expense and deferred-revenue amortization schedules. Types and fixed
// lists only, so the page bundles no schema (see deferral-schedule-schema.ts). Amounts travel as
// whole cents (`…Minor`); the company currency always has two places (§2 `currency_scale`).

export const deferralKinds = ["prepaid", "deferred"] as const;
export type DeferralKind = (typeof deferralKinds)[number];
/** §2: chosen on every schedule, never defaulted (OQ-08 “月均摊与日摊可选”). */
export const deferralMethods = ["monthly", "daily"] as const;
export type DeferralMethod = (typeof deferralMethods)[number];
export const DEFERRAL_MAX_PERIODS = 120;
export const DEFERRAL_NAME_MAX = 80;
export const DEFERRAL_PAGE_SIZE = 50;
export const DEFERRAL_PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/u;

/** §2: a new schedule. `kind` and `method` are null until the user picks one. */
export interface DeferralScheduleRequest {
  readonly kind: DeferralKind | null;
  readonly method: DeferralMethod | null;
  readonly name: string;
  readonly totalMinor: number;
  readonly startDate: string;
  readonly endDate: string;
  readonly balanceAccount: string;
  readonly plAccount: string;
  readonly sourceJournalId: string;
}
export interface DeferralScheduleConfirm extends DeferralScheduleRequest {
  readonly commandKey: string;
  readonly fingerprint: string;
}

export type DeferralAccountCode =
  | "account_missing"
  | "account_inactive"
  | "account_manual"
  | "account_control"
  | "account_kind"
  | "account_duplicate";
export type DeferralSourceCode =
  | "source_missing"
  | "source_reversed"
  | "source_account"
  | "source_exceeded";
export type DeferralFieldCode =
  | "kind"
  | "method"
  | "name"
  | "total"
  | "currency_scale"
  | "start_date"
  | "end_date"
  | "date_order"
  | "too_many_periods";
export type DeferralIssueCode = DeferralFieldCode | DeferralAccountCode | DeferralSourceCode;
export type DeferralField = keyof DeferralScheduleRequest | "company";
export interface DeferralIssue {
  readonly path: DeferralField;
  readonly code: DeferralIssueCode;
}

/** §4: the source journal's room for schedules on one balance account. */
export interface DeferralSourceQuota {
  readonly netIncreaseMinor: number;
  readonly inheritedMinor: number;
  readonly quotaMinor: number;
  /** Totals of the schedules already on this source and balance account. */
  readonly usedMinor: number;
  readonly availableMinor: number;
}
/** §11 teaching: the same total split both ways, period by period (read-only, §5). */
export interface DeferralComparison {
  readonly monthly: readonly number[];
  readonly daily: readonly number[];
}
export interface DeferralPeriodAmount {
  readonly period: string;
  readonly days: number;
  readonly amountMinor: number;
}
export interface DeferralSchedulePreview {
  readonly periods: readonly DeferralPeriodAmount[];
  readonly comparison: DeferralComparison;
  readonly source: DeferralSourceQuota;
  readonly fingerprint: string;
}
export type DeferralPreviewResult =
  | { readonly status: "ok"; readonly preview: DeferralSchedulePreview }
  | {
      readonly status: "invalid";
      readonly issues: readonly DeferralIssue[];
      readonly source?: DeferralSourceQuota;
    };
export type DeferralCreateOutcome =
  | { readonly status: "created" | "replayed"; readonly scheduleId: string }
  | { readonly status: "invalid"; readonly issues: readonly DeferralIssue[] }
  | { readonly status: "conflict"; readonly reason: "stale" | "command_reused" };

/** §9: what a period shows, from `scheduleStatus` only (rule 30). */
export const deferralPeriodStates = [
  "notDue",
  "toPost",
  "posted",
  "reversedToPost",
  "zero",
  "periodNotOpen",
] as const;
export type DeferralPeriodState = (typeof deferralPeriodStates)[number];
export type DeferralSourceStatus = "valid" | "reversed";

export interface DeferralPeriodView extends DeferralPeriodAmount {
  readonly seq: number;
  readonly state: DeferralPeriodState;
  /** The standing (unreversed) DEFER journal, if any. */
  readonly entryId: string | null;
  readonly postCount: number;
  readonly reversalEntryIds: readonly string[];
}
export interface DeferralScheduleSummary {
  readonly id: string;
  readonly kind: DeferralKind;
  readonly method: DeferralMethod;
  readonly name: string;
  readonly totalMinor: number;
  readonly startDate: string;
  readonly endDate: string;
  readonly periodCount: number;
  readonly postedMinor: number;
  readonly remainingMinor: number;
  /** The earliest period with an amount still to post; null once fully amortized. */
  readonly nextPeriod: string | null;
  readonly sourceStatus: DeferralSourceStatus;
  readonly createdAt: string;
}
export interface DeferralScheduleDetail extends DeferralScheduleSummary {
  readonly balanceAccount: string;
  readonly plAccount: string;
  readonly sourceJournalId: string;
  readonly periods: readonly DeferralPeriodView[];
  readonly comparison: DeferralComparison;
}
export interface DeferralSchedulePage {
  readonly items: readonly DeferralScheduleSummary[];
  readonly next: string | null;
}

/** §6 / §7: without `approve: true` the request previews; with it, it confirms. */
export interface DeferralPeriodCommand {
  readonly approve?: boolean;
  readonly commandKey?: string;
  readonly fingerprint?: string;
}
export interface DeferralEntryLine {
  readonly account: string;
  readonly name: string;
  readonly debitMinor: number;
  readonly creditMinor: number;
}
export interface DeferralEntryPreview {
  readonly period: string;
  readonly date: string;
  readonly sourceRef: string;
  readonly amountMinor: number;
  readonly lines: readonly DeferralEntryLine[];
  readonly fingerprint: string;
}
export type DeferralPostRefusal =
  | "source_reversed"
  | "already_posted"
  | "out_of_order"
  | "period_closed"
  | "nothing_to_post";
export type DeferralReverseRefusal = "reverse_order" | "period_closed" | "already_reversed";
export type DeferralPeriodConflict =
  | DeferralPostRefusal
  | DeferralReverseRefusal
  | "stale"
  | "command_reused";
export interface DeferralPeriodReceipt {
  readonly scheduleId: string;
  readonly period: string;
  readonly attempt: number;
  readonly entryId: string;
}
export type DeferralPeriodOutcome =
  | { readonly status: "preview"; readonly preview: DeferralEntryPreview }
  | { readonly status: "created" | "replayed"; readonly receipt: DeferralPeriodReceipt }
  | {
      readonly status: "conflict";
      readonly reason: DeferralPeriodConflict;
      /** `out_of_order`: the earliest period still to post. */
      readonly period?: string;
    }
  | { readonly status: "collision" }
  /** The schedule exists, but the period is not one of its own (404 `deferral.periodNotFound`). */
  | { readonly status: "periodNotFound" };
