import type { DeferralScheduleFacts } from "./deferral-schedule.ts";

/**
 * FG32-A (§10): what the model is told about one amortization schedule; ai-interpret.ts adds the
 * shared rules, and `deferralScheduleClaimsInstruction` the progress this schedule allows.
 */
export const deferralScheduleInstructions = [
  "Interpret the amortization schedule in `context.schedule` in plain text only. Amounts ending",
  "in `Minor` are integer minor units at scale 2: write them as decimals with two places. First",
  "say the kind (a prepaid expense moved to expense, or deferred revenue moved to revenue), the",
  "method (an even amount each month, or an amount in proportion to each month's days) and the",
  "dates, then the period counts (posted, reversed at least once, with nothing to post), then the",
  "total, the posted amount and the remainder, then the first and last period's amounts, then the",
  "next period to post. Quote figures exactly as given. Never name an account, the schedule or",
  "its source, never invent amounts for the other method, and never suggest posting anything.",
  "When `teaching` is true, end with one paragraph on the principle: the matching principle",
  "spreads one payment over the periods it serves; say in words only how the other method would",
  "spread it differently. About the progress, make only the claims listed at the end of this",
  "instruction.",
].join(" ");

export type DeferralScheduleState = "notStarted" | "inProgress" | "done";

/** §10's three answer states: nothing left to post is done, even with nothing posted. */
export function deferralScheduleState(schedule: DeferralScheduleFacts): DeferralScheduleState {
  if (schedule.nextPeriod === null) return "done";
  return schedule.postedCount === 0 ? "notStarted" : "inProgress";
}

/** The claims this schedule allows, in the answer's order. */
export function deferralScheduleClaimsInstruction(
  { nextPeriod }: DeferralScheduleFacts,
  state: DeferralScheduleState,
): string {
  const claim = {
    notStarted: `No period is posted yet; the first to post is ${nextPeriod}.`,
    inProgress: `Amortization is under way; the next period to post is ${nextPeriod}.`,
    done: "Nothing is left to post: the schedule is fully amortized.",
  }[state];
  return `Claims allowed for this schedule: ${claim}`;
}
