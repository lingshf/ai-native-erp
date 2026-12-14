// FG32-A (§10, D990): `deferralSchedule` ✦ contexts built the way the reader builds them, from a
// schedule's detail — for the demo answer cases and the demo length test. Every sample is a
// schedule the save path accepts (§2's field rules, rule 36), split by the real §5 algorithm and
// posted in period order, a reversal only ever taking back the latest posting (§7).
import {
  type DeferralScheduleInterpretContext,
  deferralScheduleContextOf,
  splitDeferral,
} from "@erp/core/application";
import {
  DEFERRAL_MAX_PERIODS,
  type DeferralPeriodView,
  type DeferralScheduleDetail,
  type DeferralScheduleRequest,
} from "@erp/core/contracts/deferral-schedule";
import { deferralFieldIssues } from "../../../core/src/application/deferral-schedule-validate.ts";

export const MAX_TOTAL = Number.MAX_SAFE_INTEGER;
type Dates = Pick<
  DeferralScheduleRequest,
  "kind" | "method" | "totalMinor" | "startDate" | "endDate"
>;
/** How far posting has gone: the first `posted` amounts, of which `reposted` were reversed once. */
export interface Progress {
  readonly posted: number;
  readonly reposted: number;
  /** The period after the last posted one was posted and reversed, and waits to post again. */
  readonly pendingReversal: boolean;
}
const shared = { teaching: true, language: "zh" } as const;

export const scheduleFields = (dates: Dates): DeferralScheduleRequest => ({
  ...dates,
  name: "Sample",
  balanceAccount: "1230",
  plAccount: "6602",
  sourceJournalId: "00000000-0000-4000-8000-000000000001",
});

/** Rule 36: why the save path would refuse these fields, or null when it would take them. */
export const fieldsIssue = (dates: Dates): string | null =>
  deferralFieldIssues(scheduleFields(dates))[0]?.code ?? null;

function periodStates(amounts: readonly number[], progress: Progress) {
  let due = 0;
  return amounts.map((amount) => {
    if (amount === 0) return { state: "zero" as const, reversed: false };
    const at = due++;
    if (at < progress.posted) return { state: "posted" as const, reversed: at < progress.reposted };
    const waiting = at === progress.posted && progress.pendingReversal;
    return {
      state: waiting ? ("reversedToPost" as const) : ("toPost" as const),
      reversed: waiting,
    };
  });
}

/** The detail the reader returns for these fields at this progress. */
export function scheduleDetail(dates: Dates, progress: Progress): DeferralScheduleDetail {
  const { kind, method, totalMinor, startDate, endDate } = dates;
  if (!kind || !method) throw new TypeError("a saved schedule has its kind and method");
  const slots = splitDeferral(totalMinor, method, startDate, endDate);
  const states = periodStates(
    slots.map((slot) => slot.amountMinor),
    progress,
  );
  const periods: DeferralPeriodView[] = slots.map((slot, index) => {
    const { state, reversed } = states[index] ?? { state: "toPost", reversed: false };
    const entryId = state === "posted" ? `entry-${index}` : null;
    const reversalEntryIds = reversed ? [`reversal-${index}`] : [];
    const { seq, period, days, amountMinor } = slot;
    return { seq, period, days, amountMinor, state, entryId, postCount: 0, reversalEntryIds };
  });
  const postedMinor = periods.reduce(
    (sum, period) => sum + (period.state === "posted" ? period.amountMinor : 0),
    0,
  );
  const next = periods.find((period) => period.state !== "zero" && period.state !== "posted");
  return {
    ...{ id: "schedule", kind, method, name: "Sample", totalMinor, startDate, endDate },
    ...{ periodCount: slots.length, postedMinor, remainingMinor: totalMinor - postedMinor },
    ...{ nextPeriod: next?.period ?? null, sourceStatus: "valid", createdAt: "2026-01-05" },
    ...{ balanceAccount: "1230", plAccount: "6602", sourceJournalId: "source" },
    ...{ periods, comparison: { monthly: [], daily: [] } },
  };
}

export const contextOf = (dates: Dates, progress: Progress): DeferralScheduleInterpretContext =>
  deferralScheduleContextOf(scheduleDetail(dates, progress), shared);

const nothingPosted: Progress = { posted: 0, reposted: 0, pendingReversal: false };
export const allPosted = (reposted = 0): Progress => ({
  posted: DEFERRAL_MAX_PERIODS,
  reposted,
  pendingReversal: false,
});
const quarter: Dates = {
  kind: "prepaid",
  method: "monthly",
  totalMinor: 120_000,
  startDate: "2026-01-01",
  endDate: "2026-03-31",
};
/** §5 用例 1, 1,200.00 over three months, at the given progress. */
export const quarterContext = (progress: Progress = nothingPosted, changes: Partial<Dates> = {}) =>
  contextOf({ ...quarter, ...changes }, progress);

/**
 * The widest schedule the save path accepts in each state: 120 periods from 2000-01-01 to
 * 2009-12-31, the total at MAX, posted halfway (or not at all, or fully) with every posted period
 * reversed once and the next one reversed and waiting.
 */
export function widestDates(method: "monthly" | "daily" = "daily"): Dates {
  const ends = { startDate: "2000-01-01", endDate: "2009-12-31" };
  return { kind: "deferred", method, totalMinor: MAX_TOTAL, ...ends };
}
export const widestContexts = () => [
  contextOf(widestDates(), { posted: 0, reposted: 0, pendingReversal: true }),
  contextOf(widestDates(), { posted: 60, reposted: 60, pendingReversal: true }),
  contextOf(widestDates(), allPosted(DEFERRAL_MAX_PERIODS)),
];

/** A small deterministic generator (a 32-bit LCG), so a failing sample can be named by index. */
function random(seed: number) {
  let state = seed >>> 0;
  return (below: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state % below;
  };
}
type Next = ReturnType<typeof random>;
const pad = (value: number) => String(value).padStart(2, "0");

/** A start day in 2000–2098 and an end day in a month 1–120 months on; totals spread by digits. */
function seededDates(next: Next): Dates {
  const year = 2000 + next(99);
  const month = 1 + next(12);
  const startDate = `${year}-${pad(month)}-${pad(1 + next(28))}`;
  const last = month - 1 + next(DEFERRAL_MAX_PERIODS);
  const endMonth = `${year + Math.floor(last / 12)}-${pad((last % 12) + 1)}`;
  const endDate = `${endMonth}-${pad(endMonth === startDate.slice(0, 7) ? 28 : 1 + next(28))}`;
  const sixteenDigits = BigInt(next(10 ** 8)) * 10n ** 8n + BigInt(next(10 ** 8));
  const totalMinor = Math.min(MAX_TOTAL, Number(sixteenDigits % 10n ** BigInt(1 + next(16))) + 1);
  return {
    kind: next(2) ? "prepaid" : "deferred",
    method: next(2) ? "monthly" : "daily",
    ...{ totalMinor, startDate, endDate },
  };
}

function seededProgress(next: Next, periods: number): Progress {
  const posted = next(periods + 1);
  return { posted, reposted: next(posted + 1), pendingReversal: posted < periods && next(2) === 1 };
}

/** `count` seeded schedules with their index, each with the fields it was built from. */
export function seededSchedules(seed: number, count: number) {
  const next = random(seed);
  return Array.from({ length: count }, (_, index) => {
    const dates = seededDates(next);
    const months = splitDeferral(
      dates.totalMinor,
      dates.method ?? "monthly",
      dates.startDate,
      dates.endDate,
    );
    return { index, dates, context: contextOf(dates, seededProgress(next, months.length)) };
  });
}
