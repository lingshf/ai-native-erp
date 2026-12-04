// FX-06 (fx design §6.6, D776) and FX-14 (D895): the mirrored rows of a foreign cancel or
// reverse — the negation of what the original wrote, with each row's realized direction flipped.
import {
  reversedEffect,
  tradeDocumentError,
  type OpenItem,
  type TradeFxItemShare,
} from "@erp/core/domain";
import { assertNotRevalued } from "./fx-revaluation-guard.ts";
import { required, type TradeActionContext } from "./trade-action-context.ts";
import type { FxActionPlan } from "./trade-action-fx.ts";
import { sourceEffect, type FxRealizedSource } from "./trade-fx-effects.ts";
import type { FxUnrealizedRow } from "./trade-fx-settlement-repository.ts";

/** §6.6: the negation of what the original wrote, and its original-currency lines to mirror. */
async function mirrorFxRows(
  { repo, companyCode }: TradeActionContext,
  items: readonly TradeFxItemShare[],
  unrealized: readonly FxUnrealizedRow[],
  originalEntryId: string | null,
): Promise<FxActionPlan> {
  return {
    items: items.map((item) => ({
      itemId: item.itemId,
      histAccMinor: -item.histAccMinor,
      unrealizedAccMinor: -item.unrealizedAccMinor,
      realizedAccMinor: -item.realizedAccMinor,
      realizedEffect: reversedEffect(item.realizedEffect),
    })),
    unrealized: unrealized.map((row) => ({ ...row, amountAccMinor: -row.amountAccMinor })),
    rates: new Map(),
    mirror: originalEntryId ? await repo.fxJournalLineCurrency(companyCode, originalEntryId) : [],
  };
}

/**
 * Reversing a foreign application or settlement mirrors its rows; null for accounting items. Each
 * row's original direction follows its source's rule (D895), read from the restored items.
 */
export async function reverseFx(
  ctx: TradeActionContext,
  kind: FxRealizedSource,
  settlementId: string,
  originalEntryId: string | null,
): Promise<FxActionPlan | null> {
  const restored = ctx.changes.map((change) => required(change.before));
  if (restored[0].currency === ctx.company.currency) return null;
  const { repo, companyCode } = ctx;
  const rows =
    kind === "action"
      ? await repo.fxActionItemRows(companyCode, settlementId)
      : await repo.fxSettlementRows(companyCode, settlementId);
  const itemIds = restored.map((item) => item.itemId);
  await assertNotRevalued(repo, companyCode, ctx.day, itemIds);
  const unrealized = await repo.fxUnrealizedBySource(companyCode, itemIds, kind, settlementId);
  const byId = new Map(restored.map((item) => [item.itemId, item]));
  const items = rows.map((row) => ({
    ...row,
    realizedEffect: sourceEffect(kind, row.realizedAccMinor, byId.get(row.itemId)),
  }));
  return mirrorFxRows(ctx, items, unrealized, originalEntryId);
}

/** Cancelling a foreign item returns all of H₀; any U still open refuses the cancel. */
export async function cancelFx(
  ctx: TradeActionContext,
  item: OpenItem,
  originalEntryId: string | null,
): Promise<FxActionPlan | null> {
  if (item.currency === ctx.company.currency) return null;
  const { repo, companyCode, day } = ctx;
  await assertNotRevalued(repo, companyCode, day, [item.itemId]);
  await repo.assertFxItemSources(companyCode, day, [item.itemId]);
  const held = required(await repo.fxItemHeld(companyCode, item.itemId));
  const buckets = await repo.fxUnrealizedBuckets(companyCode, item.itemId, day);
  if (buckets.reduce((sum, bucket) => sum + bucket.amountAccMinor, 0) !== 0)
    tradeDocumentError("itemId", "reference");
  const original = {
    itemId: item.itemId,
    unrealizedAccMinor: 0,
    realizedAccMinor: 0,
    realizedEffect: "none" as const,
  };
  return mirrorFxRows(
    ctx,
    [{ ...original, histAccMinor: -held.grossAccMinor }],
    [],
    originalEntryId,
  );
}
