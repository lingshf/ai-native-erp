// FG32-B (D1208) AC4: raw rows written straight into migration 039's tables, so a test can check
// the constraints and triggers without the service. Foreign keys are off: the journals written
// here carry only what the settlement trigger reads (id, date, correction edge).
import Database from "better-sqlite3";
import { id } from "./bank-statement-rows.ts";

const hex = (label: string) => label.padEnd(64, "0");
export const accrualRow = {
  kind: "expense",
  name: "Electricity",
  basis: "4,800 kWh × 0.25",
  amount: 120_000,
  period: "2026-01",
  accrualDate: "2026-01-31",
  reversalDate: "2026-02-01",
  balance: "2241",
  pl: "6602",
};
const accrualSql = "INSERT INTO accruals VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,'t')";

/** An accrual whose `label` names its id and command key; its accrual journal is `A`. */
export function insertAccrual(
  db: Database.Database,
  company: string,
  label: string,
  overrides: Partial<typeof accrualRow> & { entry?: string } = {},
) {
  const row = { ...accrualRow, ...overrides };
  return db
    .prepare(accrualSql)
    .run(
      company,
      id(label),
      row.kind,
      row.name,
      row.basis,
      row.amount,
      row.period,
      row.accrualDate,
      row.reversalDate,
      row.balance,
      row.pl,
      id(overrides.entry ?? "A"),
      hex(label),
      hex("f"),
    );
}

/** A journal dated `date`; with `original`, the correction edge from it as well. */
export function insertJournal(
  db: Database.Database,
  company: string,
  label: string,
  date: string,
  original?: { label: string; operation: "reverse" | "replace" },
) {
  db.prepare(
    `INSERT INTO journal_entries(company_id,id,receipt_key,source_ref,accounting_date,period,memo,
       kind,operation,role,posted_at,fingerprint,document_date,tax_date)
     VALUES(?,?,?,?,?,?,'',?,?,?,'t',?,?,?)`,
  ).run(
    company,
    id(label),
    id(label),
    `ACCRUE:${label}`,
    date,
    date.slice(0, 7),
    "normal",
    original?.operation ?? "journal",
    original ? "reversal" : "normal",
    hex("f"),
    date,
    date,
  );
  if (original)
    db.prepare("INSERT INTO journal_corrections VALUES(?,?,?,?)").run(
      company,
      id(original.label),
      id(label),
      original.operation,
    );
}

export function insertSettlement(
  db: Database.Database,
  company: string,
  settlement: { accrual: string; outcome: string; entry: string },
) {
  return db
    .prepare("INSERT INTO accrual_settlements VALUES(?,?,?,?,?,?,'t')")
    .run(
      company,
      id(settlement.accrual),
      settlement.outcome,
      id(settlement.entry),
      hex(settlement.entry),
      hex("f"),
    );
}

/** Accrual journal `A` and one accrual on it inside a transaction that is always rolled back. */
export function withAccrualRows(
  filename: string,
  check: (db: Database.Database, company: string) => void,
): void {
  const db = new Database(filename);
  db.pragma("foreign_keys = OFF");
  try {
    db.exec("BEGIN");
    const company = db.prepare("SELECT company_id FROM accounts LIMIT 1").pluck().get() as string;
    insertJournal(db, company, "A", accrualRow.accrualDate);
    insertAccrual(db, company, "accrual");
    check(db, company);
  } finally {
    db.exec("ROLLBACK");
    db.close();
  }
}
