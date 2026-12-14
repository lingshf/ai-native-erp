// FG26-B §5: match rows and unmatch events of migration 037. Validity is read from the view
// `bank_valid_matches` only; the triggers there refuse a second valid match on either side.
import type {
  BankMatchRepository,
  BankMatchRow,
  MatchableLine,
  StoredBankMatch,
} from "@erp/core/application";
import type { BankMatchRule } from "@erp/core/contracts/bank-matching";
import { bankJournalReads } from "./bank-match-journal.ts";
import { notVoided } from "./bank-statements.ts";
import { writer } from "./fx-amounts.ts";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;

const isValid = `EXISTS (SELECT 1 FROM bank_valid_matches v
  WHERE v.company_id=m.company_id AND v.id=m.id)`;
const matchSelect = `SELECT m.id,m.statement_id,m.line_no,m.rule,m.journal_entry_id,
    m.journal_line_no,m.day_gap,${isValid} valid
  FROM bank_matches m WHERE m.company_id=?`;

const matchView = (row: Row): StoredBankMatch => ({
  id: String(row.id),
  statementId: String(row.statement_id),
  lineNo: Number(row.line_no),
  rule: String(row.rule) as BankMatchRule,
  entryId: row.journal_entry_id === null ? null : String(row.journal_entry_id),
  journalLineNo: row.journal_line_no === null ? null : Number(row.journal_line_no),
  dayGap: Number(row.day_gap),
  valid: Number(row.valid) === 1,
});

const lineView = (row: Row): MatchableLine => ({
  lineNo: Number(row.line_no),
  date: String(row.date),
  amountMinor: Number(row.amount_minor),
  reference: String(row.reference),
});

/** §6: the BANK entry of an adjustment aliased `a` has not been reversed. */
export const liveAdjustment = `NOT EXISTS (SELECT 1 FROM journal_corrections c
  WHERE c.company_id=a.company_id AND c.original_id=a.entry_id)`;

const unmatchedLines = `SELECT l.line_no,l.date,l.amount_minor,l.reference FROM bank_statement_lines l
  WHERE l.company_id=? AND l.statement_id=?
    AND NOT EXISTS (SELECT 1 FROM bank_valid_matches v WHERE v.company_id=l.company_id
      AND v.statement_id=l.statement_id AND v.line_no=l.line_no)
    AND NOT EXISTS (SELECT 1 FROM bank_adjustments a WHERE a.company_id=l.company_id
      AND a.statement_id=l.statement_id AND a.line_no=l.line_no AND ${liveAdjustment})
  ORDER BY l.line_no`;

/** The match aliased `m` was lost, nobody undid it, and its line has no valid match since (§5 失效). */
export const invalidatedMatch = `NOT ${isValid}
    AND NOT EXISTS (SELECT 1 FROM bank_match_events e
      WHERE e.company_id=m.company_id AND e.match_id=m.id)
    AND NOT EXISTS (SELECT 1 FROM bank_valid_matches v WHERE v.company_id=m.company_id
      AND v.statement_id=m.statement_id AND v.line_no=m.line_no)`;
const invalidatedLines = `SELECT DISTINCT m.line_no FROM bank_matches m
  WHERE m.company_id=? AND m.statement_id=? AND ${invalidatedMatch}
  ORDER BY m.line_no`;

type MatchInsert = Omit<BankMatchRow, "entryId" | "crossPeriodConfirmed"> & {
  journalEntryId: string;
  crossPeriodConfirmed: 0 | 1;
  actor: "LOCAL";
};
const insertMatches = writer<MatchInsert>("bank_matches", [
  "id",
  "statementId",
  "lineNo",
  "journalEntryId",
  "journalLineNo",
  "rule",
  "dayGap",
  "crossPeriodConfirmed",
  "actor",
  "createdAt",
]);
const matchInsert = ({ entryId, crossPeriodConfirmed, ...row }: BankMatchRow): MatchInsert => ({
  ...row,
  journalEntryId: entryId,
  crossPeriodConfirmed: crossPeriodConfirmed ? 1 : 0,
  actor: "LOCAL",
});

async function insertUnmatch(db: Db, company: string, matchId: string, at: string) {
  await db.query(
    `INSERT INTO bank_match_events(company_id,match_id,seq,kind,recorded_at)
      SELECT ?,?,COALESCE(MAX(seq),0)+1,'unmatched',? FROM bank_match_events
      WHERE company_id=? AND match_id=?`,
    [company, matchId, at, company, matchId],
  );
}

export function bankMatchRepository(db: Db): BankMatchRepository {
  return {
    ...bankJournalReads(db),
    reconcileFrom: async (company, bankAccount) => {
      const [row] = await db.query(
        `SELECT MIN(s.start_date) start_date FROM bank_statements s
          WHERE s.company_id=? AND s.bank_account_id=? AND ${notVoided}`,
        [company, bankAccount],
      );
      return row?.start_date == null ? null : String(row.start_date);
    },
    unmatchedBankLines: async (company, statementId) =>
      (await db.query(unmatchedLines, [company, statementId])).map(lineView),
    bankMatch: async (company, id) => {
      const [row] = await db.query(`${matchSelect} AND m.id=?`, [company, id]);
      return row === undefined ? null : matchView(row);
    },
    validBankMatches: async (company, statementId) =>
      (
        await db.query(`${matchSelect} AND m.statement_id=? AND ${isValid} ORDER BY m.line_no`, [
          company,
          statementId,
        ])
      ).map(matchView),
    invalidatedBankLines: async (company, statementId) =>
      (await db.query(invalidatedLines, [company, statementId])).map((row) => Number(row.line_no)),
    liveBankAdjustments: async (company, statementId, lineNo) =>
      (
        await db.query(
          `SELECT a.id FROM bank_adjustments a WHERE a.company_id=? AND a.statement_id=?
            AND a.line_no=? AND ${liveAdjustment} ORDER BY a.id`,
          [company, statementId, lineNo],
        )
      ).map((row) => String(row.id)),
    standingBankAdjustments: async (company, statementId) =>
      (
        await db.query(
          `SELECT a.line_no,a.id FROM bank_adjustments a WHERE a.company_id=? AND a.statement_id=?
            AND ${liveAdjustment} ORDER BY a.line_no,a.id`,
          [company, statementId],
        )
      ).map((row) => ({ lineNo: Number(row.line_no), id: String(row.id) })),
    insertBankMatches: (company, rows) => insertMatches(db, company, rows.map(matchInsert)),
    insertBankUnmatch: (company, matchId, at) => insertUnmatch(db, company, matchId, at),
  };
}
