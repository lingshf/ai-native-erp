// fx design §13.3 (FX-04): batch inserts into the insert-only accounting-currency side tables.
// Callers (FX-05/06/07) pass amounts already converted; the tables' CHECKs, foreign keys and
// triggers reject anything inconsistent. Sign conventions: `histAccMinor` is the H share consumed
// (negative restores it); `amountAccMinor` is signed in the item's direction (positive = book
// value increases).
import type { Connection, Parameters } from "./types.ts";

/** The fx_rates row a converted amount was taken from. */
export interface FxRateSnapshot {
  readonly rateType: "spot" | "closing";
  readonly currency: string;
  readonly validFrom: string;
  readonly version: number;
  readonly rateE8: number;
  readonly factor: number;
}
export interface FxDocumentAmounts extends FxRateSnapshot {
  readonly documentId: string;
  readonly netAccMinor: number;
  readonly taxAccMinor: number;
  readonly grossAccMinor: number;
}
export interface FxDocumentLineAmounts {
  readonly documentId: string;
  readonly lineId: string;
  readonly netAccMinor: number;
  readonly deductibleTaxAccMinor: number;
  readonly expenseTaxAccMinor: number;
  readonly grossAccMinor: number;
}
export interface FxItemAmounts extends FxRateSnapshot {
  readonly itemId: string;
  readonly grossAccMinor: number;
  readonly netAccMinor: number;
  readonly taxAccMinor: number;
}
export interface FxSettlementAmounts extends FxRateSnapshot {
  readonly settlementId: string;
  readonly itemId: string;
  readonly histAccMinor: number;
  readonly unrealizedAccMinor: number;
  readonly paidAccMinor: number;
  readonly discountAccMinor: number;
  readonly realizedAccMinor: number;
}
export interface FxActionItemAmounts {
  readonly actionId: string;
  readonly itemId: string;
  readonly histAccMinor: number;
  readonly unrealizedAccMinor: number;
  readonly realizedAccMinor: number;
}
export interface FxUnrealizedEntry {
  readonly itemId: string;
  readonly sourceKind: "revaluation" | "settlement" | "action";
  readonly sourceId: string;
  readonly plAccount: string;
  readonly dimensionKey: string;
  readonly effectiveDate: string;
  readonly amountAccMinor: number;
}
export interface JournalLineCurrency {
  readonly entryId: string;
  readonly lineNo: number;
  readonly account: string;
  readonly currency: string;
  readonly debitTxnMinor: number;
  readonly creditTxnMinor: number;
  readonly rateE8: number;
  readonly factor: number;
}

type Db = Pick<Connection, "query">;
type Row = Readonly<Record<string, string | number>>;
const snapshotKeys = ["rateType", "currency", "validFrom", "version", "rateE8", "factor"] as const;
// Keeps every statement far below SQLite's 32,766 bound variables.
const rowsPerStatement = 500;
const column = (key: string) => key.replace(/[A-Z]/gu, (letter) => `_${letter.toLowerCase()}`);

/** An insert into `table` whose columns are the snake_case of `keys`, batched per statement. */
export function writer<R extends object>(table: string, keys: readonly (keyof R & string)[]) {
  const columns = ["company_id", ...keys.map(column)];
  const tuple = `(${columns.map(() => "?").join(",")})`;
  return async (db: Db, company: string, rows: readonly R[]): Promise<void> => {
    for (let start = 0; start < rows.length; start += rowsPerStatement) {
      const batch = rows.slice(start, start + rowsPerStatement) as unknown as readonly Row[];
      await db.query(
        `INSERT INTO ${table}(${columns.join(",")}) VALUES ${batch.map(() => tuple).join(",")}`,
        batch.flatMap((row): Parameters => [company, ...keys.map((key) => row[key] as string)]),
      );
    }
  };
}

export const insertFxDocumentAmounts = writer<FxDocumentAmounts>("fx_document_amounts", [
  "documentId",
  ...snapshotKeys,
  "netAccMinor",
  "taxAccMinor",
  "grossAccMinor",
]);
export const insertFxDocumentLineAmounts = writer<FxDocumentLineAmounts>(
  "fx_document_line_amounts",
  [
    "documentId",
    "lineId",
    "netAccMinor",
    "deductibleTaxAccMinor",
    "expenseTaxAccMinor",
    "grossAccMinor",
  ],
);
export const insertFxItemAmounts = writer<FxItemAmounts>("fx_item_amounts", [
  "itemId",
  ...snapshotKeys,
  "grossAccMinor",
  "netAccMinor",
  "taxAccMinor",
]);
export const insertFxSettlementAmounts = writer<FxSettlementAmounts>("fx_settlement_amounts", [
  "settlementId",
  "itemId",
  ...snapshotKeys,
  "histAccMinor",
  "unrealizedAccMinor",
  "paidAccMinor",
  "discountAccMinor",
  "realizedAccMinor",
]);
export const insertFxActionItemAmounts = writer<FxActionItemAmounts>("fx_action_item_amounts", [
  "actionId",
  "itemId",
  "histAccMinor",
  "unrealizedAccMinor",
  "realizedAccMinor",
]);
const insertUnrealizedRows = writer<FxUnrealizedEntry>("fx_unrealized_entries", [
  "itemId",
  "sourceKind",
  "sourceId",
  "plAccount",
  "dimensionKey",
  "effectiveDate",
  "amountAccMinor",
]);
type FxUnrealizedSource = Pick<FxUnrealizedEntry, "sourceKind" | "sourceId" | "effectiveDate">;
type BalanceKey = Pick<FxUnrealizedEntry, "itemId" | "plAccount" | "dimensionKey">;
const sourceColumns = "company_id,source_kind,source_id,effective_date";
const balanceKey = "company_id,item_id,pl_account,dimension_key";
/** The sources of `entries`, once each; a source already written is kept as it is. */
async function insertSources(db: Db, company: string, entries: readonly FxUnrealizedSource[]) {
  const unique = new Map(
    entries.map((row) => [JSON.stringify([row.sourceKind, row.sourceId, row.effectiveDate]), row]),
  );
  const sources = [...unique.values()];
  for (let start = 0; start < sources.length; start += rowsPerStatement) {
    const batch = sources.slice(start, start + rowsPerStatement);
    await db.query(
      `INSERT OR IGNORE INTO fx_unrealized_sources(${sourceColumns})
        VALUES ${batch.map(() => "(?,?,?,?)").join(",")}`,
      batch.flatMap((row) => [company, row.sourceKind, row.sourceId, row.effectiveDate]),
    );
  }
}

/** Adds `entries` to the U balances, summed per key, then drops the balances they bring to 0. */
async function addToBalances(db: Db, company: string, entries: readonly FxUnrealizedEntry[]) {
  const sums = new Map<string, BalanceKey & { amount: number }>();
  for (const { itemId, plAccount, dimensionKey, amountAccMinor } of entries) {
    const key = JSON.stringify([itemId, plAccount, dimensionKey]);
    const sum = sums.get(key) ?? { itemId, plAccount, dimensionKey, amount: 0 };
    sums.set(key, { ...sum, amount: sum.amount + amountAccMinor });
  }
  const rows = [...sums.values()];
  for (let start = 0; start < rows.length; start += rowsPerStatement) {
    const batch = rows.slice(start, start + rowsPerStatement);
    const keys = batch.flatMap((row) => [row.itemId, row.plAccount, row.dimensionKey]);
    await db.query(
      `INSERT INTO fx_unrealized_balances(${balanceKey},amount_acc_minor)
        VALUES ${batch.map(() => "(?,?,?,?,?)").join(",")} ON CONFLICT(${balanceKey})
        DO UPDATE SET amount_acc_minor=amount_acc_minor+excluded.amount_acc_minor`,
      batch.flatMap((row) => [company, row.itemId, row.plAccount, row.dimensionKey, row.amount]),
    );
    await db.query(
      `DELETE FROM fx_unrealized_balances WHERE company_id=? AND amount_acc_minor=0
        AND (item_id,pl_account,dimension_key) IN (VALUES ${batch.map(() => "(?,?,?)").join(",")})`,
      [company, ...keys],
    );
  }
}

/**
 * FX-12 (D820): U rows with their sources, added to the U balances in the same transaction. The
 * balances change by the rows written here, so a failed row insert leaves them as they were.
 */
export async function insertFxUnrealizedEntries(
  db: Db,
  company: string,
  entries: readonly FxUnrealizedEntry[],
): Promise<void> {
  await insertSources(db, company, entries);
  await insertUnrealizedRows(db, company, entries);
  await addToBalances(db, company, entries);
}
export const insertJournalLineCurrency = writer<JournalLineCurrency>("journal_line_currency", [
  "entryId",
  "lineNo",
  "account",
  "currency",
  "debitTxnMinor",
  "creditTxnMinor",
  "rateE8",
  "factor",
]);
