import { divideRounded, type FxResult, fxFailure, isSafeMinor, sumOf } from "./fx.ts";

// Partial settlement and netting shares of a foreign-currency open item (fx design §6.2, §6.4,
// §6.6; D736, D737, D770). Transaction amounts are in transaction minor units; H, U, P and every
// result are in accounting minor units.

export type FxBalanceSide = "debit" | "credit";
export type FxEffect = "gain" | "loss" | "none";

/** Unrealized difference booked on one (unrealized gain/loss account, dimension key); positive = book increase. */
export interface UnrealizedBucket {
  readonly account: string;
  readonly dimensionKey: string;
  readonly balanceMinor: bigint;
}

export interface BucketShare {
  readonly account: string;
  readonly dimensionKey: string;
  readonly shareMinor: bigint;
}

/** An open item as of the settlement date (§7.4). */
export interface FxOpenItem {
  /** Debit-balance items: receivable invoices, prepayments; credit-balance: payable invoices, advances received. */
  readonly side: FxBalanceSide;
  /** G: transaction gross. */
  readonly grossMinor: bigint;
  /** H₀: historical accounting amount. */
  readonly historicalMinor: bigint;
  /** A₀: transaction amount applied by earlier settlements and actions. */
  readonly appliedBeforeMinor: bigint;
  /** H already consumed by earlier settlements and actions. */
  readonly historicalConsumedMinor: bigint;
  /** R₀: transaction remaining before this settlement. */
  readonly remainingMinor: bigint;
  readonly buckets: readonly UnrealizedBucket[];
}

export interface FxItemShares {
  readonly historicalShareMinor: bigint;
  /** One share per bucket, on the bucket's own account and dimension key (D770). */
  readonly bucketShares: readonly BucketShare[];
  readonly unrealizedShareMinor: bigint;
}

function isValidApplication(item: FxOpenItem, appliedMinor: bigint): boolean {
  return (
    item.grossMinor > 0n &&
    item.appliedBeforeMinor >= 0n &&
    appliedMinor > 0n &&
    appliedMinor <= item.remainingMinor &&
    item.appliedBeforeMinor + appliedMinor <= item.grossMinor
  );
}

/** Cumulative H quota minus H consumed, and each bucket pro rata; the final settlement takes what is left. */
function sharesOf(item: FxOpenItem, appliedMinor: bigint): FxItemShares {
  const isFinal = appliedMinor === item.remainingMinor;
  const historicalQuota = isFinal
    ? item.historicalMinor
    : divideRounded(
        item.historicalMinor * (item.appliedBeforeMinor + appliedMinor),
        item.grossMinor,
      );
  const bucketShares = item.buckets.map(({ account, dimensionKey, balanceMinor }) => ({
    account,
    dimensionKey,
    shareMinor: isFinal
      ? balanceMinor
      : divideRounded(balanceMinor * appliedMinor, item.remainingMinor),
  }));
  return {
    historicalShareMinor: historicalQuota - item.historicalConsumedMinor,
    bucketShares,
    unrealizedShareMinor: sumOf(bucketShares.map((share) => share.shareMinor)),
  };
}

const sharesAreSafe = (shares: FxItemShares) =>
  [shares.historicalShareMinor, shares.unrealizedShareMinor].every(isSafeMinor);

function itemShares(item: FxOpenItem, appliedMinor: bigint): FxResult<{ shares: FxItemShares }> {
  if (!isValidApplication(item, appliedMinor)) return fxFailure("amount_invalid");
  const shares = sharesOf(item, appliedMinor);
  return sharesAreSafe(shares) ? { ok: true, shares } : fxFailure("overflow");
}

function effectOf(amountMinor: bigint, gainWhenPositive: boolean): FxEffect {
  if (amountMinor === 0n) return "none";
  return amountMinor > 0n === gainWhenPositive ? "gain" : "loss";
}

export interface SettlementInput {
  readonly item: FxOpenItem;
  /** a: transaction amount applied now. */
  readonly appliedMinor: bigint;
  /** P: actual accounting amount (cash plus discount at the settlement-date spot rate). */
  readonly paidAccountingMinor: bigint;
}

export interface SettlementShares extends FxItemShares {
  /** P − H share. */
  readonly realizedMinor: bigint;
  /** Debit-balance items gain when positive; credit-balance items lose when positive. */
  readonly realizedEffect: FxEffect;
}

export function settlementShares(input: SettlementInput): FxResult<SettlementShares> {
  const result = itemShares(input.item, input.appliedMinor);
  if (!result.ok) return result;
  const realizedMinor = input.paidAccountingMinor - result.shares.historicalShareMinor;
  if (!isSafeMinor(realizedMinor)) return fxFailure("overflow");
  return {
    ok: true,
    ...result.shares,
    realizedMinor,
    realizedEffect: effectOf(realizedMinor, input.item.side === "debit"),
  };
}

export interface NettingInput {
  readonly invoice: FxOpenItem;
  /** The advance, prepayment or credit note applied against the invoice. */
  readonly offset: FxOpenItem;
  readonly appliedMinor: bigint;
  /** A credit note against its own invoice shares its snapshot: the invoice H share equals the credit note's. */
  readonly offsetIsCreditNoteOfInvoice: boolean;
}

export interface NettingShares {
  readonly invoice: FxItemShares;
  readonly offset: FxItemShares;
  /** Credit-balance item H share − debit-balance item H share; positive is a gain on both AR and AP. */
  readonly differenceMinor: bigint;
  readonly differenceEffect: FxEffect;
}

export function nettingShares(input: NettingInput): FxResult<NettingShares> {
  if (input.invoice.side === input.offset.side) return fxFailure("sides_not_opposite");
  const offset = itemShares(input.offset, input.appliedMinor);
  if (!offset.ok) return offset;
  const invoiceResult = itemShares(input.invoice, input.appliedMinor);
  if (!invoiceResult.ok) return invoiceResult;
  const invoice = input.offsetIsCreditNoteOfInvoice
    ? { ...invoiceResult.shares, historicalShareMinor: offset.shares.historicalShareMinor }
    : invoiceResult.shares;
  const [credit, debit] =
    input.invoice.side === "credit" ? [invoice, offset.shares] : [offset.shares, invoice];
  const differenceMinor = credit.historicalShareMinor - debit.historicalShareMinor;
  if (!isSafeMinor(differenceMinor)) return fxFailure("overflow");
  return {
    ok: true,
    invoice,
    offset: offset.shares,
    differenceMinor,
    differenceEffect: effectOf(differenceMinor, true),
  };
}
