import { fixed } from "./exact-decimal.ts";
import type { ExactConsolidationElimination } from "./consolidation-elimination-calc.ts";

// FAMA-31 (D1046): FA-13's shown layer, the result JSON of the page, the HTTP route and the
// interpret context. Amounts are two-place strings of the exact layer's cents; keys and their order
// are D1046's.

export const consolidationAccounts = [
  "investment",
  "investmentIncome",
  "subsidiaryEquity",
  "goodwill",
  "nci",
  "nciIncome",
  "distributions",
  "retainedEarnings",
  "revenue",
  "costOfSales",
  "inventory",
] as const;
export type ConsolidationAccount = (typeof consolidationAccounts)[number];
export const consolidationSteps = [
  "equityAdjustment",
  "dividendAdjustment",
  "investmentElimination",
  "incomeElimination",
  "intraSales",
  "unrealizedProfit",
] as const;
export type ConsolidationStep = (typeof consolidationSteps)[number];
export type ConsolidationSide = "debit" | "credit";
/** One line of an entry; the amount is always above zero, a negative one moves to the other side. */
export interface ConsolidationLine {
  readonly side: ConsolidationSide;
  readonly account: ConsolidationAccount;
  readonly amount: string;
}
export interface ConsolidationEntry {
  readonly step: ConsolidationStep;
  readonly lines: readonly ConsolidationLine[];
}
export interface ConsolidationEliminationFigures {
  readonly status: "ok";
  readonly shareOfNetAssets: string;
  readonly goodwill: string;
  readonly nciAtAcquisition: string;
  readonly incomeShare: string;
  readonly dividendShare: string;
  readonly adjustedInvestment: string;
  readonly costMethodIncome: string;
  readonly subsidiaryEndingEquity: string;
  readonly nciEnding: string;
  readonly nciIncome: string;
  readonly unrealizedProfit: string;
  readonly consolidatedNetIncome: string;
  readonly attributableToParent: string;
  readonly entries: readonly ConsolidationEntry[];
}

/** Cents as a two-place amount: -1234n → "-12.34"; zero never shows a minus sign. */
export const money = (cents: bigint) => fixed(cents, 2);

type PlannedLine = readonly [ConsolidationSide, ConsolidationAccount, bigint];
const opposite = { debit: "credit", credit: "debit" } as const;

/** One entry's lines: zero left out, a negative amount on the other side, debits before credits. */
function entryLines(planned: readonly PlannedLine[]): ConsolidationLine[] {
  const lines = planned
    .filter(([, , amount]) => amount !== 0n)
    .map(
      ([side, account, amount]): ConsolidationLine =>
        amount > 0n
          ? { side, account, amount: money(amount) }
          : { side: opposite[side], account, amount: money(-amount) },
    );
  return [
    ...lines.filter(({ side }) => side === "debit"),
    ...lines.filter(({ side }) => side === "credit"),
  ];
}

/** The subsidiary's year and the intra-group sale as entered, in cents. */
export interface ConsolidationTotals {
  readonly netIncome: bigint;
  readonly dividends: bigint;
  readonly intraSales: bigint;
}

/** The six planned entries of D1046, before zero lines are dropped. */
function plannedEntries(
  x: ExactConsolidationElimination,
  { netIncome, dividends, intraSales }: ConsolidationTotals,
): readonly (readonly [ConsolidationStep, readonly PlannedLine[]])[] {
  return [
    [
      "equityAdjustment",
      [
        ["debit", "investment", x.incomeShare],
        ["credit", "investmentIncome", x.incomeShare],
      ],
    ],
    [
      "dividendAdjustment",
      [
        ["debit", "investmentIncome", x.dividendShare],
        ["credit", "investment", x.dividendShare],
      ],
    ],
    [
      "investmentElimination",
      [
        ["debit", "subsidiaryEquity", x.subsidiaryEndingEquity],
        ["debit", "goodwill", x.goodwill],
        ["credit", "investment", x.adjustedInvestment],
        ["credit", "nci", x.nciEnding],
      ],
    ],
    [
      "incomeElimination",
      [
        ["debit", "investmentIncome", x.incomeShare],
        ["debit", "nciIncome", x.nciIncome],
        ["credit", "distributions", dividends],
        ["credit", "retainedEarnings", netIncome - dividends],
      ],
    ],
    [
      "intraSales",
      [
        ["debit", "revenue", intraSales],
        ["credit", "costOfSales", intraSales],
      ],
    ],
    [
      "unrealizedProfit",
      [
        ["debit", "costOfSales", x.unrealizedProfit],
        ["credit", "inventory", x.unrealizedProfit],
      ],
    ],
  ];
}

/** The entries in order; an entry whose every line is zero is left out. */
export function consolidationEntries(
  exact: ExactConsolidationElimination,
  totals: ConsolidationTotals,
): ConsolidationEntry[] {
  return plannedEntries(exact, totals)
    .map(([step, planned]) => ({ step, lines: entryLines(planned) }))
    .filter(({ lines }) => lines.length > 0);
}

/** The shown figures of exact ones that meet every whole-set rule. */
export function consolidationShown(
  exact: ExactConsolidationElimination,
  totals: ConsolidationTotals,
): ConsolidationEliminationFigures {
  return {
    status: "ok",
    shareOfNetAssets: money(exact.shareOfNetAssets),
    goodwill: money(exact.goodwill),
    nciAtAcquisition: money(exact.nciAtAcquisition),
    incomeShare: money(exact.incomeShare),
    dividendShare: money(exact.dividendShare),
    adjustedInvestment: money(exact.adjustedInvestment),
    costMethodIncome: money(exact.costMethodIncome),
    subsidiaryEndingEquity: money(exact.subsidiaryEndingEquity),
    nciEnding: money(exact.nciEnding),
    nciIncome: money(exact.nciIncome),
    unrealizedProfit: money(exact.unrealizedProfit),
    consolidatedNetIncome: money(exact.consolidatedNetIncome),
    attributableToParent: money(exact.attributableToParent),
    entries: consolidationEntries(exact, totals),
  };
}
