// FX-06 (fx design §6.2–§6.6, §13.3): the side-table reads and writes of foreign settlements and
// actions. Cutoff reads feed the FX-01 share functions; by-source reads feed reversal mirrors.
import type { FxJournalLineRow, FxSnapshot } from "./trade-fx-amounts.ts";

/** One item's accounting amounts in an fx_action_item_amounts row; `histAccMinor` is H consumed. */
export interface FxItemShareRow {
  readonly itemId: string;
  readonly histAccMinor: number;
  readonly unrealizedAccMinor: number;
  readonly realizedAccMinor: number;
}
/** One fx_settlement_amounts row; `paidAccMinor` includes the discount, stored again apart. */
export interface FxSettlementItemRow extends FxItemShareRow {
  readonly paidAccMinor: number;
  readonly discountAccMinor: number;
}
/** U on one (unrealized account, dimension key) bucket; positive = book value increase. */
export interface FxBucketRow {
  readonly plAccount: string;
  readonly dimensionKey: string;
  readonly amountAccMinor: number;
}
export interface FxUnrealizedRow extends FxBucketRow {
  readonly itemId: string;
}
/** A journal_line_currency row with the rate its original amount was converted at. */
export interface FxCurrencyLineRow extends FxJournalLineRow {
  readonly currency: string;
  readonly rateE8: number;
  readonly factor: number;
}
/** What one foreign settlement payment writes; U rows are its releases (−share). */
export interface FxSettlementRows {
  readonly settlementId: string;
  readonly effectiveDate: string;
  readonly snapshot: FxSnapshot;
  readonly items: readonly FxSettlementItemRow[];
  readonly unrealized: readonly FxUnrealizedRow[];
  readonly journalLines: readonly FxCurrencyLineRow[];
}
/** What one foreign apply, cancel or reverse writes. */
export interface FxActionRows {
  readonly actionId: string;
  readonly effectiveDate: string;
  readonly items: readonly FxItemShareRow[];
  readonly unrealized: readonly FxUnrealizedRow[];
  readonly journalLines: readonly FxCurrencyLineRow[];
}
export type FxUnrealizedSource = "revaluation" | "settlement" | "action";

export interface FxSettlementRepository {
  /** H₀ and the snapshot of a foreign item, or null without its fx_item_amounts row. */
  fxItemHeld(
    company: string,
    itemId: string,
  ): Promise<(FxSnapshot & { readonly grossAccMinor: number }) | null>;
  /** H consumed by settlements and actions dated up to `cutoff`. */
  fxItemConsumed(company: string, itemId: string, cutoff: string): Promise<number>;
  /** Non-zero U buckets as of `cutoff`. */
  fxUnrealizedBuckets(company: string, itemId: string, cutoff: string): Promise<FxBucketRow[]>;
  /** Throws FX_ITEM_SOURCE_MISSING once for every listed foreign item without H₀. */
  assertFxItemSources(company: string, cutoff: string, itemIds: readonly string[]): Promise<void>;
  fxSettlementRows(company: string, settlementId: string): Promise<FxSettlementItemRow[]>;
  fxActionItemRows(company: string, actionId: string): Promise<FxItemShareRow[]>;
  /** The fx_unrealized_entries rows one source wrote on these items. */
  fxUnrealizedBySource(
    company: string,
    itemIds: readonly string[],
    sourceKind: FxUnrealizedSource,
    sourceId: string,
  ): Promise<FxUnrealizedRow[]>;
  fxJournalLineCurrency(company: string, entryId: string): Promise<FxCurrencyLineRow[]>;
  /** Inserts in foreign-key order: amounts, unrealized entries, journal lines. */
  insertFxSettlementRows(company: string, rows: FxSettlementRows): Promise<void>;
  insertFxActionRows(company: string, rows: FxActionRows): Promise<void>;
}
