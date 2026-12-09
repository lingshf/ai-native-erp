import type { BusinessEventContext } from "@erp/core/application";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-26 (D1092, D990): `businessEvent` demo contexts — a posted cash receipt chosen over other
// candidates, the counterexamples of the §4 claim list, and the widest context the reader can
// build (two matches of nine candidates, two journals, longest names, largest amounts).
const account = (code: string, name: string, category: "ASSET" | "REVENUE") => ({
  code,
  name,
  category,
  normalSide: category === "ASSET" ? ("DEBIT" as const) : ("CREDIT" as const),
});
const line = (code: string, name: string, debit: string, credit: string) => ({
  ...account(code, name, code < "4000" ? "ASSET" : "REVENUE"),
  debit,
  credit,
});

const posted: BusinessEventContext = {
  scope: "businessEvent",
  teaching: true,
  language: "zh",
  operation: "cash_service",
  status: "posted",
  date: "2026-01-15",
  direction: "receive",
  currency: "CNY",
  amount: "1000.00",
  matches: [
    {
      meaning: "cash",
      ruleRevision: 2,
      account: account("1000", "现金", "ASSET"),
      candidates: [
        { objectScope: "all", partyScope: "all", count: 1 },
        { objectScope: "exact", partyScope: "exact", count: 1 },
      ],
      chosen: { objectScope: "exact", partyScope: "exact" },
    },
    {
      meaning: "offset",
      ruleRevision: 1,
      account: account("4000", "服务收入", "REVENUE"),
      candidates: [{ objectScope: "group", partyScope: "all", count: 1 }],
      chosen: { objectScope: "group", partyScope: "all" },
    },
  ],
  journals: [
    {
      role: "normal",
      accounts: [
        line("1000", "现金", "1000.00", "0.00"),
        line("4000", "服务收入", "0.00", "1000.00"),
      ],
      omittedAccounts: 0,
      debit: "1000.00",
      credit: "1000.00",
    },
  ],
  postedJournalCount: 1,
  hasGl: true,
};

/** One general candidate and no party: no "more specific", no "exact", no "party". */
const general: BusinessEventContext = {
  ...posted,
  matches: [
    {
      ...posted.matches[0],
      candidates: [{ objectScope: "all", partyScope: "all", count: 1 }],
      chosen: { objectScope: "all", partyScope: "all" },
    },
  ],
};

/** An event with neither cash fields nor posted journals; each variant adds its own keys. */
const noGl: BusinessEventContext = {
  scope: "businessEvent",
  teaching: true,
  language: "zh",
  operation: "statistics",
  status: "recorded",
  date: "2026-01-15",
  matches: [],
  journals: [],
  postedJournalCount: 0,
  hasGl: false,
};
/** Planned business and reversal entries still in the transfer queue: nothing is posted. */
const unposted = (status: "pending" | "failed" | "withdrawn"): BusinessEventContext => ({
  ...noGl,
  operation: "journal",
  status,
  journals: [posted.journals[0], { ...posted.journals[0], role: "reversal" }],
});
const statistics: BusinessEventContext = { ...noGl, statistics: { quantity: "1.250000" } };
const clearing: BusinessEventContext = {
  ...noGl,
  operation: "clearing.match",
  clearingLineCount: 2,
};

const big = "90071992547409.91";
const long = "长".repeat(80);
const widestMatch = {
  ...posted.matches[0],
  ruleRevision: Number.MAX_SAFE_INTEGER,
  account: account("9999", long, "ASSET"),
  candidates: Array.from({ length: 9 }, () => ({
    objectScope: "group" as const,
    partyScope: "group" as const,
    count: 5000,
  })),
  chosen: { objectScope: "group" as const, partyScope: "group" as const },
};
const widestJournal = {
  role: "reversal" as const,
  accounts: [line("9999", long, big, big)],
  omittedAccounts: 39,
  debit: big,
  credit: big,
};
const widest: BusinessEventContext = {
  ...posted,
  status: "cancelled",
  amount: big,
  matches: [widestMatch, { ...widestMatch, meaning: "offset" }],
  journals: [widestJournal, widestJournal],
  postedJournalCount: 2,
};

export const businessEventContexts = {
  posted,
  general,
  pending: unposted("pending"),
  failed: unposted("failed"),
  withdrawn: unposted("withdrawn"),
  statistics,
  clearing,
  widest,
};

export const businessEventAnswerCases: readonly AnswerCase[] = Object.entries(
  businessEventContexts,
).map(([name, context]) => ({ name: `AI-26 ${name}`, context }));
