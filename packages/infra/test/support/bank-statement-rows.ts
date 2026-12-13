// FG26 (D1178) AC4: raw rows written straight into migration 037's tables, so a test can check
// the constraints and triggers without the service.
import Database from "better-sqlite3";

/** A 36-character id that keeps its label readable in failures. */
export const id = (label: string) => label.padEnd(36, "-");
const sha = "a".repeat(64);
const statementSql = "INSERT INTO bank_statements VALUES(?,?,?,?,?,?,?,?,?,?,?,NULL,'t')";
export const march = { start: "2026-03-01", end: "2026-03-31", opening: 0, closing: 100, lines: 1 };

/** A statement on the seeded account; `label` names its id and command key. */
export function insertStatement(
  db: Database.Database,
  company: string,
  label: string,
  number: string,
  overrides: Partial<typeof march> = {},
) {
  const { start, end, opening, closing, lines } = { ...march, ...overrides };
  return db
    .prepare(statementSql)
    .run(
      company,
      id(label),
      id("account"),
      number,
      start,
      end,
      opening,
      closing,
      sha,
      id(label),
      lines,
    );
}

/** One bank account, statement and line inside a transaction that is always rolled back. */
export function withBankRows(
  filename: string,
  check: (db: Database.Database, company: string) => void,
  foreignKeys = true,
): void {
  const db = new Database(filename);
  db.pragma(`foreign_keys = ${foreignKeys ? "ON" : "OFF"}`);
  try {
    db.exec("BEGIN");
    const { company_id: company, code } = db
      .prepare("SELECT company_id,code FROM accounts ORDER BY company_id,code LIMIT 1")
      .get() as { company_id: string; code: string };
    db.prepare("INSERT INTO bank_accounts VALUES(?,?,?,'Main',?,'t')").run(
      company,
      id("account"),
      code,
      id("account-key"),
    );
    insertStatement(db, company, "statement", "2026-03");
    db.prepare("INSERT INTO bank_statement_lines VALUES(?,?,1,'2026-03-02',100,'','','B-1')").run(
      company,
      id("statement"),
    );
    check(db, company);
  } finally {
    db.exec("ROLLBACK");
    db.close();
  }
}

/** One row in each of the five tables the seed leaves empty (foreign keys off); the match comes
 * first because a live adjustment on the line would block it. */
export function fillEveryTable(db: Database.Database, company: string): void {
  const statement = id("statement");
  db.prepare("INSERT INTO bank_matches VALUES(?,?,?,1,'J1',1,'manual',NULL,0,0,'LOCAL','t')").run(
    company,
    id("match"),
    statement,
  );
  db.prepare("INSERT INTO bank_match_events VALUES(?,?,1,'unmatched','t')").run(
    company,
    id("match"),
  );
  db.prepare("INSERT INTO bank_adjustments VALUES(?,?,?,1,'fee','1002','A1',?)").run(
    company,
    id("adjustment"),
    statement,
    sha,
  );
  db.prepare("INSERT INTO bank_adjustment_reversals VALUES(?,?,'R1',?)").run(
    company,
    id("adjustment"),
    sha,
  );
  db.prepare(
    "INSERT INTO bank_statement_events VALUES(?,?,1,'voided',NULL,NULL,NULL,NULL,'t')",
  ).run(company, statement);
}
