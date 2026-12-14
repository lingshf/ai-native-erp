// FG26-B §5, §7: the bank account's journal lines — match candidates, and the reconciliation sums
// and outstanding items. "Matched" is always the view `bank_valid_matches` (§5).
import type {
  BankJournalLine,
  BankMatchScope,
  CandidatePageQuery,
  DateWindow,
  MatchCandidate,
  OutstandingAfter,
  ReconciliationSums,
} from "@erp/core/application";
import { notVoided } from "./bank-statements.ts";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;
type Values = (string | number | null)[];

const journalLineSelect = (
  extra = "",
) => `SELECT ${extra}l.entry_id,l.line_no,e.accounting_date date,
    l.debit_minor-l.credit_minor amount_minor,e.source_ref,e.memo
  FROM journal_lines l JOIN journal_entries e ON e.company_id=l.company_id AND e.id=l.entry_id`;

/** §5: not a reversal, not a BANK entry, not a corrected original, and not validly matched. */
const isCandidate = `(e.role<>'reversal'
  AND NOT EXISTS (SELECT 1 FROM receipts r WHERE r.company_id=e.company_id
    AND r.idempotency_key=e.receipt_key AND json_extract(r.result,'$.module') IS 'BANK')
  AND NOT EXISTS (SELECT 1 FROM journal_corrections c
    WHERE c.company_id=e.company_id AND c.original_id=e.id)
  AND NOT EXISTS (SELECT 1 FROM bank_valid_matches v WHERE v.company_id=l.company_id
    AND v.journal_entry_id=l.entry_id AND v.journal_line_no=l.line_no))`;

const candidateView = (row: Row): MatchCandidate => ({
  entryId: String(row.entry_id),
  lineNo: Number(row.line_no),
  date: String(row.date),
  amountMinor: Number(row.amount_minor),
  sourceRef: String(row.source_ref),
  memo: String(row.memo),
});

/** The account's candidate journal lines dated in [from, to]. */
function inWindow(company: string, accountCode: string, window: DateWindow): [string, Values] {
  return [
    `l.company_id=? AND l.account_code=? AND l.period BETWEEN ? AND ?
      AND e.accounting_date BETWEEN ? AND ? AND ${isCandidate}`,
    [company, accountCode, window.from.slice(0, 7), window.to.slice(0, 7), window.from, window.to],
  ];
}

async function candidates(db: Db, company: string, accountCode: string, window: DateWindow) {
  const [where, values] = inWindow(company, accountCode, window);
  const rows = await db.query(`${journalLineSelect()} WHERE ${where}`, values);
  return rows.map(candidateView);
}

/** §5 manual match: one page of a line's candidates (§6: or 1 cent off), in its order and no more. */
async function candidatePage(
  db: Db,
  company: string,
  accountCode: string,
  query: CandidatePageQuery,
  limit: number,
) {
  const [where, values] = inWindow(company, accountCode, query);
  const gap = "CAST(ROUND(ABS(julianday(e.accounting_date)-julianday(?))) AS INTEGER) day_gap,";
  const { after } = query;
  const keyset = after ? "WHERE (day_gap,date,entry_id,line_no)>(?,?,?,?)" : "";
  const rows = await db.query(
    `SELECT * FROM (${journalLineSelect(gap)}
        WHERE ${where} AND ABS(l.debit_minor-l.credit_minor-?)=?)
      ${keyset} ORDER BY day_gap,date,entry_id,line_no LIMIT ?`,
    [
      query.lineDate,
      ...values,
      query.amountMinor,
      query.offByCent ? 1 : 0,
      ...(after ? [after.dayGap, after.date, after.entryId, after.lineNo] : []),
      limit,
    ],
  );
  return rows.map(candidateView);
}

async function journalLine(
  db: Db,
  company: string,
  accountCode: string,
  entryId: string,
  lineNo: number,
): Promise<BankJournalLine | null> {
  const [row] = await db.query(
    `${journalLineSelect(`${isCandidate} candidate,`)}
      WHERE l.company_id=? AND l.account_code=? AND l.entry_id=? AND l.line_no=?`,
    [company, accountCode, entryId, lineNo],
  );
  return row === undefined
    ? null
    : { line: candidateView(row), candidate: Number(row.candidate) === 1 };
}

/**
 * §7: the account's journal lines (`bank`) and the ones validly matched to this or an earlier
 * not voided statement (`matched`) — the voucher line, and the bank lines of a BANK entry.
 */
function reconcileWith(company: string, scope: BankMatchScope): [string, Values] {
  const sql = `WITH statements AS (SELECT s.id FROM bank_statements s
      WHERE s.company_id=? AND s.bank_account_id=? AND s.start_date<=? AND ${notVoided}),
    matches AS (SELECT * FROM bank_valid_matches
      WHERE company_id=? AND statement_id IN (SELECT id FROM statements)),
    matched(entry_id,line_no) AS (
      SELECT journal_entry_id,journal_line_no FROM matches WHERE journal_entry_id IS NOT NULL
      UNION SELECT l.entry_id,l.line_no FROM matches m JOIN journal_lines l
        ON l.company_id=m.company_id AND l.entry_id=m.adjustment_entry_id AND l.account_code=?),
    bank AS (SELECT l.entry_id,l.line_no,e.accounting_date date,
        l.debit_minor-l.credit_minor amount_minor,e.source_ref,e.memo,
        (l.entry_id,l.line_no) IN matched is_matched,
        (e.role='reversal' OR EXISTS (SELECT 1 FROM journal_corrections c
          WHERE c.company_id=e.company_id AND c.original_id=e.id)) settled
      FROM journal_lines l JOIN journal_entries e ON e.company_id=l.company_id AND e.id=l.entry_id
      WHERE l.company_id=? AND l.account_code=?)`;
  return [
    sql,
    [
      company,
      scope.bankAccount,
      scope.startDate,
      company,
      scope.accountCode,
      company,
      scope.accountCode,
    ],
  ];
}

const outstanding = "date BETWEEN ? AND ? AND NOT is_matched";

async function reconciliationSums(
  db: Db,
  company: string,
  scope: BankMatchScope,
): Promise<ReconciliationSums | null> {
  const [withSql, values] = reconcileWith(company, scope);
  const sum = (filter: string) =>
    `CAST(COALESCE(SUM(CASE WHEN ${filter} THEN amount_minor END),0) AS TEXT)`;
  try {
    const [row] = await db.query(
      `${withSql} SELECT ${sum("date<=?")} b_end,${sum(outstanding)} t_out,
        ${sum("date>? AND is_matched")} t_ahead FROM bank`,
      [...values, scope.endDate, scope.reconcileFrom, scope.endDate, scope.endDate],
    );
    return {
      bEnd: BigInt(String(row?.b_end ?? "0")),
      tOut: BigInt(String(row?.t_out ?? "0")),
      tAhead: BigInt(String(row?.t_ahead ?? "0")),
    };
  } catch (error) {
    // §7: SQLite's integer sum raises on int64 overflow; that is `amount_range`, not a failure.
    if (error instanceof Error && error.message.includes("integer overflow")) return null;
    throw error;
  }
}

async function outstandingLines(
  db: Db,
  company: string,
  scope: BankMatchScope,
  after: OutstandingAfter | null,
  limit: number,
) {
  const [withSql, values] = reconcileWith(company, scope);
  const keyset = after ? " AND (date,entry_id,line_no)>(?,?,?)" : "";
  const rows = await db.query(
    `${withSql} SELECT * FROM bank WHERE ${outstanding}${keyset}
      ORDER BY date,entry_id,line_no LIMIT ?`,
    [
      ...values,
      scope.reconcileFrom,
      scope.endDate,
      ...(after ? [after.date, after.entryId, after.lineNo] : []),
      limit,
    ],
  );
  return rows.map((row) => ({ ...candidateView(row), settled: Number(row.settled) === 1 }));
}

export function bankJournalReads(db: Db) {
  return {
    bankMatchCandidates: (company: string, accountCode: string, window: DateWindow) =>
      candidates(db, company, accountCode, window),
    bankCandidatePage: (
      company: string,
      accountCode: string,
      query: CandidatePageQuery,
      limit: number,
    ) => candidatePage(db, company, accountCode, query, limit),
    bankJournalLine: (company: string, accountCode: string, entryId: string, lineNo: number) =>
      journalLine(db, company, accountCode, entryId, lineNo),
    reconciliationSums: (company: string, scope: BankMatchScope) =>
      reconciliationSums(db, company, scope),
    outstandingBankLines: (
      company: string,
      scope: BankMatchScope,
      after: OutstandingAfter | null,
      limit: number,
    ) => outstandingLines(db, company, scope, after, limit),
  };
}
