import type { CostingPostingContext, JournalEntryContext } from "@erp/core/application";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";
import { ledgerAnswerCases } from "./demo-answer-cases-ledger.ts";

// GL-COST-01 (D1051, D990): the widest journalEntry context a JOBCOST journal can have (a normal
// journal of at most six lines, two shown, and one reversal in its chain), and the
// `costingPosting` scope's demo contexts — §9 cases 1 and 2 for the
// under- and over-applied branches, a zero difference, and the widest amounts and job count the
// preview accepts. Every amount is a hand constant.
type JobContext = Extract<CostingPostingContext, { sourceType: "jobCosting" }>;
type ProcessContext = Extract<CostingPostingContext, { sourceType: "processCosting" }>;
type ActivityContext = Extract<CostingPostingContext, { sourceType: "activityCosting" }>;
const line = (side: "debit" | "credit", amount: string, category: string) => ({
  side,
  amount,
  category,
});
const ma15: JobContext = {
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
const overApplied: JobContext = {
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
const zero: JobContext = {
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
const widest: JobContext = {
  ...ma15,
  jobCount: 9999,
  amounts: {
    ...Object.fromEntries(Object.keys(ma15.amounts).map((key) => [key, WIDE])),
    differenceEffect: "over",
  } as JobContext["amounts"],
  lines: ma15.lines.map((each) => ({ ...each, amount: WIDE, category: "LIABILITY" })),
};

export const costingPostingContexts = { ma15, overApplied, zero, widest } as const;

// GL-COST-02 (D1057 §7, §9): the work in process line's three states — debited (case 1, MA-8
// weighted average), credited (case 4) and absent with a rounding of -0.01 (case 8) — and the widest
// process context: every amount at the bound, the longer method name, a credited work in process
// line (two amounts quoted) and a rounding sentence.
const ma8: ProcessContext = {
  scope: "costingPosting",
  teaching: true,
  language: "zh",
  currency: "CNY",
  sourceType: "processCosting",
  period: "2026-11",
  method: "weightedAverage",
  amounts: {
    openingWip: "5480.00",
    currentMaterials: "26000.00",
    currentConversion: "23000.00",
    totalCost: "54480.00",
    completed: "44100.00",
    endingWip: "10380.00",
    postedEndingWip: "10380.00",
    roundingAdjustment: "0.00",
  },
  lines: [
    line("debit", "44100.00", "ASSET"),
    line("debit", "4900.00", "ASSET"),
    line("credit", "26000.00", "ASSET"),
    line("credit", "23000.00", "LIABILITY"),
  ],
};
const wipCredited: ProcessContext = {
  ...ma8,
  method: "fifo",
  amounts: {
    openingWip: "5480.00",
    currentMaterials: "2600.00",
    currentConversion: "2300.00",
    totalCost: "10380.00",
    completed: "10380.00",
    endingWip: "0.00",
    postedEndingWip: "0.00",
    roundingAdjustment: "0.00",
  },
  lines: [
    line("debit", "10380.00", "ASSET"),
    line("credit", "5480.00", "ASSET"),
    line("credit", "2600.00", "ASSET"),
    line("credit", "2300.00", "LIABILITY"),
  ],
};
const noWipLine: ProcessContext = {
  ...ma8,
  amounts: {
    openingWip: "0.00",
    currentMaterials: "0.01",
    currentConversion: "0.00",
    totalCost: "0.01",
    completed: "0.01",
    endingWip: "0.01",
    postedEndingWip: "0.00",
    roundingAdjustment: "-0.01",
  },
  lines: [line("debit", "0.01", "ASSET"), line("credit", "0.01", "ASSET")],
};
const processWidest: ProcessContext = {
  ...ma8,
  amounts: {
    ...(Object.fromEntries(Object.keys(ma8.amounts).map((key) => [key, WIDE])) as Record<
      keyof ProcessContext["amounts"],
      string
    >),
    openingWip: "-999999999999999.98",
  },
  lines: ma8.lines.map((each) => ({ ...each, amount: WIDE, category: "LIABILITY" })),
};

export const processCostingPostingContexts = {
  ma8,
  wipCredited,
  noWipLine,
  processWidest,
} as const;

// GL-COST-03 (D1060 §7, §9): the rounding sentence's two states — MA-7 sample S (case 1, three
// pools, rounding 0.00) and case 6 (rounding -0.05) — and the widest activity context: eleven lines,
// every amount at the bound and a rounding sentence.
const ma7: ActivityContext = {
  scope: "costingPosting",
  teaching: true,
  language: "zh",
  currency: "CNY",
  sourceType: "activityCosting",
  period: "2026-11",
  amounts: { totalCost: "100000.00", allocatedShown: "100000.00", roundingAdjustment: "0.00" },
  lines: [
    line("debit", "100000.00", "ASSET"),
    line("credit", "30000.00", "EXPENSE"),
    line("credit", "20000.00", "EXPENSE"),
    line("credit", "50000.00", "EXPENSE"),
  ],
};
const activityRounding: ActivityContext = {
  ...ma7,
  amounts: { totalCost: "0.05", allocatedShown: "0.10", roundingAdjustment: "-0.05" },
  lines: [line("debit", "0.05", "ASSET"), line("credit", "0.05", "EXPENSE")],
};
const activityWidest: ActivityContext = {
  ...ma7,
  amounts: { totalCost: WIDE, allocatedShown: WIDE, roundingAdjustment: "-0.05" },
  lines: Array.from({ length: 11 }, (_, index) =>
    line(index === 0 ? "debit" : "credit", WIDE, "LIABILITY"),
  ),
};

export const activityCostingPostingContexts = { ma7, activityRounding, activityWidest } as const;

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
  ...Object.entries(processCostingPostingContexts).map(([name, context]) => ({
    name: `GL-COST-02 ${name}`,
    context,
  })),
  {
    name: "GL-COST-02 journalEntry widest PROCCOST",
    context: {
      ...jobcostJournalContext,
      entry: { ...jobcostJournalContext.entry, module: "PROCCOST" },
    },
  },
  ...Object.entries(activityCostingPostingContexts).map(([name, context]) => ({
    name: `GL-COST-03 ${name}`,
    context,
  })),
  {
    name: "GL-COST-03 journalEntry widest ABCCOST",
    context: {
      ...jobcostJournalContext,
      entry: { ...jobcostJournalContext.entry, module: "ABCCOST" },
    },
  },
];
