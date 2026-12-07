import type { AiInterpretContext } from "@erp/core/application";
import { ratioKeys } from "@erp/core/contracts/financial-ratios";
import { formatMinor, reportGroups } from "@erp/core/domain";
import { textbookCatalogue } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";
import { longName } from "./demo-answer-widest.ts";

// AI-LEN-01 (D990): the ledger scopes' cases for the demo answer length guard — a representative
// context and the widest one the readers can build: the registry's row limits, 80-character names
// (checkedName), 10-digit codes and amounts at ±Number.MAX_SAFE_INTEGER minor units.
const max = Number.MAX_SAFE_INTEGER;
/** The widest amount string a reader formats from one safe-integer minor amount, and a difference of two. */
export const widestAmount = formatMinor(-max, 2);
export const widestDifference = `-${(2n * BigInt(max)).toString().replace(/(\d\d)$/u, ".$1")}`;
/** The registry's row limits (ai-interpret registry `maxRows`). */
export const maxRows = { budget: 200, segment: 50 } as const;
/** Working capital has at most one change per balance-sheet report group (cash-flow-indirect.ts). */
const balanceSheetGroups = [
  ...reportGroups.ASSET,
  ...reportGroups.LIABILITY,
  ...reportGroups.EQUITY,
];
const code = (at: number) => String(1_000_000_000 + at);
const base = { teaching: true, language: "zh" } as const;

/** `shown` is every ratio's display string; the contract allows 40 characters (financial-ratios-context.ts). */
function statementsCase(name: string, scale: number, minor: number, shown: string): AnswerCase {
  const flow = { inflow: 0, outflow: minor };
  const ratio = { status: "value", numerator: shown, denominator: shown, display: shown } as const;
  return {
    name,
    context: {
      ...base,
      scope: "statements",
      company: { code: "C001", name: longName(0), currency: "CNY", scale },
      month: "2026-01",
      previousMonth: "2025-12",
      stage: "adjusted",
      groups: [],
      profit: { month: -minor, previousMonth: minor },
      cashFlow: {
        operating: flow,
        investing: flow,
        financing: flow,
        unclassifiedCount: max,
        indirect: {
          basisStage: "adjusted",
          netIncome: -minor,
          nonOperatingPnl: minor,
          nonCashAdjustments: -minor,
          workingCapital: balanceSheetGroups.map((reportGroup) => ({
            reportGroup,
            change: -minor,
          })),
          operating: -minor,
          directOperating: -minor,
          difference: -minor,
        },
      },
      ratios: {
        ...Object.fromEntries(ratioKeys.map((key) => [key, ratio])),
        dupont: {
          status: "value",
          netMargin: shown,
          assetTurnover: shown,
          equityMultiplier: shown,
          product: shown,
        },
      } as never,
    },
  };
}

type BudgetFigures = { amount: string; variance: string; rate: string };
function budgetCase(
  name: string,
  rows: number,
  { amount, variance, rate }: BudgetFigures,
): AnswerCase {
  const row = (at: number) => ({
    code: code(at),
    name: longName(at % 50),
    budget: amount,
    actual: amount,
    variance,
    rate,
    verdict: "unfavourable" as const,
  });
  return {
    name,
    context: { ...base, scope: "budget", rows: Array.from({ length: rows }, (_, at) => row(at)) },
  };
}

function segmentCase(name: string, columns: number, amount: string): AnswerCase {
  const income = { revenue: amount, expense: amount, profit: amount };
  return {
    name,
    context: {
      ...base,
      scope: "segment",
      month: "2026-01",
      dimension: { code: "DEPT", name: longName(0) },
      columns: Array.from({ length: columns }, (_, at) => ({
        code: code(at),
        name: longName(at % 50),
        active: true,
        ...income,
      })),
      unassigned: income,
    },
  };
}

const scenarioCases = textbookCatalogue.map(
  (sample): AnswerCase => ({
    name: sample.id,
    context: {
      ...base,
      scope: "scenario",
      sample: sample.id,
      month: "2026-01",
      steps: sample.steps.map(({ id, description }) => ({ id, description })),
      figures: sample.figures.map(({ key, value }) => ({ key, value })),
      trial: { stage: "adjusted", debit: widestAmount, credit: widestAmount },
    },
  }),
);

// AI-14 (D981): the longest journalEntry answer the contract allows: two 80-character contra
// accounts (checkedName's maximum) at the largest posted total, an adjusting reversal, 1,960
// omitted accounts and a long chain.
function journalEntryCase(): AnswerCase {
  const amount = formatMinor(max, 2);
  const account = (accountCode: string, normalSide: "DEBIT" | "CREDIT") => ({
    code: accountCode,
    name: "W".repeat(80),
    category: "ASSET" as const,
    normalSide,
    contraOf: "9999999999",
    debit: normalSide === "DEBIT" ? amount : "0.00",
    credit: normalSide === "CREDIT" ? amount : "0.00",
  });
  const context: AiInterpretContext = {
    ...base,
    scope: "journalEntry",
    currency: "CNY",
    entry: {
      date: "2026-01-31",
      kind: "adjusting",
      role: "reversal",
      module: null,
      debit: amount,
      credit: amount,
      lineCount: 2000,
    },
    accounts: [account("1999999999", "DEBIT"), account("2999999999", "CREDIT")],
    omittedAccounts: 1960,
    chain: Array.from({ length: 10 }, () => ({
      operation: "replace" as const,
      date: "2026-12-31",
    })),
    chainTotal: 1999,
    hasBusinessEvent: true,
  };
  return { name: "journalEntry widest", context };
}

export const ledgerAnswerCases: readonly AnswerCase[] = [
  statementsCase("statements", 2, 1_234_567, "1.50"),
  statementsCase("statements widest, scale 0", 0, max, "9".repeat(40)),
  statementsCase("statements widest, scale 4", 4, max, "9".repeat(40)),
  ...scenarioCases,
  {
    name: "insight",
    context: { ...base, scope: "insight", month: "2026-01", category: "fxExposure", count: max },
  },
  budgetCase("budget", 3, { amount: "1200.00", variance: "-100.00", rate: "-8.33" }),
  budgetCase("budget widest", maxRows.budget, {
    amount: widestAmount,
    variance: widestDifference,
    rate: `-${max}00.00`,
  }),
  segmentCase("segment", 3, "-1200.00"),
  segmentCase("segment widest", maxRows.segment, widestAmount),
  journalEntryCase(),
];
