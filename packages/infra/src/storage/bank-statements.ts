// FG26-A §8: the bank account and statement rows of migration 037. Every table is append-only;
// a statement's status is the kind of its latest event (none, or `reopened`, is open).
import type {
  BankAccountRow,
  BankStatementLineRow,
  BankStatementRepository,
  BankStatementRow,
  BankStatementsAfter,
  StoredBankStatement,
} from "@erp/core/application";
import type { BankStatementStatus } from "@erp/core/contracts/bank-statement";
import { writer } from "./fx-amounts.ts";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;
type Values = (string | number | null)[];

const accountSelect = `SELECT id,account_code,name,command_key,created_at FROM bank_accounts
  WHERE company_id=?`;

const accountView = (row: Row): BankAccountRow => ({
  id: String(row.id),
  accountCode: String(row.account_code),
  name: String(row.name),
  commandKey: String(row.command_key),
  createdAt: String(row.created_at),
});

export const latestEvent = `(SELECT e.kind FROM bank_statement_events e
  WHERE e.company_id=s.company_id AND e.statement_id=s.id ORDER BY e.seq DESC LIMIT 1)`;
export const statementSelect = `SELECT s.id,s.bank_account_id,s.number,s.start_date,s.end_date,
    s.opening_minor,s.closing_minor,s.file_sha256,s.command_key,s.line_count,s.replaces_number,
    s.created_at,${latestEvent} last_event
  FROM bank_statements s WHERE s.company_id=?`;
/** The statement aliased `s` is not voided. */
export const notVoided = `(${latestEvent} IS NOT 'voided')`;

function statusOf(lastEvent: unknown): BankStatementStatus {
  if (lastEvent === "voided" || lastEvent === "completed") return lastEvent;
  return "open";
}

export const statementView = (row: Row): StoredBankStatement => ({
  id: String(row.id),
  bankAccount: String(row.bank_account_id),
  number: String(row.number),
  startDate: String(row.start_date),
  endDate: String(row.end_date),
  openingMinor: Number(row.opening_minor),
  closingMinor: Number(row.closing_minor),
  fileSha256: String(row.file_sha256),
  commandKey: String(row.command_key),
  lineCount: Number(row.line_count),
  replacesNumber: row.replaces_number === null ? null : String(row.replaces_number),
  createdAt: String(row.created_at),
  status: statusOf(row.last_event),
});

const lineView = (row: Row): BankStatementLineRow => ({
  lineNo: Number(row.line_no),
  date: String(row.date),
  amountMinor: Number(row.amount_minor),
  reference: String(row.reference),
  description: String(row.description),
  bankRef: String(row.bank_ref),
});

const insertAccount = writer<BankAccountRow>("bank_accounts", [
  "id",
  "accountCode",
  "name",
  "commandKey",
  "createdAt",
]);
const insertStatement = writer<Omit<BankStatementRow, "bankAccount"> & { bankAccountId: string }>(
  "bank_statements",
  [
    "id",
    "bankAccountId",
    "number",
    "startDate",
    "endDate",
    "openingMinor",
    "closingMinor",
    "fileSha256",
    "commandKey",
    "lineCount",
    "replacesNumber",
    "createdAt",
  ],
);
const insertLines = writer<BankStatementLineRow & { statementId: string }>("bank_statement_lines", [
  "statementId",
  "lineNo",
  "date",
  "amountMinor",
  "reference",
  "description",
  "bankRef",
]);

/** §2: Σ(debit − credit) before `day`, summed in SQLite and read as text so no digit is lost. */
async function ledgerBalanceBefore(db: Db, company: string, accountCode: string, day: string) {
  const [row] = await db.query(
    `SELECT CAST(COALESCE(SUM(l.debit_minor-l.credit_minor),0) AS TEXT) balance
      FROM journal_lines l JOIN journal_entries e ON e.company_id=l.company_id AND e.id=l.entry_id
      WHERE l.company_id=? AND l.period<=? AND l.account_code=? AND e.accounting_date<?`,
    [company, day.slice(0, 7), accountCode, day],
  );
  return BigInt(String(row?.balance ?? "0"));
}

/** §4: a valid match on one of its lines, or an adjustment whose BANK entry is not reversed. */
const liveWork = `SELECT 1 FROM bank_valid_matches m WHERE m.company_id=? AND m.statement_id=?
  UNION ALL SELECT 1 FROM bank_adjustments a WHERE a.company_id=? AND a.statement_id=?
    AND NOT EXISTS (SELECT 1 FROM journal_corrections c
      WHERE c.company_id=a.company_id AND c.original_id=a.entry_id)
  LIMIT 1`;

async function statementsPage(
  db: Db,
  company: string,
  bankAccount: string,
  after: BankStatementsAfter | null,
  limit: number,
) {
  const keyset = after ? " AND (s.start_date,s.id)<(?,?)" : "";
  const values: Values = [company, bankAccount, ...(after ? [after.startDate, after.id] : [])];
  const rows = await db.query(
    `${statementSelect} AND s.bank_account_id=?${keyset}
      ORDER BY s.start_date DESC,s.id DESC LIMIT ?`,
    [...values, limit],
  );
  return rows.map(statementView);
}

async function insertVoid(db: Db, company: string, id: string, at: string) {
  await db.query(
    `INSERT INTO bank_statement_events(company_id,statement_id,seq,kind,recorded_at)
      SELECT ?,?,COALESCE(MAX(seq),0)+1,'voided',? FROM bank_statement_events
      WHERE company_id=? AND statement_id=?`,
    [company, id, at, company, id],
  );
}

export function bankStatementRepository(db: Db): BankStatementRepository {
  const exists = async (sql: string, values: Values) => (await db.query(sql, values)).length > 0;
  const oneAccount = async (sql: string, values: Values) => {
    const [row] = await db.query(sql, values);
    return row === undefined ? null : accountView(row);
  };
  const oneStatement = async (sql: string, values: Values) => {
    const [row] = await db.query(sql, values);
    return row === undefined ? null : statementView(row);
  };
  return {
    bankAccounts: async (company) =>
      (await db.query(`${accountSelect} ORDER BY created_at,id`, [company])).map(accountView),
    bankAccount: (company, id) => oneAccount(`${accountSelect} AND id=?`, [company, id]),
    bankAccountByCode: (company, code) =>
      oneAccount(`${accountSelect} AND account_code=?`, [company, code]),
    insertBankAccount: (company, row) => insertAccount(db, company, [row]),
    bankStatement: (company, id) => oneStatement(`${statementSelect} AND s.id=?`, [company, id]),
    latestBankStatement: (company, bankAccount) =>
      oneStatement(
        `${statementSelect} AND s.bank_account_id=? AND ${notVoided}
          ORDER BY s.start_date DESC,s.id DESC LIMIT 1`,
        [company, bankAccount],
      ),
    bankStatementNumberTaken: (company, bankAccount, number) =>
      exists(
        "SELECT 1 FROM bank_statements WHERE company_id=? AND bank_account_id=? AND number=?",
        [company, bankAccount, number],
      ),
    bankStatementFileTaken: (company, bankAccount, sha256) =>
      exists(
        `SELECT 1 FROM bank_statements s
          WHERE s.company_id=? AND s.bank_account_id=? AND s.file_sha256=? AND ${notVoided}`,
        [company, bankAccount, sha256],
      ),
    bankRefsTaken: async (company, bankAccount, bankRefs) => {
      const rows = await db.query(
        `SELECT DISTINCT l.bank_ref FROM bank_statement_lines l
          JOIN bank_statements s ON s.company_id=l.company_id AND s.id=l.statement_id
          WHERE l.company_id=? AND s.bank_account_id=? AND ${notVoided}
            AND l.bank_ref IN (SELECT value FROM json_each(?))`,
        [company, bankAccount, JSON.stringify(bankRefs)],
      );
      return rows.map((row) => String(row.bank_ref));
    },
    ledgerBalanceBefore: (company, accountCode, day) =>
      ledgerBalanceBefore(db, company, accountCode, day),
    bankStatementHasLiveWork: (company, id) => exists(liveWork, [company, id, company, id]),
    insertBankStatement: async (company, row, lines) => {
      const { bankAccount, ...statement } = row;
      await insertStatement(db, company, [{ ...statement, bankAccountId: bankAccount }]);
      await insertLines(
        db,
        company,
        lines.map((line) => ({ ...line, statementId: row.id })),
      );
    },
    insertBankStatementVoid: (company, id, at) => insertVoid(db, company, id, at),
    bankStatementsPage: (company, bankAccount, after, limit) =>
      statementsPage(db, company, bankAccount, after, limit),
    bankStatementLines: async (company, id, offset, limit) =>
      (
        await db.query(
          `SELECT line_no,date,amount_minor,reference,description,bank_ref FROM bank_statement_lines
            WHERE company_id=? AND statement_id=? ORDER BY line_no LIMIT ? OFFSET ?`,
          [company, id, limit, offset],
        )
      ).map(lineView),
  };
}
