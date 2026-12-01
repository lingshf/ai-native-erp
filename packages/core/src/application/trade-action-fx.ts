// FX-06 (fx design §6.4, §6.6, D776): the foreign side of trade actions — an advance's H₀ at its
// own spot rate, an application's netting shares, and the mirrored rows of a cancel or reverse.
// Accounting-currency actions return null before any read except the advance's cash rule.
import {
  allocateTradeSegments,
  nettingShares,
  tradeDocumentError,
  type JournalPlan,
  type OpenItem,
  type TradeActionPreview,
} from "@erp/core/domain";
import { readEffectiveFxSettings } from "./fx-settings.ts";
import { assertNotRevalued } from "./fx-revaluation-guard.ts";
import { required, type TradeActionContext, type TradeCommandOf } from "./trade-action-context.ts";
import type { CreditFx } from "./trade-action-credit-fx.ts";
import type { FxSnapshot } from "./trade-fx-amounts.ts";
import type {
  FxActionRows,
  FxCurrencyLineRow,
  FxItemShareRow,
  FxUnrealizedRow,
} from "./trade-fx-settlement-repository.ts";
import {
  convertAmounts,
  documentCurrency,
  fxTotals,
  invoiceRate,
  tradeFxRate,
} from "./trade-invoice-fx.ts";
import {
  bucketLines,
  controlAmounts,
  currencyLineRows,
  fxOpenItem,
  fxValue,
  realizedLine,
  releasedRows,
} from "./trade-fx-lines.ts";

/** What a foreign apply, cancel or reverse writes besides its journal and item changes. */
export interface FxActionPlan {
  /** Only on an apply, which reads the realized accounts. */
  readonly settingsRevision?: number;
  readonly items: readonly FxItemShareRow[];
  readonly unrealized: readonly FxUnrealizedRow[];
  /** The rate of each pushed control line, by line index. */
  readonly rates: ReadonlyMap<number, FxSnapshot>;
  /** The original entry's journal_line_currency rows a historical reversal mirrors. */
  readonly mirror: readonly FxCurrencyLineRow[];
}

/** §6.4: a foreign advance's H₀ at its own spot rate; null for an accounting advance. */
export async function advanceFx(
  { repo, company, companyCode, day, confirming }: TradeActionContext,
  command: TradeCommandOf<"advance">,
): Promise<CreditFx | null> {
  const currency = await documentCurrency(repo, company, command.currency);
  if (confirming && currency.foreign !== (confirming.rate !== undefined))
    tradeDocumentError("rate", "shape");
  if (!currency.foreign) return null;
  const snapshot = await invoiceRate(repo, companyCode, command.currency, day, confirming?.rate);
  const scales = { transaction: currency.scale, accounting: company.scale };
  const amounts = [{ net: command.gross, tax: 0, deductibleTax: 0 }];
  return {
    snapshot,
    totals: fxTotals(command.currency, convertAmounts(snapshot, scales, amounts)),
  };
}

/** Pushes one item's control segments at its share of H + U, keeping each segment's original. */
function pushControls(
  ctx: TradeActionContext,
  item: OpenItem,
  debit: boolean,
  gross: number,
  shareMinor: bigint | null,
  rate: { readonly held: FxSnapshot; readonly rates: Map<number, FxSnapshot> } | null,
) {
  const segments = allocateTradeSegments(item, gross);
  const amounts = shareMinor === null ? null : controlAmounts(shareMinor, segments);
  for (const [at, segment] of segments.entries()) {
    const index = ctx.lines.length;
    if (!amounts) ctx.push(item.controlAccount, debit, segment.gross, segment.dimensions);
    else ctx.pushTxn(segment.gross, item.controlAccount, debit, amounts[at], segment.dimensions);
    if (rate && ctx.lines.length > index) rate.rates.set(index, rate.held);
  }
}

/**
 * §6.4: the source's and the target's control lines; foreign items carry H + U shares, then
 * both items' U releases and the difference as realized (D776).
 */
export async function applyLines(
  ctx: TradeActionContext,
  source: OpenItem,
  target: OpenItem,
  gross: number,
): Promise<FxActionPlan | null> {
  const sourceDebit = source.side === "AR";
  const targetDebit = target.side === "AP";
  if (source.currency === ctx.company.currency) {
    pushControls(ctx, source, sourceDebit, gross, null, null);
    pushControls(ctx, target, targetDebit, gross, null, null);
    return null;
  }
  const { repo, companyCode: company, day } = ctx;
  const settings = await readEffectiveFxSettings(repo, company, day);
  await assertNotRevalued(repo, company, day, [source.itemId, target.itemId]);
  await repo.assertFxItemSources(company, day, [source.itemId, target.itemId]);
  const offset = await fxOpenItem(repo, company, source, day);
  const invoice = await fxOpenItem(repo, company, target, day);
  const appliedMinor = BigInt(gross);
  const shares = fxValue(
    nettingShares({ invoice: invoice.open, offset: offset.open, appliedMinor }),
  );
  const rates = new Map<number, FxSnapshot>();
  const total = (s: typeof shares.offset) => s.historicalShareMinor + s.unrealizedShareMinor;
  pushControls(ctx, source, sourceDebit, gross, total(shares.offset), { held: offset.held, rates });
  pushControls(ctx, target, targetDebit, gross, total(shares.invoice), {
    held: invoice.held,
    rates,
  });
  const extra = [
    ...bucketLines(offset.open.side, shares.offset.bucketShares),
    ...bucketLines(invoice.open.side, shares.invoice.bucketShares),
  ];
  if (shares.differenceEffect !== "none")
    extra.push(realizedLine(settings, shares.differenceMinor, shares.differenceEffect));
  for (const line of extra)
    ctx.push(line.account, line.debit, line.amount, line.dimensions, {}, false);
  const row = (itemId: string, s: typeof shares.offset, realized: bigint) => ({
    itemId,
    histAccMinor: Number(s.historicalShareMinor),
    unrealizedAccMinor: Number(s.unrealizedShareMinor),
    realizedAccMinor: Number(realized),
  });
  return {
    settingsRevision: settings.revision,
    items: [
      row(source.itemId, shares.offset, 0n),
      row(target.itemId, shares.invoice, shares.differenceMinor),
    ],
    unrealized: [
      ...releasedRows(source.itemId, shares.offset.bucketShares),
      ...releasedRows(target.itemId, shares.invoice.bucketShares),
    ],
    rates,
    mirror: [],
  };
}

/** §6.6: the negation of what the original wrote, and its original-currency lines to mirror. */
async function mirrorFxRows(
  { repo, companyCode }: TradeActionContext,
  items: readonly FxItemShareRow[],
  unrealized: readonly FxUnrealizedRow[],
  originalEntryId: string | null,
): Promise<FxActionPlan> {
  return {
    items: items.map((item) => ({
      itemId: item.itemId,
      histAccMinor: -item.histAccMinor,
      unrealizedAccMinor: -item.unrealizedAccMinor,
      realizedAccMinor: -item.realizedAccMinor,
    })),
    unrealized: unrealized.map((row) => ({ ...row, amountAccMinor: -row.amountAccMinor })),
    rates: new Map(),
    mirror: originalEntryId ? await repo.fxJournalLineCurrency(companyCode, originalEntryId) : [],
  };
}

/** Reversing a foreign application or settlement mirrors its rows; null for accounting items. */
export async function reverseFx(
  ctx: TradeActionContext,
  kind: "action" | "settlement",
  settlementId: string,
  originalEntryId: string | null,
): Promise<FxActionPlan | null> {
  const restored = ctx.changes.map((change) => required(change.before));
  if (restored[0].currency === ctx.company.currency) return null;
  const { repo, companyCode } = ctx;
  const items =
    kind === "action"
      ? await repo.fxActionItemRows(companyCode, settlementId)
      : await repo.fxSettlementRows(companyCode, settlementId);
  const itemIds = restored.map((item) => item.itemId);
  await assertNotRevalued(repo, companyCode, ctx.day, itemIds);
  const unrealized = await repo.fxUnrealizedBySource(companyCode, itemIds, kind, settlementId);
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
  const original = { itemId: item.itemId, unrealizedAccMinor: 0, realizedAccMinor: 0 };
  return mirrorFxRows(
    ctx,
    [{ ...original, histAccMinor: -held.grossAccMinor }],
    [],
    originalEntryId,
  );
}

/** The action's `fx` block: an apply's settings revision and shares, or mirrored shares. */
export const fxActionView = (plan: FxActionPlan): NonNullable<TradeActionPreview["fx"]> =>
  plan.settingsRevision === undefined
    ? { items: plan.items }
    : { settingsRevision: plan.settingsRevision, items: plan.items };

/** The advance's `fx` block, or a credit's totals. */
export const tradeFxView = (fx: CreditFx, kind: TradeActionPreview["kind"]) =>
  kind === "advance"
    ? { rate: tradeFxRate(fx.snapshot), grossAccMinor: fx.totals.grossAccMinor }
    : { rate: tradeFxRate(fx.snapshot), ...fx.totals };

/** Rows of a posted foreign action; journal rows only when it posted a journal. */
export function fxActionRows(
  plan: FxActionPlan,
  actionId: string,
  effectiveDate: string,
  entryId: string | undefined,
  journal: JournalPlan,
): FxActionRows {
  const mirrored = (line: FxCurrencyLineRow, id: string): FxCurrencyLineRow => ({
    ...line,
    entryId: id,
    debitTxnMinor: line.creditTxnMinor,
    creditTxnMinor: line.debitTxnMinor,
  });
  return {
    actionId,
    effectiveDate,
    items: plan.items,
    unrealized: plan.unrealized,
    journalLines: entryId
      ? [
          ...currencyLineRows(entryId, journal, (index) => plan.rates.get(index)),
          ...plan.mirror.map((line) => mirrored(line, entryId)),
        ]
      : [],
  };
}
