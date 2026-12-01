// INV-14: raw count rows for the 027 migration and count storage tests (design/inventory-design.md
// §16.7). Fixed recorded_at and caller-chosen ids, no clock (task "夹具时间与 ID").
import type Database from "better-sqlite3";

export const countCompany = "DEFAULT";
export const countRecordedAt = "2026-06-30T00:00:00.000Z";
export const countDate = "2026-06-30";
type Row = Record<string, unknown>;

/** Count header `id` numbered `number` on countDate. */
export function insertCountRow(db: Database.Database, id: string, number: string) {
  db.prepare(
    "INSERT INTO inventory_counts VALUES (?,?,?,?,'','simulated-preparer','LOCAL',?,?)",
  ).run(countCompany, id, number, countDate, "a".repeat(64), countRecordedAt);
}
/** Line `lineNo` of count `id`: book 5, counted `countedUnits` of `product`. */
export function insertCountLineRow(
  db: Database.Database,
  id: string,
  { lineNo = 1, product = "BOLT", countedUnits = 4 } = {},
) {
  db.prepare("INSERT INTO inventory_count_lines VALUES (?,?,?,?,5000000,?,NULL)").run(
    ...[countCompany, id, lineNo, product, countedUnits * 1_000_000],
  );
}
/** Event `kind` of count `id`; a rejection has a reason and no date or journal. */
export function insertCountEventRow(
  db: Database.Database,
  id: string,
  kind: "approved" | "rejected" | "cancelled",
  journal: string | null = null,
) {
  const rejected = kind === "rejected";
  db.prepare(
    "INSERT INTO inventory_count_events VALUES (?,?,?,'simulated-approver','LOCAL',?,?,?,?,?)",
  ).run(
    ...[countCompany, id, kind, rejected ? null : countDate, journal, rejected ? "wrong" : null],
    ...[`${id}-${kind}`, countRecordedAt],
  );
}

const movementColumns = [
  "company_id",
  "kind",
  "product_id",
  "accounting_date",
  "document_id",
  "line_id",
  "quantity_micros",
  "cost_minor",
  "journal_id",
  "reverses_sequence",
  "count_id",
  "count_line_no",
];
const insertMovement = `INSERT INTO inventory_movements(${movementColumns}) VALUES(${movementColumns.map((c) => `@${c}`)})`;
/** A count movement of 1 BOLT for 100 on countDate from line 1 of `countId`; returns its sequence. */
export function insertCountMovementRow(
  db: Database.Database,
  countId: string,
  journal: string,
  changes: Row = {},
): number {
  const row: Row = {
    company_id: countCompany,
    kind: "count_shortage",
    product_id: "BOLT",
    accounting_date: countDate,
    document_id: null,
    line_id: null,
    quantity_micros: 1_000_000,
    cost_minor: 100,
    journal_id: journal,
    reverses_sequence: null,
    count_id: countId,
    count_line_no: 1,
    ...changes,
  };
  return Number(db.prepare(insertMovement).run(row).lastInsertRowid);
}

/** Runs `write` and undoes it, rethrowing what it threw. */
export function undone(db: Database.Database, write: () => void) {
  db.exec("SAVEPOINT attempt");
  try {
    write();
  } finally {
    db.exec("ROLLBACK TO attempt; RELEASE attempt");
  }
}
