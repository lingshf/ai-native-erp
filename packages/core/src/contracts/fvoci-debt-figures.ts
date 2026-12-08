import type {
  DebtInvestmentAccount,
  DebtInvestmentEntry,
  DebtInvestmentFigures,
  DebtInvestmentRefusal,
  DebtScheduleRow,
} from "./debt-investment.ts";
import { hundredths, money } from "./debt-investment.ts";

// FAMA-34 (D1059): FA-16's shown layer, built on FIN-1's shown figures for periods 1..d. Each
// period's accumulated OCI is its fair value minus its amortised cost and its change the difference
// from the period before; at disposal the bond is first revalued to the price, then derecognised,
// and the accumulated OCI is reclassified to investment income. All arithmetic is in whole cents.

export const fvociDebtAccounts = [
  "fvociDebtCost",
  "fvociDebtAdjustment",
  "fvociDebtFairValueChange",
  "interestReceivable",
  "investmentIncome",
  "bank",
  "otherComprehensiveIncome",
] as const;
export type FvociDebtAccount = (typeof fvociDebtAccounts)[number];
export const fvociDebtSteps = [
  "initialRecognition",
  "firstInterest",
  "firstCoupon",
  "firstFairValueChange",
  "disposalFairValueChange",
  "disposal",
  "ociReclassification",
] as const;
export type FvociDebtStep = (typeof fvociDebtSteps)[number];

export interface FvociDebtLine {
  readonly side: "debit" | "credit";
  readonly account: FvociDebtAccount;
  readonly amount: string;
}
/** One preview entry; its lines balance and each amount is above zero. */
export interface FvociDebtEntry {
  readonly step: FvociDebtStep;
  readonly lines: readonly FvociDebtLine[];
}
/** FIN-1's six keys of the period, then its fair value, the change and the accumulated OCI. */
export interface FvociDebtRow extends DebtScheduleRow {
  readonly fairValue: string;
  readonly fairValueChange: string;
  readonly accumulatedOci: string;
}
/** The sale at the end of period d: carrying amount = price; reclassified = total gain. */
export interface FvociDebtDisposal {
  readonly period: number;
  readonly price: string;
  readonly amortisedCost: string;
  readonly carryingAmount: string;
  readonly ociReclassified: string;
  readonly totalGain: string;
}
interface FvociDebtHead {
  readonly status: "ok";
  readonly initialAmount: string;
  readonly interestAdjustment: string;
  readonly couponCash: string;
  readonly effectiveRatePercent: string;
  readonly totalInterestIncome: string;
  readonly scheduleRows: number;
}
/** The full result: the page shows rows 1..d. */
export interface FvociDebtFigures extends FvociDebtHead {
  readonly schedule: readonly FvociDebtRow[];
  readonly disposal: FvociDebtDisposal;
  readonly entries: readonly FvociDebtEntry[];
}
/** The interpret context's `result` when `ok`: rows 1, 2 and d only. */
export interface FvociDebtExcerpt extends FvociDebtHead {
  readonly scheduleExcerpt: readonly FvociDebtRow[];
  readonly disposal: FvociDebtDisposal;
  readonly entries: readonly FvociDebtEntry[];
}
export type FvociDebtContextResult = FvociDebtExcerpt | DebtInvestmentRefusal;

interface DisposalInputs {
  readonly disposalPeriod: string;
  readonly fairValues: readonly string[];
  readonly disposalPrice: string;
}
/** One period in cents: amortised cost (closing), fair value and accumulated OCI. */
interface RowCents {
  readonly amortisedCost: bigint;
  readonly fairValue: bigint;
  readonly accumulatedOci: bigint;
  readonly change: bigint;
}

/** Periods 1..d in cents; the last fair value is the sale price (revalue first, then derecognise). */
function periodCents(rows: readonly DebtScheduleRow[], inputs: DisposalInputs): RowCents[] {
  const prices = [...inputs.fairValues, inputs.disposalPrice];
  let previous = 0n;
  return rows.map((row, index) => {
    const amortisedCost = hundredths(row.closing);
    const fairValue = hundredths(prices[index] as string);
    const accumulatedOci = fairValue - amortisedCost;
    const change = accumulatedOci - previous;
    previous = accumulatedOci;
    return { amortisedCost, fairValue, accumulatedOci, change };
  });
}

type PlannedLine = readonly [FvociDebtLine["side"], FvociDebtAccount, bigint];
const positive = (amount: bigint) => (amount > 0n ? amount : 0n);

/** An entry of its non-zero lines in the planned order (debits first), or none when all are zero. */
function entryOf(step: FvociDebtStep, planned: readonly PlannedLine[]): FvociDebtEntry[] {
  const lines = planned
    .filter(([, , amount]) => amount > 0n)
    .map(([side, account, amount]) => ({ side, account, amount: money(amount) }));
  return lines.length ? [{ step, lines }] : [];
}

/** A change in fair value: up debits the asset and credits OCI; down the reverse. */
const fairValueChangeEntry = (step: FvociDebtStep, change: bigint) =>
  entryOf(step, [
    ["debit", "fvociDebtFairValueChange", positive(change)],
    ["debit", "otherComprehensiveIncome", positive(-change)],
    ["credit", "otherComprehensiveIncome", positive(change)],
    ["credit", "fvociDebtFairValueChange", positive(-change)],
  ]);

const fvociAccountOf: Record<DebtInvestmentAccount, FvociDebtAccount> = {
  debtInvestmentCost: "fvociDebtCost",
  debtInvestmentAdjustment: "fvociDebtAdjustment",
  interestReceivable: "interestReceivable",
  investmentIncome: "investmentIncome",
  bank: "bank",
};
/** FIN-1's three first entries with its two asset accounts renamed to this classification's. */
const renamedEntry = ({ step, lines }: DebtInvestmentEntry): FvociDebtEntry => ({
  step,
  lines: lines.map((line) => ({ ...line, account: fvociAccountOf[line.account] })),
});

/** Derecognition at the price, then the accumulated OCI reclassified to investment income. */
function disposalEntries(face: bigint, last: RowCents): FvociDebtEntry[] {
  const adjustment = last.amortisedCost - face;
  const oci = last.accumulatedOci;
  return [
    ...entryOf("disposal", [
      ["debit", "bank", last.fairValue],
      ["debit", "fvociDebtAdjustment", positive(-adjustment)],
      ["debit", "fvociDebtFairValueChange", positive(-oci)],
      ["credit", "fvociDebtCost", face],
      ["credit", "fvociDebtAdjustment", positive(adjustment)],
      ["credit", "fvociDebtFairValueChange", positive(oci)],
    ]),
    ...entryOf("ociReclassification", [
      ["debit", "otherComprehensiveIncome", positive(oci)],
      ["debit", "investmentIncome", positive(-oci)],
      ["credit", "investmentIncome", positive(oci)],
      ["credit", "otherComprehensiveIncome", positive(-oci)],
    ]),
  ];
}

/** The seven-step preview; the fair-value entries appear only when their change is not zero. */
function fvociDebtEntries(amortised: DebtInvestmentFigures, cents: readonly RowCents[]) {
  const face = hundredths(amortised.initialAmount) - hundredths(amortised.interestAdjustment);
  const last = cents[cents.length - 1] as RowCents;
  return [
    ...amortised.entries.map(renamedEntry),
    ...(cents.length >= 2
      ? fairValueChangeEntry("firstFairValueChange", cents[0]?.change ?? 0n)
      : []),
    ...fairValueChangeEntry("disposalFairValueChange", last.change),
    ...disposalEntries(face, last),
  ];
}

/** FA-16's shown figures of FIN-1's shown ones and the three disposal inputs, already valid. */
export function fvociDebtShown(
  amortised: DebtInvestmentFigures,
  inputs: DisposalInputs,
): FvociDebtFigures {
  const rows = amortised.schedule.slice(0, Number(inputs.disposalPeriod));
  const cents = periodCents(rows, inputs);
  const last = cents[cents.length - 1] as RowCents;
  const interest = rows.reduce((sum, row) => sum + hundredths(row.interestIncome), 0n);
  const { schedule: _schedule, entries: _entries, ...head } = amortised;
  return {
    ...head,
    totalInterestIncome: money(interest),
    scheduleRows: rows.length,
    schedule: rows.map((row, index) => {
      const { fairValue, change, accumulatedOci } = cents[index] as RowCents;
      return {
        ...row,
        fairValue: money(fairValue),
        fairValueChange: money(change),
        accumulatedOci: money(accumulatedOci),
      };
    }),
    disposal: {
      period: rows.length,
      price: money(last.fairValue),
      amortisedCost: money(last.amortisedCost),
      carryingAmount: money(last.fairValue),
      ociReclassified: money(last.accumulatedOci),
      totalGain: money(last.accumulatedOci),
    },
    entries: fvociDebtEntries(amortised, cents),
  };
}

/** The context's result: rows 1, 2 and d; every row once when d is three or fewer. */
export function fvociDebtContextResult(
  result: FvociDebtFigures | DebtInvestmentRefusal,
): FvociDebtContextResult {
  if (result.status === "invalid") return result;
  const { schedule, disposal, entries, ...head } = result;
  const scheduleExcerpt =
    schedule.length <= 3 ? schedule : [...schedule.slice(0, 2), ...schedule.slice(-1)];
  return { ...head, scheduleExcerpt: [...scheduleExcerpt], disposal, entries };
}
