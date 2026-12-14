// FG32-A (D1197) AC4: raw rows written straight into migration 038's tables, so a test can check
// the constraints and triggers without the service. Foreign keys are off: the rows name no real
// accounts or journals.
import Database from "better-sqlite3";
import { id } from "./bank-statement-rows.ts";

const hex = (label: string) => label.padEnd(64, "0");
export const deferralSchedule = {
  kind: "prepaid",
  method: "monthly",
  name: "Insurance",
  total: 120_000,
  start: "2026-01-01",
  end: "2026-03-31",
  periods: 3,
  balance: "1123",
  pl: "6602",
};
const scheduleSql = "INSERT INTO deferral_schedules VALUES(?,?,?,?,?,?,?,?,?,?,?,'J0',?,?,'t')";

/** A schedule whose `label` names its id and command key. */
export function insertSchedule(
  db: Database.Database,
  company: string,
  label: string,
  overrides: Partial<typeof deferralSchedule> = {},
) {
  const row = { ...deferralSchedule, ...overrides };
  return db
    .prepare(scheduleSql)
    .run(
      company,
      id(label),
      row.kind,
      row.method,
      row.name,
      row.total,
      row.start,
      row.end,
      row.periods,
      row.balance,
      row.pl,
      hex(label),
      hex("f"),
    );
}

export function insertPosting(
  db: Database.Database,
  company: string,
  posting: { period: string; attempt: number; label: string; date?: string },
) {
  const date = posting.date ?? `${posting.period}-28`;
  return db
    .prepare("INSERT INTO deferral_postings VALUES(?,?,?,?,?,?,?,?,'t')")
    .run(
      company,
      id("schedule"),
      posting.period,
      posting.attempt,
      posting.label,
      date,
      hex(posting.label),
      hex("f"),
    );
}

export function insertReversal(
  db: Database.Database,
  company: string,
  reversal: { period: string; attempt: number; label: string },
) {
  return db
    .prepare("INSERT INTO deferral_reversals VALUES(?,?,?,?,?,?,?,'t')")
    .run(
      company,
      id("schedule"),
      reversal.period,
      reversal.attempt,
      reversal.label,
      hex(reversal.label),
      hex("f"),
    );
}

/** One schedule with its three lines inside a transaction that is always rolled back. */
export function withDeferralRows(
  filename: string,
  check: (db: Database.Database, company: string) => void,
): void {
  const db = new Database(filename);
  db.pragma("foreign_keys = OFF");
  try {
    db.exec("BEGIN");
    const company = db.prepare("SELECT company_id FROM accounts LIMIT 1").pluck().get() as string;
    insertSchedule(db, company, "schedule");
    const line = db.prepare("INSERT INTO deferral_schedule_lines VALUES(?,?,?,?,1,40000)");
    for (const [index, period] of ["2026-01", "2026-02", "2026-03"].entries())
      line.run(company, id("schedule"), period, index + 1);
    check(db, company);
  } finally {
    db.exec("ROLLBACK");
    db.close();
  }
}
