import type { DeferredTaxInputs, DeferredTaxRowInputs } from "./deferred-tax.ts";

// FAMA-28 (D1025): FA-11's exact layer (balance-sheet liability method). Amounts are whole cents
// and the rate whole hundredths of a percent, so every product of an amount and the rate is a whole
// number of millionths of a currency unit (cents × rate hundredths): nothing here rounds. Only the
// shown layer (deferred-tax-figures.ts) rounds, each balance and the current tax on its own.

/** A well-formed amount or percentage of at most two places as whole hundredths. */
export function hundredths(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const size = BigInt(integer + fraction.padEnd(2, "0"));
  return negative ? -size : size;
}

export type DeferredTaxItemKind = "asset" | "liability";
/** The provision is the one liability; every other item is an asset. */
export const deferredTaxItemKind = (item: string): DeferredTaxItemKind =>
  item === "provision" ? "liability" : "asset";

/** One item's exact figures: the signed differences in cents and the balances in millionths. */
export interface ExactDeferredTaxRow {
  readonly item: string;
  readonly kind: DeferredTaxItemKind;
  /** Signed taxable temporary difference T: above zero taxable, below zero deductible. */
  readonly openingDifference: bigint;
  readonly closingDifference: bigint;
  readonly openingAsset: bigint;
  readonly openingLiability: bigint;
  readonly closingAsset: bigint;
  readonly closingLiability: bigint;
}
export interface ExactDeferredTax {
  /** The rate in hundredths of a percent; an amount in cents times this is millionths. */
  readonly rate: bigint;
  readonly accountingProfit: bigint;
  /** Accounting profit plus non-deductible expenses less exempt income, in cents. */
  readonly permanentBase: bigint;
  readonly rows: readonly ExactDeferredTaxRow[];
  /** In cents; negative is a tax loss. */
  readonly taxableIncome: bigint;
  /** The taxable income times the rate, unrounded, in millionths. */
  readonly currentTax: bigint;
  /** Σ (closing T − opening T) × rate, unrounded, in millionths: ΔDTL − ΔDTA before rounding. */
  readonly deferredTax: bigint;
  /** The permanent base times the rate, in millionths: what the expense is without rounding. */
  readonly theoreticalExpense: bigint;
}

/** Asset T = carrying − tax base; liability T = tax base − carrying. */
function difference(kind: DeferredTaxItemKind, carrying: string, taxBase: string): bigint {
  const gap = hundredths(carrying) - hundredths(taxBase);
  return kind === "asset" ? gap : -gap;
}

/** T > 0 is a deferred tax liability of T × rate, T < 0 an asset of −T × rate. */
function balances(t: bigint, rate: bigint) {
  return { asset: t < 0n ? -t * rate : 0n, liability: t > 0n ? t * rate : 0n };
}

/** One row's differences and balances, both ends of the year. */
export function exactDeferredTaxRow(row: DeferredTaxRowInputs, rate: bigint): ExactDeferredTaxRow {
  const kind = deferredTaxItemKind(row.item);
  const openingDifference = difference(kind, row.openingCarrying, row.openingTaxBase);
  const closingDifference = difference(kind, row.closingCarrying, row.closingTaxBase);
  const opening = balances(openingDifference, rate);
  const closing = balances(closingDifference, rate);
  return {
    item: row.item,
    kind,
    openingDifference,
    closingDifference,
    openingAsset: opening.asset,
    openingLiability: opening.liability,
    closingAsset: closing.asset,
    closingLiability: closing.liability,
  };
}

/** Every exact figure of well-formed inputs; the tax loss is the caller's to report. */
export function deferredTaxExact(inputs: DeferredTaxInputs): ExactDeferredTax {
  const rate = hundredths(inputs.taxRate);
  const accountingProfit = hundredths(inputs.accountingProfit);
  const permanentBase =
    accountingProfit + hundredths(inputs.nonDeductibleExpenses) - hundredths(inputs.exemptIncome);
  const rows = inputs.items.map((row) => exactDeferredTaxRow(row, rate));
  const movement = rows.reduce((sum, r) => sum + r.closingDifference - r.openingDifference, 0n);
  const taxableIncome = permanentBase - movement;
  return {
    rate,
    accountingProfit,
    permanentBase,
    rows,
    taxableIncome,
    currentTax: taxableIncome * rate,
    deferredTax: movement * rate,
    theoreticalExpense: permanentBase * rate,
  };
}
