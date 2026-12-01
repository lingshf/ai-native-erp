// FX-06 (fx design §6.2–§6.6, §13.3): foreign settlements and actions read their items' H and U
// as of a cutoff through the FX-04 readers, read a source's own rows back for reversal mirrors, and
// write their side-table rows through the FX-04 writers in foreign-key order.
import {
  FxError,
  type FxActionRows,
  type FxSettlementRepository,
  type FxSettlementRows,
  type FxUnrealizedRow,
} from "@erp/core/application";
import {
  insertFxActionItemAmounts,
  insertFxSettlementAmounts,
  insertFxUnrealizedEntries,
  insertJournalLineCurrency,
  type FxUnrealizedEntry,
} from "./fx-amounts.ts";
import {
  fxItemConsumed,
  fxItemHeld,
  fxItemsMissingSource,
  fxUnrealizedBuckets,
} from "./fx-amounts-reads.ts";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;
const amount = (value: unknown) => Number(value);

/** One FX_ITEM_SOURCE_MISSING for every listed item without H₀, in the listed order. */
async function assertFxItemSources(
  db: Db,
  company: string,
  cutoff: string,
  itemIds: readonly string[],
): Promise<void> {
  const missing: string[] = [];
  for (const itemId of itemIds)
    missing.push(...(await fxItemsMissingSource(db, company, cutoff, { itemId })));
  if (missing.length > 0)
    throw new FxError("FX_ITEM_SOURCE_MISSING", {
      itemIds: missing.slice(0, 20).join(","),
      count: String(missing.length),
    });
}

const shareRow = (row: Row) => ({
  itemId: String(row.item_id),
  histAccMinor: amount(row.hist_acc_minor),
  unrealizedAccMinor: amount(row.unrealized_acc_minor),
  realizedAccMinor: amount(row.realized_acc_minor),
});

async function fxSettlementRows(db: Db, company: string, settlementId: string) {
  const rows = await db.query(
    "SELECT * FROM fx_settlement_amounts WHERE company_id=? AND settlement_id=? ORDER BY item_id",
    [company, settlementId],
  );
  return rows.map((row) => ({
    ...shareRow(row),
    paidAccMinor: amount(row.paid_acc_minor),
    discountAccMinor: amount(row.discount_acc_minor),
  }));
}

async function fxActionItemRows(db: Db, company: string, actionId: string) {
  const rows = await db.query(
    "SELECT * FROM fx_action_item_amounts WHERE company_id=? AND action_id=? ORDER BY item_id",
    [company, actionId],
  );
  return rows.map(shareRow);
}

async function fxUnrealizedBySource(
  db: Db,
  company: string,
  itemIds: readonly string[],
  sourceKind: FxUnrealizedEntry["sourceKind"],
  sourceId: string,
): Promise<FxUnrealizedRow[]> {
  const found: FxUnrealizedRow[] = [];
  for (const itemId of itemIds) {
    const rows = await db.query(
      `SELECT * FROM fx_unrealized_entries WHERE company_id=? AND item_id=?
        AND source_kind=? AND source_id=? ORDER BY pl_account,dimension_key`,
      [company, itemId, sourceKind, sourceId],
    );
    for (const row of rows)
      found.push({
        itemId,
        plAccount: String(row.pl_account),
        dimensionKey: String(row.dimension_key),
        amountAccMinor: amount(row.amount_acc_minor),
      });
  }
  return found;
}

async function fxJournalLineCurrency(db: Db, company: string, entryId: string) {
  const rows = await db.query(
    "SELECT * FROM journal_line_currency WHERE company_id=? AND entry_id=? ORDER BY line_no",
    [company, entryId],
  );
  return rows.map((row) => ({
    entryId,
    lineNo: amount(row.line_no),
    account: String(row.account),
    currency: String(row.currency),
    debitTxnMinor: amount(row.debit_txn_minor),
    creditTxnMinor: amount(row.credit_txn_minor),
    rateE8: amount(row.rate_e8),
    factor: amount(row.factor),
  }));
}

const unrealizedEntries = (
  rows: readonly FxUnrealizedRow[],
  sourceKind: FxUnrealizedEntry["sourceKind"],
  sourceId: string,
  effectiveDate: string,
): FxUnrealizedEntry[] => rows.map((row) => ({ ...row, sourceKind, sourceId, effectiveDate }));

async function insertFxSettlementRows(db: Db, company: string, rows: FxSettlementRows) {
  const { settlementId, snapshot, effectiveDate } = rows;
  await insertFxSettlementAmounts(
    db,
    company,
    rows.items.map((item) => ({ settlementId, ...snapshot, ...item })),
  );
  const entries = unrealizedEntries(rows.unrealized, "settlement", settlementId, effectiveDate);
  await insertFxUnrealizedEntries(db, company, entries);
  await insertJournalLineCurrency(db, company, rows.journalLines);
}

async function insertFxActionRows(db: Db, company: string, rows: FxActionRows) {
  const { actionId, effectiveDate } = rows;
  await insertFxActionItemAmounts(
    db,
    company,
    rows.items.map((item) => ({ actionId, ...item })),
  );
  const entries = unrealizedEntries(rows.unrealized, "action", actionId, effectiveDate);
  await insertFxUnrealizedEntries(db, company, entries);
  await insertJournalLineCurrency(db, company, rows.journalLines);
}

export function fxSettlementRepository(db: Db): FxSettlementRepository {
  return {
    fxItemHeld: (company, itemId) => fxItemHeld(db, company, itemId),
    fxItemConsumed: (company, itemId, cutoff) => fxItemConsumed(db, company, itemId, cutoff),
    fxUnrealizedBuckets: (company, itemId, cutoff) =>
      fxUnrealizedBuckets(db, company, itemId, cutoff),
    assertFxItemSources: (company, cutoff, itemIds) =>
      assertFxItemSources(db, company, cutoff, itemIds),
    fxSettlementRows: (company, settlementId) => fxSettlementRows(db, company, settlementId),
    fxActionItemRows: (company, actionId) => fxActionItemRows(db, company, actionId),
    fxUnrealizedBySource: (company, itemIds, sourceKind, sourceId) =>
      fxUnrealizedBySource(db, company, itemIds, sourceKind, sourceId),
    fxJournalLineCurrency: (company, entryId) => fxJournalLineCurrency(db, company, entryId),
    insertFxSettlementRows: (company, rows) => insertFxSettlementRows(db, company, rows),
    insertFxActionRows: (company, rows) => insertFxActionRows(db, company, rows),
  };
}
