import type {
  InventoryBalance,
  InventoryInterpretFacts,
  InventoryLayerLine,
  InventoryListQuery,
  InventoryMovementLine,
  InventoryMovementQuery,
  InventoryPageRepository,
} from "@erp/core/application";
import { StorageError } from "@erp/core/application/storage";
import type { Page, PageQuery } from "@erp/core/domain";
import { type InventoryMovementKind, inventoryMovementKinds } from "./inventory-rows.ts";
import { int, str } from "./trade-document-rows.ts";
import type { Connection, Parameters, Row } from "./types.ts";

type Query = Pick<Connection, "query">;

// INV-06 read side (design/inventory-design.md §3, §12). Receipts, sales returns, count surpluses
// and the reversals of issues, purchase returns and count shortages add stock (INV-09 §15.4,
// INV-14 §16.7); every other kind removes it. This is the only place that sign is written down.
const inbound =
  "m.kind IN ('receipt','issue_reversal','sales_return','purchase_return_reversal','count_surplus','count_shortage_reversal')";
export const signedQuantity = `CASE WHEN ${inbound} THEN m.quantity_micros ELSE -m.quantity_micros END`;
const signedCost = `CASE WHEN ${inbound} THEN m.cost_minor ELSE -m.cost_minor END`;
/** Later than any accounting date: "no asOf" reads every movement. */
const noCutoff = "9999-12-31";
/** Sorts after every character a product code may hold ([A-Z0-9_.:-]), so `prefix~` ends the prefix range. */
const prefixEnd = "~";

// One page of stock products by code; parameters (company, cursor, prefix, prefix end, limit).
const stockPage =
  "SELECT code,name FROM trade_products WHERE company_id=? AND type='stock' AND code>? AND code>=? AND code<? ORDER BY code LIMIT ?";
const stockProduct =
  "SELECT code,name FROM trade_products WHERE company_id=? AND code=? AND type='stock'";
// The products' on-hand now: open layers through the partial index (INDEXED BY as in
// inventory-reads.ts). Trailing parameter: company.
const currentOnHand = (products: string) =>
  `WITH p AS (${products}) SELECT p.code,p.name,coalesce(sum(l.remaining_quantity_micros),0) AS quantity,coalesce(sum(l.remaining_cost_minor),0) AS value FROM p LEFT JOIN inventory_layers l INDEXED BY inventory_layers_open ON l.company_id=? AND l.product_id=p.code AND l.remaining_quantity_micros>0 GROUP BY p.code ORDER BY p.code`;
// The products' on-hand as of a day: signed movements up to it. Trailing parameters: company, day.
const onHandAsOf = (products: string) =>
  `WITH p AS (${products}) SELECT p.code,p.name,coalesce(sum(${signedQuantity}),0) AS quantity,coalesce(sum(${signedCost}),0) AS value FROM p LEFT JOIN inventory_movements m INDEXED BY inventory_movements_product_date ON m.company_id=? AND m.product_id=p.code AND m.accounting_date<=? GROUP BY p.code ORDER BY p.code`;
// Invoice movements show their invoice, count movements their count (§16.7).
const movementPage = `SELECT m.sequence,m.kind,m.accounting_date,m.document_id,m.count_id,${signedQuantity} AS quantity,${signedCost} AS value,d.side,d.external_no,c.number AS count_number FROM inventory_movements m INDEXED BY inventory_movements_product_date LEFT JOIN trade_documents d ON d.company_id=m.company_id AND d.document_id=m.document_id LEFT JOIN inventory_counts c ON c.company_id=m.company_id AND c.count_id=m.count_id WHERE m.company_id=? AND m.product_id=? AND (m.accounting_date,m.sequence)>(?,?) AND m.accounting_date<=? ORDER BY m.accounting_date,m.sequence LIMIT ?`;
const balanceThrough = `SELECT coalesce(sum(${signedQuantity}),0) AS quantity,coalesce(sum(${signedCost}),0) AS value FROM inventory_movements m INDEXED BY inventory_movements_product_date WHERE m.company_id=? AND m.product_id=? AND (m.accounting_date,m.sequence)<=(?,?)`;
const layerPage =
  "SELECT l.*,m.accounting_date FROM inventory_layers l INDEXED BY inventory_layers_open JOIN inventory_movements m ON m.sequence=l.sequence WHERE l.company_id=? AND l.product_id=? AND l.remaining_quantity_micros>0 AND l.sequence>? ORDER BY l.sequence LIMIT ?";
// SQLite's integer sum() fails past 2^63, which a kind's turnover can reach while the balance is
// small. Summing each value's high and low 32-bit parts (v = high·2^32 + low; `/` truncates and
// `%` keeps the sign) never does; `exactSum` adds them back in BigInt.
const halves = (value: string, as: string) =>
  `CAST(sum((${value})/4294967296) AS TEXT) AS ${as}_high,CAST(sum((${value})%4294967296) AS TEXT) AS ${as}_low`;
const exactSum = (row: Row, as: string) =>
  BigInt(str(row[`${as}_high`])) * 4294967296n + BigInt(str(row[`${as}_low`]));
// AI-15 (D995): per-kind totals up to a day, never one row per movement. Parameters (company,
// product, day).
const kindTotals = `SELECT m.kind,count(*) AS count,${halves(signedQuantity, "quantity")},${halves(signedCost, "value")} FROM inventory_movements m INDEXED BY inventory_movements_product_date WHERE m.company_id=? AND m.product_id=? AND m.accounting_date<=? GROUP BY m.kind`;
// The first open layers (the layer page from its start) beside the product's layer counts, which
// are found through its movements, since layers are indexed by product only while open. One row
// even with no open layer. Parameters (company, product, company, product, 0, limit).
const layerFacts = `WITH c AS (SELECT count(*) AS total,coalesce(sum(l.remaining_quantity_micros>0),0) AS open FROM inventory_movements m INDEXED BY inventory_movements_product_date JOIN inventory_layers l ON l.company_id=m.company_id AND l.sequence=m.sequence WHERE m.company_id=? AND m.product_id=?), f AS (${layerPage}) SELECT c.total,c.open,f.* FROM c LEFT JOIN f ON 1 ORDER BY f.sequence`;

function balanceRow(row: Row): InventoryBalance {
  return {
    product: str(row.code),
    name: str(row.name),
    quantityMicros: int(row.quantity),
    valueMinor: int(row.value),
  };
}
function layerRow(row: Row): InventoryLayerLine {
  return {
    sequence: int(row.sequence),
    receivedOn: str(row.accounting_date),
    inventoryAccount: str(row.inventory_account),
    originalQuantityMicros: int(row.original_quantity_micros),
    originalCostMinor: int(row.original_cost_minor),
    remainingQuantityMicros: int(row.remaining_quantity_micros),
    remainingCostMinor: int(row.remaining_cost_minor),
  };
}
/** Keeps `limit` of the `limit + 1` fetched rows; the extra row only says another page exists. */
function pageOf<T>(fetched: readonly T[], limit: number, cursorOf: (last: T) => string): Page<T> {
  const items = fetched.slice(0, limit);
  return { items, nextCursor: fetched.length > limit ? cursorOf(items[items.length - 1]) : null };
}
const movementCursorOf = (line: InventoryMovementLine) => `${line.accountingDate}.${line.sequence}`;
/** `YYYY-MM-DD.n` → [day, sequence]; no cursor starts before every movement. */
function movementPosition(cursor: string | undefined): [string, number] {
  if (cursor === undefined) return ["", 0];
  const [day, sequence] = cursor.split(".");
  return [day, Number(sequence)];
}

function movementKind(value: unknown): InventoryMovementKind {
  const kind = inventoryMovementKinds.find((candidate) => candidate === value);
  if (!kind) throw new StorageError("STORAGE_FAILURE");
  return kind;
}
function sideOf(value: unknown): "AP" | "AR" | null {
  if (value !== null && value !== "AP" && value !== "AR") throw new StorageError("STORAGE_FAILURE");
  return value;
}
const nullableStr = (value: unknown) => (value === null ? null : str(value));
/** The signed lines with the running balance, starting from the balance before the page. */
function ledgerLines(rows: readonly Row[], opening: Row | undefined): InventoryMovementLine[] {
  let quantity = opening ? int(opening.quantity) : 0;
  let value = opening ? int(opening.value) : 0;
  return rows.map((row) => {
    quantity += int(row.quantity);
    value += int(row.value);
    return {
      sequence: int(row.sequence),
      kind: movementKind(row.kind),
      accountingDate: str(row.accounting_date),
      documentId: nullableStr(row.document_id),
      side: sideOf(row.side),
      externalNo: nullableStr(row.external_no),
      countId: nullableStr(row.count_id),
      countNumber: nullableStr(row.count_number),
      quantityMicros: int(row.quantity),
      costMinor: int(row.value),
      balanceQuantityMicros: quantity,
      balanceValueMinor: value,
    };
  });
}

async function onHand(
  db: Query,
  products: string,
  params: Parameters,
  company: string,
  asOf: string | undefined,
) {
  const rows =
    asOf === undefined
      ? await db.query(currentOnHand(products), [...params, company])
      : await db.query(onHandAsOf(products), [...params, company, asOf]);
  return rows.map(balanceRow);
}

async function movementLines(
  db: Query,
  company: string,
  product: string,
  query: InventoryMovementQuery,
): Promise<Page<InventoryMovementLine>> {
  const [day, sequence] = movementPosition(query.cursor);
  const [opening] = query.cursor
    ? await db.query(balanceThrough, [company, product, day, sequence])
    : [];
  const params = [company, product, day, sequence, query.asOf ?? noCutoff, query.limit + 1];
  const rows = await db.query(movementPage, params);
  return pageOf(ledgerLines(rows, opening), query.limit, movementCursorOf);
}

async function interpretFacts(
  db: Query,
  company: string,
  product: string,
  asOf: string | undefined,
  layerLimit: number,
): Promise<InventoryInterpretFacts> {
  const kinds = await db.query(kindTotals, [company, product, asOf ?? noCutoff]);
  const rows = await db.query(layerFacts, [company, product, company, product, 0, layerLimit]);
  const [counts] = rows;
  return {
    kinds: kinds.map((row) => ({
      kind: movementKind(row.kind),
      count: int(row.count),
      quantityMicros: exactSum(row, "quantity"),
      costMinor: exactSum(row, "value"),
    })),
    layers: rows.filter((row) => row.sequence !== null).map(layerRow),
    openLayers: int(counts.open),
    exhaustedLayers: int(counts.total) - int(counts.open),
  };
}

export function inventoryPageRepository(db: Query): InventoryPageRepository {
  return {
    async isStockProduct(company, product) {
      return (await db.query(stockProduct, [company, product])).length === 1;
    },
    async inventoryPage(company, query: InventoryListQuery) {
      const prefix = query.prefix ?? "";
      const params = [company, query.cursor ?? "", prefix, prefix + prefixEnd, query.limit + 1];
      const rows = await onHand(db, stockPage, params, company, query.asOf);
      return pageOf(rows, query.limit, (last) => last.product);
    },
    async inventoryBalance(company, product, asOf) {
      const [row] = await onHand(db, stockProduct, [company, product], company, asOf);
      return row ?? null;
    },
    inventoryMovementPage: (company, product, query) => movementLines(db, company, product, query),
    async inventoryLayerPage(company, product, query: PageQuery) {
      const params = [company, product, Number(query.cursor ?? 0), query.limit + 1];
      const rows = await db.query(layerPage, params);
      return pageOf(rows.map(layerRow), query.limit, (last) => String(last.sequence));
    },
    inventoryInterpretFacts: (company, product, asOf, layerLimit) =>
      interpretFacts(db, company, product, asOf, layerLimit),
  };
}
