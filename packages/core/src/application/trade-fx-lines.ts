// FX-06 (fx design §6.2, D771): journal-line and side-table helpers shared by foreign trade
// settlements and actions — item shares as of a date, U release and realized lines, line rows.
import {
  DomainError,
  allocate,
  type BucketShare,
  type DimensionMap,
  type FxEffect,
  type FxOpenItem,
  type FxResult,
  type JournalPlan,
  type OpenItem,
} from "@erp/core/domain";
import { FxError } from "./fx-errors.ts";
import type { FxSettings } from "./fx-settings.ts";
import type { MasterDataRepository } from "./master-data.ts";
import type { FxSnapshot } from "./trade-fx-amounts.ts";
import type { FxCurrencyLineRow, FxUnrealizedRow } from "./trade-fx-settlement-repository.ts";

/** A journal line that only has an accounting amount: a U release or a realized difference. */
export interface FxExtraLine {
  readonly account: string;
  readonly debit: boolean;
  readonly amount: number;
  readonly dimensions: DimensionMap;
}

type FxHeld = NonNullable<Awaited<ReturnType<MasterDataRepository["fxItemHeld"]>>>;

export function fxValue<T>(result: FxResult<T>): T {
  if (!result.ok) throw new DomainError("OVERFLOW");
  return result;
}

/** §6.2: receivable invoices, prepayments and payable credits carry a debit balance. */
export const isDebitBalance = (item: Pick<OpenItem, "kind" | "side">) =>
  (item.kind === "invoice") === (item.side === "AR");

/** The item as of `cutoff` for the FX-01 share functions, with its H₀ row (must exist). */
export async function fxOpenItem(
  repo: MasterDataRepository,
  company: string,
  item: OpenItem,
  cutoff: string,
): Promise<{ readonly held: FxHeld; readonly open: FxOpenItem }> {
  const held = await repo.fxItemHeld(company, item.itemId);
  if (!held) throw new FxError("FX_ITEM_SOURCE_MISSING", { itemIds: item.itemId, count: "1" });
  const consumed = await repo.fxItemConsumed(company, item.itemId, cutoff);
  const buckets = await repo.fxUnrealizedBuckets(company, item.itemId, cutoff);
  const open: FxOpenItem = {
    side: isDebitBalance(item) ? "debit" : "credit",
    grossMinor: BigInt(item.gross),
    historicalMinor: BigInt(held.grossAccMinor),
    appliedBeforeMinor: BigInt(item.gross - item.remainingGross),
    historicalConsumedMinor: BigInt(consumed),
    remainingMinor: BigInt(item.remainingGross),
    buckets: buckets.map((bucket) => ({
      account: bucket.plAccount,
      dimensionKey: bucket.dimensionKey,
      balanceMinor: BigInt(bucket.amountAccMinor),
    })),
  };
  return { held, open };
}

/** H + U of one item split over its allocated segments' original amounts (largest takes the rest). */
export const controlAmounts = (total: bigint, segments: readonly { readonly gross: number }[]) =>
  allocate(
    total,
    segments.map((segment) => BigInt(segment.gross)),
  ).map(Number);

/** Releasing U reverses its booking: a debit-balance item's positive share debits the bucket. */
export const bucketLines = (side: FxOpenItem["side"], shares: readonly BucketShare[]) =>
  shares.map(
    (share): FxExtraLine => ({
      account: share.account,
      debit: share.shareMinor > 0n === (side === "debit"),
      amount: magnitude(share.shareMinor),
      dimensions: JSON.parse(share.dimensionKey) as DimensionMap,
    }),
  );

const magnitude = (minor: bigint) => Number(minor < 0n ? -minor : minor);

/** A realized gain credits, a loss debits, the account of the settings version in force (D771). */
export const realizedLine = (settings: FxSettings, minor: bigint, effect: FxEffect): FxExtraLine =>
  effect === "gain"
    ? { account: settings.realizedGain, debit: false, amount: magnitude(minor), dimensions: {} }
    : { account: settings.realizedLoss, debit: true, amount: magnitude(minor), dimensions: {} };

/** Each released share as an fx_unrealized_entries row of the item (amount = −share). */
export const releasedRows = (itemId: string, shares: readonly BucketShare[]): FxUnrealizedRow[] =>
  shares
    .filter((share) => share.shareMinor !== 0n)
    .map((share) => ({
      itemId,
      plAccount: share.account,
      dimensionKey: share.dimensionKey,
      amountAccMinor: Number(-share.shareMinor),
    }));

/** journal_line_currency rows of the lines {@link withTxnAmounts} marked, with each line's rate. */
export function currencyLineRows(
  entryId: string,
  plan: JournalPlan,
  rateAt: (index: number) => FxSnapshot | undefined,
): FxCurrencyLineRow[] {
  return (plan.journals[0]?.lines ?? []).flatMap((line, index) => {
    const rate = rateAt(index);
    if (!line.fx || !rate) return [];
    const { currency, debitTxnMinor, creditTxnMinor } = line.fx;
    const { rateE8, factor } = rate;
    const lineNo = index + 1;
    return [
      {
        entryId,
        lineNo,
        account: line.account,
        currency,
        debitTxnMinor,
        creditTxnMinor,
        rateE8,
        factor,
      },
    ];
  });
}
