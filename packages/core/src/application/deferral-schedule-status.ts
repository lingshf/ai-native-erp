import type {
  DeferralComparison,
  DeferralPeriodState,
  DeferralPeriodView,
  DeferralScheduleDetail,
  DeferralScheduleSummary,
} from "@erp/core/contracts/deferral-schedule";
import type { Period } from "@erp/core/domain";
import type {
  DeferralLineRow,
  StoredDeferralPosting,
  StoredDeferralSchedule,
} from "./deferral-schedule-repository.ts";
import { deferralMonths, splitDeferral } from "./deferral-split.ts";

// FG32-A §9 (D1197, rule 30): "fully amortized", "next period YYYY-MM" and "period not open" all
// come from `scheduleStatus`, the one place that judges a schedule's periods.

export type DeferralPeriodStatuses = ReadonlyMap<string, Period["status"]>;
export interface DeferralLineStatus {
  readonly line: DeferralLineRow;
  readonly state: DeferralPeriodState;
  readonly postings: readonly StoredDeferralPosting[];
  /** The posting not yet reversed, if any. */
  readonly standing: StoredDeferralPosting | null;
}
export interface DeferralScheduleStatus {
  readonly lines: readonly DeferralLineStatus[];
  readonly postedMinor: number;
  readonly remainingMinor: number;
  /** The earliest period with an amount still to post. */
  readonly nextPeriod: string | null;
  readonly finished: boolean;
}

function lineState(
  line: DeferralLineRow,
  postings: readonly StoredDeferralPosting[],
  status: Period["status"] | undefined,
): DeferralPeriodState {
  if (line.amountMinor === 0) return "zero";
  if (postings.some((posting) => posting.reversal === null)) return "posted";
  if (status === undefined) return "notDue";
  if (status !== "open") return "periodNotOpen";
  return postings.length > 0 ? "reversedToPost" : "toPost";
}

function lineStatus(
  schedule: StoredDeferralSchedule,
  line: DeferralLineRow,
  statuses: DeferralPeriodStatuses,
): DeferralLineStatus {
  const postings = schedule.postings.filter((posting) => posting.period === line.period);
  const standing = postings.find((posting) => posting.reversal === null) ?? null;
  return { line, postings, standing, state: lineState(line, postings, statuses.get(line.period)) };
}

/** Every period's state, the posted total and the next period to post. */
export function scheduleStatus(
  schedule: StoredDeferralSchedule,
  statuses: DeferralPeriodStatuses,
): DeferralScheduleStatus {
  const lines = schedule.lines.map((line) => lineStatus(schedule, line, statuses));
  const postedMinor = lines.reduce(
    (total, status) => total + (status.standing ? status.line.amountMinor : 0),
    0,
  );
  const open = lines.find((status) => status.state !== "zero" && status.state !== "posted");
  return {
    lines,
    postedMinor,
    remainingMinor: schedule.totalMinor - postedMinor,
    nextPeriod: open?.line.period ?? null,
    finished: open === undefined,
  };
}

/** §11 teaching: the same total split both ways (read-only, §5). */
export function deferralComparison(
  totalMinor: number,
  startDate: string,
  endDate: string,
): DeferralComparison {
  const amounts = (method: "monthly" | "daily") =>
    splitDeferral(totalMinor, method, startDate, endDate).map((slot) => slot.amountMinor);
  return { monthly: amounts("monthly"), daily: amounts("daily") };
}

export function deferralSummary(
  schedule: StoredDeferralSchedule,
  status: DeferralScheduleStatus,
): DeferralScheduleSummary {
  const { id, kind, method, name, totalMinor, startDate, endDate, periodCount, createdAt } =
    schedule;
  return {
    ...{ id, kind, method, name, totalMinor, startDate, endDate, periodCount, createdAt },
    postedMinor: status.postedMinor,
    remainingMinor: status.remainingMinor,
    nextPeriod: status.nextPeriod,
    sourceStatus: schedule.sourceReversed ? "reversed" : "valid",
  };
}

function periodView(status: DeferralLineStatus, days: number): DeferralPeriodView {
  const { seq, period, amountMinor } = status.line;
  const reversals = status.postings.flatMap((posting) =>
    posting.reversal ? [posting.reversal.reversalEntryId] : [],
  );
  return {
    ...{ seq, period, days, amountMinor, state: status.state },
    entryId: status.standing?.entryId ?? null,
    postCount: status.postings.length,
    reversalEntryIds: reversals,
  };
}

export function deferralDetail(
  schedule: StoredDeferralSchedule,
  status: DeferralScheduleStatus,
): DeferralScheduleDetail {
  const days = deferralMonths(schedule.startDate, schedule.endDate).map((month) => month.days);
  const { balanceAccount, plAccount, sourceJournalId } = schedule;
  return {
    ...deferralSummary(schedule, status),
    ...{ balanceAccount, plAccount, sourceJournalId },
    periods: status.lines.map((line, index) => periodView(line, days[index] ?? 0)),
    comparison: deferralComparison(schedule.totalMinor, schedule.startDate, schedule.endDate),
  };
}
