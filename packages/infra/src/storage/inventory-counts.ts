// INV-14 count storage (design/inventory-design.md §16.1–§16.7). Counts, lines and events are
// insert-only (027 triggers); a count's state is derived from its events by `countStateSql`.
import { StorageError } from "@erp/core/application";
import type { Page } from "@erp/core/domain";
import { signedQuantity } from "./inventory-page.ts";
import { type InventoryMovement, inventoryMovementRow } from "./inventory-rows.ts";
import { int, str } from "./trade-document-rows.ts";
import type { Connection, Row } from "./types.ts";

type Query = Pick<Connection, "query">;

export const inventoryCountStates = ["submitted", "posted", "rejected", "cancelled"] as const;
export type InventoryCountState = (typeof inventoryCountStates)[number];
export type InventoryCountEventKind = "approved" | "rejected" | "cancelled";

export interface InventoryCountHeader {
  company: string;
  countId: string;
  number: string;
  countDate: string;
  note: string;
  commandHash: string;
  recordedAt: string;
}
export interface InventoryCountLine {
  lineNo: number;
  product: string;
  bookQuantityMicros: number;
  countedQuantityMicros: number;
  surplusCostMinor: number | null;
}
export interface InventoryCountEvent {
  company: string;
  countId: string;
  kind: InventoryCountEventKind;
  accountingDate: string | null;
  journalId: string | null;
  reason: string | null;
  receiptKey: string;
  recordedAt: string;
}
export interface InventoryCountSummary extends InventoryCountHeader {
  state: InventoryCountState;
  lineCount: number;
  differenceCount: number;
  /** The approved event's accounting date; null until the count is posted. */
  accountingDate: string | null;
}
export interface InventoryLatestLayer {
  sequence: number;
  originalQuantityMicros: number;
  originalCostMinor: number;
}

// D752: one local operator acting in two simulated roles.
const preparedRole = "simulated-preparer";
const approverRole = "simulated-approver";
const localActor = "LOCAL";
/** Same bound as the existing `IN (...)` batch reads. */
const productChunk = 500;
/** Sorts after every count number (`SC-` and six digits), so it starts the newest-first page. */
const beforeEveryNumber = "~";

const eventOf = (kind: InventoryCountEventKind) =>
  `EXISTS (SELECT 1 FROM inventory_count_events e WHERE e.company_id=c.company_id AND e.count_id=c.count_id AND e.kind='${kind}')`;
/** §16.1 D751: the one place a count's state is derived (over `inventory_counts c`). */
export const countStateSql = `CASE WHEN ${eventOf("cancelled")} THEN 'cancelled' WHEN ${eventOf("approved")} THEN 'posted' WHEN ${eventOf("rejected")} THEN 'rejected' ELSE 'submitted' END`;

const insertHeader =
  "INSERT INTO inventory_counts(company_id,count_id,number,count_date,note,prepared_role,actor,command_hash,recorded_at) VALUES (?,?,?,?,?,?,?,?,?)";
const insertLine =
  "INSERT INTO inventory_count_lines(company_id,count_id,line_no,product_id,book_quantity_micros,counted_quantity_micros,surplus_cost_minor) VALUES (?,?,?,?,?,?,?)";
const insertEvent =
  "INSERT INTO inventory_count_events(company_id,count_id,kind,role,actor,accounting_date,journal_id,reason,receipt_key,recorded_at) VALUES (?,?,?,?,?,?,?,?,?,?)";
const summaryColumns = `c.*,${countStateSql} AS state,
  (SELECT count(*) FROM inventory_count_lines l WHERE l.company_id=c.company_id AND l.count_id=c.count_id) AS line_count,
  (SELECT count(*) FROM inventory_count_lines l WHERE l.company_id=c.company_id AND l.count_id=c.count_id AND l.counted_quantity_micros<>l.book_quantity_micros) AS difference_count,
  (SELECT e.accounting_date FROM inventory_count_events e WHERE e.company_id=c.company_id AND e.count_id=c.count_id AND e.kind='approved') AS posted_on`;
const countById = `SELECT ${summaryColumns} FROM inventory_counts c WHERE c.company_id=? AND c.count_id=?`;
const eventsOf =
  "SELECT * FROM inventory_count_events WHERE company_id=? AND count_id=? ORDER BY recorded_at,kind";
// Newest first by number; parameters (company, cursor, state, state, limit).
const countsPage = `SELECT * FROM (SELECT ${summaryColumns} FROM inventory_counts c WHERE c.company_id=? AND c.number<?) WHERE ? IS NULL OR state=? ORDER BY number DESC LIMIT ?`;
// Parameters (company, count, after line, only differences, limit).
const linesPage =
  "SELECT * FROM inventory_count_lines WHERE company_id=? AND count_id=? AND line_no>? AND (?=0 OR counted_quantity_micros<>book_quantity_micros) ORDER BY line_no LIMIT ?";
const movementsOfCount =
  "SELECT * FROM inventory_movements INDEXED BY inventory_movements_count WHERE company_id=? AND count_id=? ORDER BY sequence";

const placeholders = (values: readonly unknown[]) => values.map(() => "?").join(",");
// §16.3: the same signed basis as the inventory page `asOf`. Trailing parameters: company, day.
const bookQuantities = `SELECT p.value AS product,coalesce(sum(${signedQuantity}),0) AS quantity FROM (SELECT value FROM json_each(?)) p LEFT JOIN inventory_movements m INDEXED BY inventory_movements_product_date ON m.company_id=? AND m.product_id=p.value AND m.accounting_date<=? GROUP BY p.value`;
// §16.5: per product the layer with the largest sequence made by a receipt, a sales return or a
// count surplus, exhausted or not. SQLite takes the bare columns from the row holding max().
const latestLayersOf = (products: readonly string[]) =>
  `SELECT l.product_id,max(l.sequence) AS sequence,l.original_quantity_micros,l.original_cost_minor FROM inventory_layers l JOIN inventory_movements m ON m.sequence=l.sequence WHERE l.company_id=? AND l.product_id IN (${placeholders(products)}) AND m.kind IN ('receipt','sales_return','count_surplus') GROUP BY l.product_id`;

function chunks<T>(values: readonly T[]): T[][] {
  const result: T[][] = [];
  for (let start = 0; start < values.length; start += productChunk)
    result.push(values.slice(start, start + productChunk));
  return result;
}
const nullableStr = (value: unknown) => (value === null ? null : str(value));
function stateOf(value: unknown): InventoryCountState {
  const state = inventoryCountStates.find((candidate) => candidate === value);
  if (!state) throw new StorageError("STORAGE_FAILURE");
  return state;
}
function eventKind(value: unknown): InventoryCountEventKind {
  if (value !== "approved" && value !== "rejected" && value !== "cancelled")
    throw new StorageError("STORAGE_FAILURE");
  return value;
}

function summaryRow(row: Row): InventoryCountSummary {
  return {
    company: str(row.company_id),
    countId: str(row.count_id),
    number: str(row.number),
    countDate: str(row.count_date),
    note: str(row.note),
    commandHash: str(row.command_hash),
    recordedAt: str(row.recorded_at),
    state: stateOf(row.state),
    lineCount: int(row.line_count),
    differenceCount: int(row.difference_count),
    accountingDate: nullableStr(row.posted_on),
  };
}
function lineRow(row: Row): InventoryCountLine {
  return {
    lineNo: int(row.line_no),
    product: str(row.product_id),
    bookQuantityMicros: int(row.book_quantity_micros),
    countedQuantityMicros: int(row.counted_quantity_micros),
    surplusCostMinor: row.surplus_cost_minor === null ? null : int(row.surplus_cost_minor),
  };
}
function eventRow(row: Row): InventoryCountEvent {
  return {
    company: str(row.company_id),
    countId: str(row.count_id),
    kind: eventKind(row.kind),
    accountingDate: nullableStr(row.accounting_date),
    journalId: nullableStr(row.journal_id),
    reason: nullableStr(row.reason),
    receiptKey: str(row.receipt_key),
    recordedAt: str(row.recorded_at),
  };
}
function pageOf<T>(fetched: readonly T[], limit: number, cursorOf: (last: T) => string): Page<T> {
  const items = fetched.slice(0, limit);
  return { items, nextCursor: fetched.length > limit ? cursorOf(items[items.length - 1]) : null };
}

async function insertCount(
  db: Query,
  header: InventoryCountHeader,
  lines: readonly InventoryCountLine[],
) {
  const { company, countId } = header;
  await db.query(insertHeader, [
    ...[company, countId, header.number, header.countDate, header.note],
    ...[preparedRole, localActor, header.commandHash, header.recordedAt],
  ]);
  for (const line of lines) {
    const { lineNo, product, bookQuantityMicros, countedQuantityMicros, surplusCostMinor } = line;
    const values = [lineNo, product, bookQuantityMicros, countedQuantityMicros, surplusCostMinor];
    await db.query(insertLine, [company, countId, ...values]);
  }
}

async function insertCountEvent(db: Query, event: InventoryCountEvent) {
  await db.query(insertEvent, [
    ...[event.company, event.countId, event.kind, approverRole, localActor],
    ...[event.accountingDate, event.journalId, event.reason, event.receiptKey, event.recordedAt],
  ]);
}

async function bookAsOf(db: Query, company: string, products: readonly string[], day: string) {
  const book = new Map<string, number>();
  for (const chunk of chunks(products)) {
    const rows = await db.query(bookQuantities, [JSON.stringify(chunk), company, day]);
    for (const row of rows) book.set(str(row.product), int(row.quantity));
  }
  return book;
}

async function latestLayers(db: Query, company: string, products: readonly string[]) {
  const layers = new Map<string, InventoryLatestLayer>();
  for (const chunk of chunks(products)) {
    for (const row of await db.query(latestLayersOf(chunk), [company, ...chunk]))
      layers.set(str(row.product_id), {
        sequence: int(row.sequence),
        originalQuantityMicros: int(row.original_quantity_micros),
        originalCostMinor: int(row.original_cost_minor),
      });
  }
  return layers;
}

export interface InventoryCountPageQuery {
  state?: InventoryCountState;
  cursor?: string;
  limit: number;
}
export interface InventoryCountLinesQuery {
  cursor?: string;
  onlyDifferences: boolean;
  limit: number;
}

/** The count storage port that INV-15 and INV-17 build on. */
export function inventoryCountStore(db: Query) {
  return {
    insertCount: (header: InventoryCountHeader, lines: readonly InventoryCountLine[]) =>
      insertCount(db, header, lines),
    insertCountEvent: (event: InventoryCountEvent) => insertCountEvent(db, event),
    async readCount(company: string, countId: string) {
      const [row] = await db.query(countById, [company, countId]);
      if (!row) return null;
      const events = await db.query(eventsOf, [company, countId]);
      return { ...summaryRow(row), events: events.map(eventRow) };
    },
    async countLines(company: string, countId: string, query: InventoryCountLinesQuery) {
      const after = Number(query.cursor ?? 0);
      const only = query.onlyDifferences ? 1 : 0;
      const rows = await db.query(linesPage, [company, countId, after, only, query.limit + 1]);
      return pageOf(rows.map(lineRow), query.limit, (last) => String(last.lineNo));
    },
    async countPage(company: string, query: InventoryCountPageQuery) {
      const state = query.state ?? null;
      const cursor = query.cursor ?? beforeEveryNumber;
      const rows = await db.query(countsPage, [company, cursor, state, state, query.limit + 1]);
      return pageOf(rows.map(summaryRow), query.limit, (last) => last.number);
    },
    bookAsOf: (company: string, products: readonly string[], day: string) =>
      bookAsOf(db, company, products, day),
    latestLayers: (company: string, products: readonly string[]) =>
      latestLayers(db, company, products),
    async countMovements(company: string, countId: string): Promise<InventoryMovement[]> {
      return (await db.query(movementsOfCount, [company, countId])).map(inventoryMovementRow);
    },
  };
}
