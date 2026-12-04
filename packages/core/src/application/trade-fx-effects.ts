// FX-14 (D895): the direction of each item's realized difference, from the domain rules only.
// Settlements read it from the item's balance side, netting always gains when positive, and a
// reversal flips the direction of what it reverses. Receipts stored before FX-14 lack it, so the
// paths that return stored receipts fill it in here by the same rules, without writing anything.
import {
  DomainError,
  effectOf,
  reversedEffect,
  type FxEffect,
  type OpenItem,
  type TradeActionRecord,
  type TradeFxItemShare,
  type TradeSettlementReceipt,
} from "@erp/core/domain";
import type { TradeDocumentRepository } from "./trade-documents.ts";
import { isDebitBalance } from "./trade-fx-lines.ts";

/** Where a realized difference came from: a settlement payment or an apply (netting) action. */
export type FxRealizedSource = "settlement" | "action";
type ItemSide = Pick<OpenItem, "kind" | "side">;

/** The direction the source booked `realizedAccMinor` in; a settlement needs the item's side. */
export function sourceEffect(
  source: FxRealizedSource,
  realizedAccMinor: number,
  item: ItemSide | undefined,
): FxEffect {
  if (source === "action") return effectOf(BigInt(realizedAccMinor), true);
  if (!item) throw new DomainError("NOT_FOUND");
  return effectOf(BigInt(realizedAccMinor), isDebitBalance(item));
}

type StoredShare = Omit<TradeFxItemShare, "realizedEffect"> & {
  readonly realizedEffect?: FxEffect;
};
type Repo = Pick<TradeDocumentRepository, "tradeAction" | "openItemSides">;

const lacksEffect = (items: readonly StoredShare[]) =>
  items.some((item) => item.realizedEffect === undefined);

function filled<T extends StoredShare>(items: readonly T[], effect: (row: T) => FxEffect) {
  return items.map((row) =>
    row.realizedEffect === undefined ? { ...row, realizedEffect: effect(row) } : row,
  ) as (T & TradeFxItemShare)[];
}

async function settlement(
  repo: Repo,
  company: string,
  receipt: TradeSettlementReceipt,
): Promise<TradeSettlementReceipt> {
  const fx = receipt.fx;
  if (!fx || !lacksEffect(fx.items)) return receipt;
  const itemIds = fx.items.map((item) => item.itemId);
  const sides = new Map((await repo.openItemSides(company, itemIds)).map((s) => [s.itemId, s]));
  const items = filled(fx.items, (row) =>
    sourceEffect("settlement", row.realizedAccMinor, sides.get(row.itemId)),
  );
  return { ...receipt, fx: { ...fx, items } };
}

/** An apply nets; a cancel releases no difference; a reversal flips its source's direction. */
async function actionRule(
  repo: Repo,
  company: string,
  { command, receipt }: TradeActionRecord,
): Promise<(row: StoredShare) => FxEffect> {
  if (command.kind === "apply")
    return (row) => sourceEffect("action", row.realizedAccMinor, undefined);
  if (command.kind !== "reverse") return () => "none";
  const reversed = await repo.tradeAction(company, command.settlementId);
  const source = reversed?.command.kind === "apply" ? "action" : "settlement";
  const items = new Map(receipt.changes.map((change) => [change.after.itemId, change.after]));
  return (row) =>
    reversedEffect(sourceEffect(source, -row.realizedAccMinor, items.get(row.itemId)));
}

async function action(
  repo: Repo,
  company: string,
  record: TradeActionRecord,
): Promise<TradeActionRecord> {
  const fx = record.receipt.fx;
  if (!fx || !("items" in fx) || !lacksEffect(fx.items)) return record;
  const items = filled(fx.items, await actionRule(repo, company, record));
  return { ...record, receipt: { ...record.receipt, fx: { ...fx, items } } };
}

/**
 * Every path that returns a stored receipt (idempotent replays, item action lists, invoice and
 * item details) passes it through here; receipts that already carry directions return as stored.
 */
export const withRealizedEffect = {
  settlement,
  action,
  settlements: (repo: Repo, company: string, receipts: readonly TradeSettlementReceipt[]) =>
    Promise.all(receipts.map((receipt) => settlement(repo, company, receipt))),
  actions: (repo: Repo, company: string, records: readonly TradeActionRecord[]) =>
    Promise.all(records.map((record) => action(repo, company, record))),
};
