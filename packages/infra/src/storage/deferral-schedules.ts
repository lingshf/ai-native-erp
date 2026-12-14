// FG32-A §8 (D1197): the deferral schedule rows of migration 038. All four tables are
// append-only; a schedule is read with its lines, its postings and their reversals in one query.
import type {
  DeferralLineRow,
  DeferralPostingRow,
  DeferralReversalRow,
  DeferralScheduleRepository,
  DeferralScheduleRow,
  StoredDeferralPosting,
  StoredDeferralSchedule,
} from "@erp/core/application";
import type { Period } from "@erp/core/domain";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;

/** §4a: a source is reversed once some correction took it as its original. */
const sourceReversedSql = `EXISTS (SELECT 1 FROM journal_corrections c
  WHERE c.company_id=s.company_id AND c.original_id=s.source_journal_id)`;

const scheduleSelect = `SELECT s.*, ${sourceReversedSql} source_reversed,
    (SELECT json_group_array(json_object('seq',l.seq,'period',l.period,'weight',l.weight,
        'amountMinor',l.amount_minor))
      FROM (SELECT * FROM deferral_schedule_lines l WHERE l.company_id=s.company_id
        AND l.schedule_id=s.id ORDER BY l.seq) l) lines,
    (SELECT json_group_array(json_object('scheduleId',p.schedule_id,'period',p.period,
        'attempt',p.attempt,'entryId',p.entry_id,'accountingDate',p.accounting_date,
        'commandKey',p.command_key,'fingerprint',p.fingerprint,'createdAt',p.created_at,
        'reversal',CASE WHEN r.attempt IS NULL THEN NULL ELSE json_object('scheduleId',r.schedule_id,
          'period',r.period,'attempt',r.attempt,'reversalEntryId',r.reversal_entry_id,
          'commandKey',r.command_key,'fingerprint',r.fingerprint,'createdAt',r.created_at) END))
      FROM (SELECT * FROM deferral_postings p
        WHERE p.company_id=s.company_id AND p.schedule_id=s.id ORDER BY p.period,p.attempt) p
      LEFT JOIN deferral_reversals r ON r.company_id=s.company_id AND r.schedule_id=p.schedule_id
        AND r.period=p.period AND r.attempt=p.attempt) postings
  FROM deferral_schedules s WHERE s.company_id=?`;

function scheduleRow(row: Row): DeferralScheduleRow {
  return {
    id: String(row.id),
    kind: String(row.kind) as DeferralScheduleRow["kind"],
    method: String(row.method) as DeferralScheduleRow["method"],
    name: String(row.name),
    totalMinor: Number(row.total_minor),
    startDate: String(row.start_date),
    endDate: String(row.end_date),
    periodCount: Number(row.period_count),
    balanceAccount: String(row.balance_account),
    plAccount: String(row.pl_account),
    sourceJournalId: String(row.source_journal_id),
    commandKey: String(row.command_key),
    fingerprint: String(row.fingerprint),
    createdAt: String(row.created_at),
  };
}

/** The reversal's JSON object comes back as text inside the outer array; parse it once more. */
function postingView(posting: StoredDeferralPosting | Record<string, unknown>) {
  const { reversal, ...rest } = posting as Record<string, unknown>;
  const parsed = typeof reversal === "string" ? JSON.parse(reversal) : (reversal ?? null);
  return { ...rest, reversal: parsed } as StoredDeferralPosting;
}

function scheduleView(row: Row): StoredDeferralSchedule {
  const postings = JSON.parse(String(row.postings)) as Record<string, unknown>[];
  return {
    ...scheduleRow(row),
    lines: JSON.parse(String(row.lines)) as DeferralLineRow[],
    postings: postings.map(postingView),
    sourceReversed: Number(row.source_reversed) === 1,
  };
}

/** §4: from the source up to its root, then the root's whole tree down, the source included. */
const correctionTreeSql = `WITH RECURSIVE
  up(id) AS (SELECT ? UNION SELECT c.original_id FROM journal_corrections c JOIN up ON c.output_id=up.id
    WHERE c.company_id=?),
  root(id) AS (SELECT id FROM up WHERE NOT EXISTS (SELECT 1 FROM journal_corrections c
    WHERE c.company_id=? AND c.output_id=up.id)),
  down(id) AS (SELECT id FROM root UNION SELECT c.output_id FROM journal_corrections c
    JOIN down ON c.original_id=down.id WHERE c.company_id=?)
  SELECT id FROM down ORDER BY id`;

/** Each schedule's claim: its total, and what it has posted and not reversed. */
const sourceUsesSql = `SELECT s.source_journal_id, s.total_minor, ${sourceReversedSql} source_reversed,
    (SELECT coalesce(sum(l.amount_minor),0) FROM deferral_postings p
      JOIN deferral_schedule_lines l ON l.company_id=p.company_id AND l.schedule_id=p.schedule_id
        AND l.period=p.period
      WHERE p.company_id=s.company_id AND p.schedule_id=s.id AND NOT EXISTS (
        SELECT 1 FROM deferral_reversals r WHERE r.company_id=p.company_id
          AND r.schedule_id=p.schedule_id AND r.period=p.period AND r.attempt=p.attempt)) posted
  FROM deferral_schedules s
  WHERE s.company_id=? AND s.balance_account=? AND s.source_journal_id IN (SELECT value FROM json_each(?))`;

function readRepository(db: Db) {
  return {
    async deferralSchedule(company: string, id: string) {
      const [row] = await db.query(`${scheduleSelect} AND s.id=?`, [company, id]);
      return row ? scheduleView(row) : null;
    },
    async deferralSchedulesPage(
      company: string,
      after: { readonly createdAt: string; readonly id: string } | null,
      limit: number,
    ) {
      const order = "ORDER BY s.created_at DESC,s.id DESC LIMIT ?";
      const rows = after
        ? await db.query(`${scheduleSelect} AND (s.created_at,s.id)<(?,?) ${order}`, [
            ...[company, after.createdAt, after.id, limit],
          ])
        : await db.query(`${scheduleSelect} ${order}`, [company, limit]);
      return rows.map(scheduleView);
    },
    async deferralPeriodStatuses(company: string, from: string, to: string) {
      const rows = await db.query(
        "SELECT month,status FROM periods WHERE company_id=? AND month BETWEEN ? AND ?",
        [company, from, to],
      );
      return new Map(
        rows.map((row) => [String(row.month), String(row.status) as Period["status"]]),
      );
    },
    async journalCorrectionTree(company: string, journalId: string) {
      const rows = await db.query(correctionTreeSql, [journalId, company, company, company]);
      return rows.map((row) => String(row.id));
    },
    async deferralSourceUses(company: string, journalIds: readonly string[], account: string) {
      const rows = await db.query(sourceUsesSql, [company, account, JSON.stringify(journalIds)]);
      return rows.map((row) => ({
        sourceJournalId: String(row.source_journal_id),
        totalMinor: Number(row.total_minor),
        postedMinor: Number(row.posted),
        sourceReversed: Number(row.source_reversed) === 1,
      }));
    },
  };
}

function postingRow(row: Row): DeferralPostingRow {
  return {
    scheduleId: String(row.schedule_id),
    period: String(row.period),
    attempt: Number(row.attempt),
    entryId: String(row.entry_id),
    accountingDate: String(row.accounting_date),
    commandKey: String(row.command_key),
    fingerprint: String(row.fingerprint),
    createdAt: String(row.created_at),
  };
}
function reversalRow(row: Row): DeferralReversalRow {
  return {
    scheduleId: String(row.schedule_id),
    period: String(row.period),
    attempt: Number(row.attempt),
    reversalEntryId: String(row.reversal_entry_id),
    commandKey: String(row.command_key),
    fingerprint: String(row.fingerprint),
    createdAt: String(row.created_at),
  };
}

function commandRepository(db: Db) {
  return {
    async deferralPostingByCommand(company: string, commandKey: string) {
      const [row] = await db.query(
        "SELECT * FROM deferral_postings WHERE company_id=? AND command_key=?",
        [company, commandKey],
      );
      return row ? postingRow(row) : null;
    },
    async deferralReversalByCommand(company: string, commandKey: string) {
      const [row] = await db.query(
        "SELECT * FROM deferral_reversals WHERE company_id=? AND command_key=?",
        [company, commandKey],
      );
      return row ? reversalRow(row) : null;
    },
  };
}

function writeRepository(db: Db) {
  return {
    async insertDeferralSchedule(
      company: string,
      row: DeferralScheduleRow,
      lines: readonly DeferralLineRow[],
    ) {
      await db.query(
        `INSERT INTO deferral_schedules(company_id,id,kind,method,name,total_minor,start_date,end_date,
          period_count,balance_account,pl_account,source_journal_id,command_key,fingerprint,created_at)
          VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          ...[company, row.id, row.kind, row.method, row.name, row.totalMinor, row.startDate],
          ...[row.endDate, row.periodCount, row.balanceAccount, row.plAccount, row.sourceJournalId],
          ...[row.commandKey, row.fingerprint, row.createdAt],
        ],
      );
      for (const line of lines)
        await db.query(
          `INSERT INTO deferral_schedule_lines(company_id,schedule_id,period,seq,weight,amount_minor)
            VALUES(?,?,?,?,?,?)`,
          [company, row.id, line.period, line.seq, line.weight, line.amountMinor],
        );
    },
    async insertDeferralPosting(company: string, row: DeferralPostingRow) {
      await db.query(
        `INSERT INTO deferral_postings(company_id,schedule_id,period,attempt,entry_id,accounting_date,
          command_key,fingerprint,created_at) VALUES(?,?,?,?,?,?,?,?,?)`,
        [
          ...[company, row.scheduleId, row.period, row.attempt, row.entryId, row.accountingDate],
          ...[row.commandKey, row.fingerprint, row.createdAt],
        ],
      );
    },
    async insertDeferralReversal(company: string, row: DeferralReversalRow) {
      await db.query(
        `INSERT INTO deferral_reversals(company_id,schedule_id,period,attempt,reversal_entry_id,
          command_key,fingerprint,created_at) VALUES(?,?,?,?,?,?,?,?)`,
        [
          ...[company, row.scheduleId, row.period, row.attempt, row.reversalEntryId],
          ...[row.commandKey, row.fingerprint, row.createdAt],
        ],
      );
    },
  };
}

export function deferralScheduleRepository(db: Db): DeferralScheduleRepository {
  return { ...readRepository(db), ...commandRepository(db), ...writeRepository(db) };
}
