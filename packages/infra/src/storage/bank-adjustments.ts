// FG26-C §6, §7: adjustment, reversal and statement event rows of migration 037. Validity is still
// read from the view `bank_valid_matches` only.
import type {
  BankAdjustmentMatchRow,
  BankAdjustmentRepository,
  BankAdjustmentRow,
  BankStatementEvent,
  StoredBankAdjustment,
} from "@erp/core/application";
import type { BankAdjustmentKind } from "@erp/core/contracts/bank-closing";
import type { BankMatchRule } from "@erp/core/contracts/bank-matching";
import { invalidatedMatch, liveAdjustment } from "./bank-matches.ts";
import { latestEvent, notVoided, statementSelect, statementView } from "./bank-statements.ts";
import { writer } from "./fx-amounts.ts";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;

const adjustmentSelect = `SELECT a.id,a.statement_id,a.line_no,a.kind,a.counter_account,a.entry_id,
    a.fingerprint,j.accounting_date,j.source_ref,
    m.id match_id,m.rule,m.journal_entry_id,m.journal_line_no,m.day_gap,
    r.reversal_entry_id,r.fingerprint reversal_fingerprint
  FROM bank_adjustments a
  JOIN journal_entries j ON j.company_id=a.company_id AND j.id=a.entry_id
  JOIN bank_matches m ON m.company_id=a.company_id AND m.adjustment_entry_id=a.entry_id
  LEFT JOIN bank_adjustment_reversals r ON r.company_id=a.company_id AND r.adjustment_id=a.id
  WHERE a.company_id=? AND a.id=?`;

const adjustmentView = (row: Row): StoredBankAdjustment => ({
  id: String(row.id),
  statementId: String(row.statement_id),
  lineNo: Number(row.line_no),
  kind: String(row.kind) as BankAdjustmentKind,
  counterAccount: String(row.counter_account),
  entryId: String(row.entry_id),
  fingerprint: String(row.fingerprint),
  date: String(row.accounting_date),
  sourceRef: String(row.source_ref),
  match: {
    id: String(row.match_id),
    rule: String(row.rule) as BankMatchRule,
    entryId: row.journal_entry_id === null ? null : String(row.journal_entry_id),
    journalLineNo: row.journal_line_no === null ? null : Number(row.journal_line_no),
    dayGap: Number(row.day_gap),
  },
  reversal:
    row.reversal_entry_id === null
      ? null
      : { entryId: String(row.reversal_entry_id), fingerprint: String(row.reversal_fingerprint) },
});

const insertAdjustment = writer<BankAdjustmentRow>("bank_adjustments", [
  "id",
  "statementId",
  "lineNo",
  "kind",
  "counterAccount",
  "entryId",
  "fingerprint",
]);
type MatchInsert = Omit<BankAdjustmentMatchRow, "voucher" | "crossPeriodConfirmed"> & {
  journalEntryId: string | null;
  journalLineNo: number | null;
  crossPeriodConfirmed: 0 | 1;
  actor: "LOCAL";
};
const insertMatch = writer<MatchInsert>("bank_matches", [
  "id",
  "statementId",
  "lineNo",
  "journalEntryId",
  "journalLineNo",
  "rule",
  "adjustmentEntryId",
  "dayGap",
  "crossPeriodConfirmed",
  "actor",
  "createdAt",
]);
const matchInsert = ({ voucher, crossPeriodConfirmed, ...row }: BankAdjustmentMatchRow) => ({
  ...row,
  journalEntryId: voucher?.entryId ?? null,
  journalLineNo: voucher?.journalLineNo ?? null,
  crossPeriodConfirmed: crossPeriodConfirmed ? (1 as const) : (0 as const),
  actor: "LOCAL" as const,
});

/** §7: lines without a valid match; a standing BANK entry means it must be reversed first. */
const linesWithoutValidMatch = `SELECT l.line_no, EXISTS (SELECT 1 FROM bank_adjustments a
    WHERE a.company_id=l.company_id AND a.statement_id=l.statement_id AND a.line_no=l.line_no
      AND ${liveAdjustment}) reverse_required
  FROM bank_statement_lines l WHERE l.company_id=? AND l.statement_id=?
    AND NOT EXISTS (SELECT 1 FROM bank_valid_matches v WHERE v.company_id=l.company_id
      AND v.statement_id=l.statement_id AND v.line_no=l.line_no)
  ORDER BY l.line_no`;

const earlierStatements = `s.company_id=? AND s.bank_account_id=? AND s.start_date<? AND ${notVoided}`;

const earlierInvalidLines = `SELECT DISTINCT s.start_date,s.number,m.line_no FROM bank_matches m
  JOIN bank_statements s ON s.company_id=m.company_id AND s.id=m.statement_id
  WHERE ${earlierStatements} AND ${invalidatedMatch}
  ORDER BY s.start_date,s.number,m.line_no LIMIT ?`;

const eventColumns = (event: BankStatementEvent) =>
  event.kind === "completed"
    ? [...[event.snapshot.bEnd, event.snapshot.tOut, event.snapshot.tAhead].map(Number), null]
    : [null, null, null, event.reason];

async function insertEvent(
  db: Db,
  company: string,
  statementId: string,
  event: BankStatementEvent,
  at: string,
) {
  await db.query(
    `INSERT INTO bank_statement_events(company_id,statement_id,seq,kind,
        b_end_minor,t_out_minor,t_ahead_minor,reason,recorded_at)
      SELECT ?,?,COALESCE(MAX(seq),0)+1,?,?,?,?,?,? FROM bank_statement_events
      WHERE company_id=? AND statement_id=?`,
    [company, statementId, event.kind, ...eventColumns(event), at, company, statementId],
  );
}

export function bankAdjustmentRepository(db: Db): BankAdjustmentRepository {
  return {
    bankAdjustment: async (company, id) => {
      const [row] = await db.query(adjustmentSelect, [company, id]);
      return row === undefined ? null : adjustmentView(row);
    },
    bankLineAdjustmentCount: async (company, statementId, lineNo) => {
      const [row] = await db.query(
        `SELECT COUNT(*) n FROM bank_adjustments
          WHERE company_id=? AND statement_id=? AND line_no=?`,
        [company, statementId, lineNo],
      );
      return Number(row?.n ?? 0);
    },
    firstOpenPeriodAfter: async (company, month) => {
      const [row] = await db.query(
        `SELECT month FROM periods WHERE company_id=? AND month>? AND status='open'
          ORDER BY month LIMIT 1`,
        [company, month],
      );
      return row === undefined ? null : String(row.month);
    },
    insertBankAdjustment: (company, row) => insertAdjustment(db, company, [row]),
    insertBankAdjustmentMatch: (company, row) => insertMatch(db, company, [matchInsert(row)]),
    insertBankAdjustmentReversal: async (company, adjustmentId, reversal) => {
      await db.query(
        `INSERT INTO bank_adjustment_reversals(company_id,adjustment_id,reversal_entry_id,fingerprint)
          VALUES (?,?,?,?)`,
        [company, adjustmentId, reversal.entryId, reversal.fingerprint],
      );
    },
    bankLinesWithoutValidMatch: async (company, statementId) =>
      (await db.query(linesWithoutValidMatch, [company, statementId])).map((row) => ({
        lineNo: Number(row.line_no),
        reverseRequired: Number(row.reverse_required) === 1,
      })),
    earlierOpenStatement: async (company, bankAccount, before) =>
      (
        await db.query(
          `SELECT 1 FROM bank_statements s WHERE ${earlierStatements}
            AND ${latestEvent} IS NOT 'completed' LIMIT 1`,
          [company, bankAccount, before],
        )
      ).length > 0,
    earlierInvalidLines: async (company, bankAccount, before, limit) =>
      (await db.query(earlierInvalidLines, [company, bankAccount, before, limit])).map((row) => ({
        number: String(row.number),
        lineNo: Number(row.line_no),
      })),
    latestCompletedStatement: async (company, bankAccount) => {
      const [row] = await db.query(
        `${statementSelect} AND s.bank_account_id=? AND ${latestEvent}='completed'
          ORDER BY s.start_date DESC,s.id DESC LIMIT 1`,
        [company, bankAccount],
      );
      return row === undefined ? null : statementView(row);
    },
    insertBankStatementEvent: (company, statementId, event, at) =>
      insertEvent(db, company, statementId, event, at),
  };
}
