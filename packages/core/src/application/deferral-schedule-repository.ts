import type { DeferralKind, DeferralMethod } from "@erp/core/contracts/deferral-schedule";
import type { Period } from "@erp/core/domain";
import type { JournalService, JournalTools } from "./journals.ts";
import type { MasterDataRepository } from "./master-data.ts";

// FG32-A §8 (D1197): the rows of migration 038 as the deferral schedule service reads and
// writes them. All four tables are append-only; a period's state is derived, never stored.

export interface DeferralScheduleRow {
  readonly id: string;
  readonly kind: DeferralKind;
  readonly method: DeferralMethod;
  readonly name: string;
  readonly totalMinor: number;
  readonly startDate: string;
  readonly endDate: string;
  readonly periodCount: number;
  readonly balanceAccount: string;
  readonly plAccount: string;
  readonly sourceJournalId: string;
  /** The hash of the client's command key (§6 D1049 ⑥), 64 hex digits. */
  readonly commandKey: string;
  readonly fingerprint: string;
  readonly createdAt: string;
}
/** One period's amount, fixed when the schedule is saved (§8 snapshot). */
export interface DeferralLineRow {
  readonly seq: number;
  readonly period: string;
  readonly weight: number;
  readonly amountMinor: number;
}
export interface DeferralPostingRow {
  readonly scheduleId: string;
  readonly period: string;
  readonly attempt: number;
  readonly entryId: string;
  readonly accountingDate: string;
  readonly commandKey: string;
  readonly fingerprint: string;
  readonly createdAt: string;
}
export interface DeferralReversalRow {
  readonly scheduleId: string;
  readonly period: string;
  readonly attempt: number;
  readonly reversalEntryId: string;
  readonly commandKey: string;
  readonly fingerprint: string;
  readonly createdAt: string;
}
/** A posting with its reversal, once there is one. */
export interface StoredDeferralPosting extends DeferralPostingRow {
  readonly reversal: DeferralReversalRow | null;
}
export interface StoredDeferralSchedule extends DeferralScheduleRow {
  readonly lines: readonly DeferralLineRow[];
  /** Every posting, by period then attempt. */
  readonly postings: readonly StoredDeferralPosting[];
  /** §4a: the source journal id is some correction's original. */
  readonly sourceReversed: boolean;
}
/** §4: a schedule's claim on a source in the same correction tree. */
export interface DeferralSourceUse {
  readonly sourceJournalId: string;
  readonly totalMinor: number;
  /** Posted and not reversed. */
  readonly postedMinor: number;
  readonly sourceReversed: boolean;
}
/** The last row of the page before: newest first, then by id descending. */
export interface DeferralSchedulesAfter {
  readonly createdAt: string;
  readonly id: string;
}

export interface DeferralScheduleRepository {
  deferralSchedule(company: string, id: string): Promise<StoredDeferralSchedule | null>;
  deferralSchedulesPage(
    company: string,
    after: DeferralSchedulesAfter | null,
    limit: number,
  ): Promise<readonly StoredDeferralSchedule[]>;
  /** The status of each existing period from `from` to `to` (YYYY-MM, both included). */
  deferralPeriodStatuses(
    company: string,
    from: string,
    to: string,
  ): Promise<ReadonlyMap<string, Period["status"]>>;
  /** §4: every journal of the source's correction tree, from its root down, itself included. */
  journalCorrectionTree(company: string, journalId: string): Promise<readonly string[]>;
  deferralSourceUses(
    company: string,
    journalIds: readonly string[],
    balanceAccount: string,
  ): Promise<readonly DeferralSourceUse[]>;
  deferralPostingByCommand(company: string, commandKey: string): Promise<DeferralPostingRow | null>;
  deferralReversalByCommand(
    company: string,
    commandKey: string,
  ): Promise<DeferralReversalRow | null>;
  insertDeferralSchedule(
    company: string,
    row: DeferralScheduleRow,
    lines: readonly DeferralLineRow[],
  ): Promise<void>;
  insertDeferralPosting(company: string, row: DeferralPostingRow): Promise<void>;
  insertDeferralReversal(company: string, row: DeferralReversalRow): Promise<void>;
}

/** Kept out of MasterDataRepository like the cost posting port (D806). */
export type DeferralScheduleScope = MasterDataRepository & DeferralScheduleRepository;
export interface DeferralScheduleStore {
  read<T>(work: (repository: DeferralScheduleScope) => Promise<T>): Promise<T>;
  write<T>(work: (repository: DeferralScheduleScope) => Promise<T>): Promise<T>;
}
export interface DeferralContext {
  readonly repo: DeferralScheduleScope;
  readonly journals: JournalService;
  readonly tools: JournalTools;
}
