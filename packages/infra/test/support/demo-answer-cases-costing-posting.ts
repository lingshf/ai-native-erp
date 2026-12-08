import type { CostingPostingContext, JournalEntryContext } from "@erp/core/application";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";
import { ledgerAnswerCases } from "./demo-answer-cases-ledger.ts";

// GL-COST-01 (D1051, D990): the widest journalEntry context a JOBCOST journal can have (a normal
// journal of at most six lines, two shown, and one reversal in its chain), and the
// `costingPosting` scope's demo contexts — §9 cases 1 and 2 for the
// under- and over-applied branches, a zero difference, and the widest amounts and job count the
// preview accepts. Every amount is a hand constant.
const line = (side: "debit" | "credit", amount: string, category: string) => ({
  side,
  amount,
  category,
});
const ma15: CostingPostingContext = {
  scope: "costingPosting",
  teaching: true,
  language: "zh",
  currency: "CNY",
  sourceType: "jobCosting",
  period: "2026-11",
  jobCount: 3,
  amounts: {
    directMaterials: "80000.00",
    directLabour: "41000.00",
    appliedOverhead: "61500.00",
    actualOverhead: "63500.00",
    overheadDifference: "2000.00",
    differenceEffect: "under",
    workInProcess: "42000.00",
    finishedGoods: "40500.00",
    costOfGoodsSold: "100000.00",
    adjustedCostOfGoodsSold: "102000.00",
  },
  lines: [
    line("debit", "42000.00", "ASSET"),
    line("debit", "40500.00", "ASSET"),
    line("debit", "102000.00", "EXPENSE"),
    line("credit", "80000.00", "ASSET"),
    line("credit", "41000.00", "LIABILITY"),
    line("credit", "63500.00", "EXPENSE"),
  ],
};
const overApplied: CostingPostingContext = {
  ...ma15,
  jobCount: 2,
  amounts: {
    directMaterials: "300.00",
    directLabour: "150.00",
    appliedOverhead: "300.00",
    actualOverhead: "240.00",
    overheadDifference: "60.00",
    differenceEffect: "over",
    workInProcess: "250.00",
    finishedGoods: "500.00",
    costOfGoodsSold: "0.00",
    adjustedCostOfGoodsSold: "-60.00",
  },
  lines: [
    line("debit", "250.00", "ASSET"),
    line("debit", "500.00", "ASSET"),
    line("credit", "60.00", "EXPENSE"),
    line("credit", "300.00", "ASSET"),
    line("credit", "150.00", "LIABILITY"),
    line("credit", "240.00", "EXPENSE"),
  ],
};
const zero: CostingPostingContext = {
  ...ma15,
  amounts: {
    ...ma15.amounts,
    actualOverhead: "61500.00",
    overheadDifference: "0.00",
    differenceEffect: "zero",
    adjustedCostOfGoodsSold: "100000.00",
  },
  lines: ma15.lines.map((each, index) =>
    index === 2
      ? line("debit", "100000.00", "EXPENSE")
      : index === 5
        ? line("credit", "61500.00", "EXPENSE")
        : each,
  ),
};
const WIDE = "-999999999999999.99";
const widest: CostingPostingContext = {
  ...ma15,
  jobCount: 9999,
  amounts: {
    ...Object.fromEntries(Object.keys(ma15.amounts).map((key) => [key, WIDE])),
    differenceEffect: "over",
  } as CostingPostingContext["amounts"],
  lines: ma15.lines.map((each) => ({ ...each, amount: WIDE, category: "LIABILITY" })),
};

export const costingPostingContexts = { ma15, overApplied, zero, widest } as const;

const widestJournal = ledgerAnswerCases.find(({ name }) => name === "journalEntry widest")
  ?.context as JournalEntryContext;
export const jobcostJournalContext: JournalEntryContext = {
  ...widestJournal,
  entry: { ...widestJournal.entry, kind: "normal", module: "JOBCOST", lineCount: 6 },
  omittedAccounts: 4,
  chain: widestJournal.chain.slice(0, 1),
  chainTotal: 1,
};

export const costingPostingAnswerCases: readonly AnswerCase[] = [
  ...Object.entries(costingPostingContexts).map(([name, context]) => ({
    name: `GL-COST-01 ${name}`,
    context,
  })),
  { name: "GL-COST-01 journalEntry widest JOBCOST", context: jobcostJournalContext },
];
