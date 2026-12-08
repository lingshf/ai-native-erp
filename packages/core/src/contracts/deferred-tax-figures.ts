import { fixed, roundedUnits } from "./exact-decimal.ts";
import {
  deferredTaxExact,
  type DeferredTaxItemKind,
  type ExactDeferredTax,
  type ExactDeferredTaxRow,
} from "./deferred-tax-exact.ts";
import type { DeferredTaxInputs } from "./deferred-tax.ts";

// FAMA-28 (D1025): FA-11's shown layer. Each item's opening and closing balance and the current tax
// round to the cent on their own (half a cent away from zero); everything after uses those cents,
// so the deferred tax, the expense and the journal preview add up exactly.

const MILLIONTHS_PER_CENT = 10_000n;
const cents = (millionths: bigint) => roundedUnits(millionths, MILLIONTHS_PER_CENT);
/** Cents as a two-place amount, the inverse of `hundredths`: -1234n → "-12.34". */
export const money = (value: bigint) => fixed(value, 2);
/** Millionths with the zeros past the second place dropped: 252500.00, −0.0025. */
const exact = (millionths: bigint) => fixed(millionths, 6).replace(/(\.\d{2}\d*?)0+$/u, "$1");

/** An item's two signed differences; all a tax loss shows. */
export interface DeferredTaxDifferenceRow {
  readonly item: string;
  readonly kind: DeferredTaxItemKind;
  readonly openingDifference: string;
  readonly closingDifference: string;
}
export interface DeferredTaxBalanceRow extends DeferredTaxDifferenceRow {
  readonly openingAsset: string;
  readonly openingLiability: string;
  readonly closingAsset: string;
  readonly closingLiability: string;
}
export interface DeferredTaxMovement {
  readonly opening: string;
  readonly closing: string;
  readonly movement: string;
}
export type DeferredTaxEffect = "expense" | "benefit" | "zero";
export const deferredTaxAccounts = [
  "incomeTaxExpense",
  "deferredTaxAsset",
  "incomeTaxPayable",
  "deferredTaxLiability",
] as const;
export type DeferredTaxAccount = (typeof deferredTaxAccounts)[number];
export interface DeferredTaxJournalLine {
  readonly account: DeferredTaxAccount;
  readonly debit: string;
  readonly credit: string;
}
/** The keys and their order are fixed by the task book (FAMA-28 `result`). */
export interface DeferredTaxFigures {
  readonly status: "ok";
  readonly items: readonly DeferredTaxBalanceRow[];
  readonly taxableIncome: string;
  readonly currentTax: string;
  readonly deferredTaxAsset: DeferredTaxMovement;
  readonly deferredTaxLiability: DeferredTaxMovement;
  readonly deferredTax: string;
  readonly deferredEffect: DeferredTaxEffect;
  readonly incomeTaxExpense: string;
  readonly netProfit: string;
  /** Percent to two places; null when the accounting profit is zero or a loss. */
  readonly effectiveRate: string | null;
  readonly reconciliation: {
    readonly theoreticalExpense: string;
    readonly roundingDifference: string;
  };
  readonly journal: readonly DeferredTaxJournalLine[];
}
export interface DeferredTaxLoss {
  readonly status: "taxLoss";
  readonly items: readonly DeferredTaxDifferenceRow[];
  readonly taxableIncome: string;
}

/** One row's balances in cents, each rounded on its own. */
function centsRow(row: ExactDeferredTaxRow) {
  return {
    openingAsset: cents(row.openingAsset),
    openingLiability: cents(row.openingLiability),
    closingAsset: cents(row.closingAsset),
    closingLiability: cents(row.closingLiability),
  };
}
type CentsRow = ReturnType<typeof centsRow>;

const differenceRow = (row: ExactDeferredTaxRow): DeferredTaxDifferenceRow => ({
  item: row.item,
  kind: row.kind,
  openingDifference: money(row.openingDifference),
  closingDifference: money(row.closingDifference),
});

/** Opening and closing totals of one side, from the rows' rounded cents; never offset. */
function totals(rows: readonly CentsRow[], side: "Asset" | "Liability") {
  const opening = rows.reduce((sum, row) => sum + row[`opening${side}`], 0n);
  const closing = rows.reduce((sum, row) => sum + row[`closing${side}`], 0n);
  return { opening, closing, movement: closing - opening };
}
const shownMovement = (t: ReturnType<typeof totals>): DeferredTaxMovement => ({
  opening: money(t.opening),
  closing: money(t.closing),
  movement: money(t.movement),
});

const effectOf = (deferred: bigint): DeferredTaxEffect => {
  if (deferred === 0n) return "zero";
  return deferred > 0n ? "expense" : "benefit";
};

/** A debit of a positive amount or a credit of a negative one; nothing for zero. */
function line(account: DeferredTaxAccount, debitAmount: bigint): DeferredTaxJournalLine[] {
  if (debitAmount === 0n) return [];
  return debitAmount > 0n
    ? [{ account, debit: money(debitAmount), credit: money(0n) }]
    : [{ account, debit: money(0n), credit: money(-debitAmount) }];
}

/** The preview in the task book's fixed order; debits equal credits because expense = current + deferred. */
export function deferredTaxJournal(
  expense: bigint,
  currentTax: bigint,
  assetMovement: bigint,
  liabilityMovement: bigint,
): DeferredTaxJournalLine[] {
  return [
    ...line("incomeTaxExpense", expense),
    ...line("deferredTaxAsset", assetMovement),
    ...line("incomeTaxPayable", -currentTax),
    ...line("deferredTaxLiability", -liabilityMovement),
  ];
}

/** The effective rate in hundredths of a percent; null without an accounting profit. */
function effectiveRate(expense: bigint, accountingProfit: bigint): string | null {
  if (accountingProfit <= 0n) return null;
  return money(roundedUnits(expense * MILLIONTHS_PER_CENT, accountingProfit));
}

/** The shown result of exact figures with a taxable income of at least zero. */
function shownFigures(exactTax: ExactDeferredTax): DeferredTaxFigures {
  const rows = exactTax.rows.map(centsRow);
  const asset = totals(rows, "Asset");
  const liability = totals(rows, "Liability");
  const currentTax = cents(exactTax.currentTax);
  const deferred = liability.movement - asset.movement;
  const expense = currentTax + deferred;
  return {
    status: "ok",
    items: exactTax.rows.map((row, index) => {
      const shown = rows[index] as CentsRow;
      return {
        ...differenceRow(row),
        openingAsset: money(shown.openingAsset),
        openingLiability: money(shown.openingLiability),
        closingAsset: money(shown.closingAsset),
        closingLiability: money(shown.closingLiability),
      };
    }),
    taxableIncome: money(exactTax.taxableIncome),
    currentTax: money(currentTax),
    deferredTaxAsset: shownMovement(asset),
    deferredTaxLiability: shownMovement(liability),
    deferredTax: money(deferred),
    deferredEffect: effectOf(deferred),
    incomeTaxExpense: money(expense),
    netProfit: money(exactTax.accountingProfit - expense),
    effectiveRate: effectiveRate(expense, exactTax.accountingProfit),
    reconciliation: {
      theoreticalExpense: exact(exactTax.theoreticalExpense),
      roundingDifference: exact(expense * MILLIONTHS_PER_CENT - exactTax.theoreticalExpense),
    },
    journal: deferredTaxJournal(expense, currentTax, asset.movement, liability.movement),
  };
}

/** FA-11 as shown, for inputs that pass every rule; a negative taxable income is a tax loss. */
export function deferredTaxFigures(
  inputs: DeferredTaxInputs,
): DeferredTaxFigures | DeferredTaxLoss {
  const exactTax = deferredTaxExact(inputs);
  if (exactTax.taxableIncome >= 0n) return shownFigures(exactTax);
  return {
    status: "taxLoss",
    items: exactTax.rows.map(differenceRow),
    taxableIncome: money(exactTax.taxableIncome),
  };
}
