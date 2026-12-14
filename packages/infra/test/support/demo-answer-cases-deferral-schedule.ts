import type { AnswerCase } from "./demo-answer-cases-calculators.ts";
import { allPosted, quarterContext, widestContexts } from "./deferral-schedule-contexts.ts";

// FG32-A (§10, D990): `deferralSchedule` demo contexts — one per answer state, a daily schedule
// with a reversed period waiting, and the widest schedule in each state.
export const deferralScheduleAnswerCases: readonly AnswerCase[] = [
  { name: "deferral schedule not started", context: quarterContext() },
  {
    name: "deferral schedule in progress",
    context: quarterContext({ posted: 1, reposted: 0, pendingReversal: false }),
  },
  { name: "deferral schedule fully amortized", context: quarterContext(allPosted()) },
  {
    name: "deferral schedule daily, a reversed period waiting",
    context: quarterContext({ posted: 1, reposted: 1, pendingReversal: true }, { method: "daily" }),
  },
  ...widestContexts().map((context, index) => ({
    name: `deferral schedule at its widest, state ${index + 1}`,
    context,
  })),
];
