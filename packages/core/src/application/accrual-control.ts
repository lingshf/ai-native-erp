import type { Period } from "@erp/core/domain";

// FG32-B §4 D1209 / D1210: the part of the accruals the journal service and the period flows
// reach. It stays free of `@erp/core/contracts` because MasterDataRepository and the cold-start
// subpaths reach it (D803); its shapes match `PendingAccrual` and `AccrualReversals` there.

/** A pending accrual whose R falls in a month being closed. */
export interface PendingAccrualRow {
  readonly id: string;
  readonly name: string;
  readonly period: string;
  readonly accrualEntryId: string;
  readonly reversalDate: string;
}

/** What opening a month did with the R due in it: posted, or left pending after a failure. */
export interface AccrualReversalTally {
  readonly posted: number;
  readonly pending: number;
}

/**
 * §4 D1209 ① / D1210: what the journal service and the period flows read of the accruals, so
 * this part sits inside MasterDataRepository.
 */
export interface AccrualControlRepository {
  /** The amounts of every pending accrual, less the one whose A is `excludedEntryId`. */
  accrualReserve(company: string, excludedEntryId: string | null): Promise<number>;
  /** The pending accruals whose R is dated in months `from`–`to` (YYYY-MM), oldest R first. */
  pendingAccrualsDue(
    company: string,
    from: string,
    to: string,
    limit: number,
  ): Promise<{ readonly items: readonly PendingAccrualRow[]; readonly count: number }>;
}

/** What the period flows call once a month has opened (injected; null when not wired). */
export type AccrualReversalTrigger = (
  company: string,
  month: string,
) => Promise<AccrualReversalTally>;

/** §4 D1209 ②: one automatic R that did not post; the accrual stays pending. */
export interface AccrualReversalFailure {
  readonly company: string;
  readonly accrualId: string;
  readonly month: string;
  /** A safe reason: the refusal (`conflict:period_closed`, `collision`) or the error's code. */
  readonly reason: string;
}

/** §4 "单笔失败…被记录": where the accruals service records each failed automatic R. */
export type AccrualReversalFailureLog = (failure: AccrualReversalFailure) => void;

/** A period a call opened, with what posting its due R did (absent when nothing was wired). */
export type OpenedPeriod = Period & { readonly accrualReversals?: AccrualReversalTally };

/** §4 D1209 ②: after a month opened, its due R are posted and their tally rides the response. */
export async function withAccrualReversals(
  trigger: AccrualReversalTrigger | null,
  company: string,
  period: Period,
): Promise<OpenedPeriod> {
  if (!trigger || period.status !== "open") return period;
  return { ...period, accrualReversals: await trigger(company, period.month) };
}
