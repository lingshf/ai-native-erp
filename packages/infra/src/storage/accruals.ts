// FG32-B §6 (D1208): the accrual rows of migration 039. Both tables are append-only; an accrual
// is read with its settlement (if any) in one query, the settlement's date following its outcome.
import type {
  AccrualControlRepository,
  AccrualRepository,
  AccrualRow,
  AccrualSettlementRow,
  AccrualsAfter,
  StoredAccrual,
} from "@erp/core/application";
import type { PendingAccrual } from "@erp/core/contracts/accrual";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;

const pendingSql = `NOT EXISTS (SELECT 1 FROM accrual_settlements t
  WHERE t.company_id=a.company_id AND t.accrual_id=a.id)`;

const accrualSelect = `SELECT a.*, t.outcome settlement_outcome, t.entry_id settlement_entry_id,
    t.command_key settlement_command_key, t.fingerprint settlement_fingerprint,
    t.created_at settlement_created_at
  FROM accruals a LEFT JOIN accrual_settlements t ON t.company_id=a.company_id AND t.accrual_id=a.id
  WHERE a.company_id=?`;

function accrualRow(row: Row): AccrualRow {
  return {
    id: String(row.id),
    kind: String(row.kind) as AccrualRow["kind"],
    name: String(row.name),
    basis: String(row.basis),
    amountMinor: Number(row.amount_minor),
    period: String(row.period),
    accrualDate: String(row.accrual_date),
    reversalDate: String(row.reversal_date),
    balanceAccount: String(row.balance_account),
    plAccount: String(row.pl_account),
    accrualEntryId: String(row.accrual_entry_id),
    commandKey: String(row.command_key),
    fingerprint: String(row.fingerprint),
    createdAt: String(row.created_at),
  };
}

function settlementRow(row: Row, prefix: "" | "settlement_"): AccrualSettlementRow {
  return {
    accrualId: String(row[prefix ? "id" : "accrual_id"]),
    outcome: String(row[`${prefix}outcome`]) as AccrualSettlementRow["outcome"],
    entryId: String(row[`${prefix}entry_id`]),
    commandKey: String(row[`${prefix}command_key`]),
    fingerprint: String(row[`${prefix}fingerprint`]),
    createdAt: String(row[`${prefix}created_at`]),
  };
}

/** §6: R is dated the reversal date, V the accrual's own date (the 039 trigger checks both). */
function accrualView(row: Row): StoredAccrual {
  const accrual = accrualRow(row);
  if (row.settlement_outcome == null) return { ...accrual, settlement: null };
  const settlement = settlementRow(row, "settlement_");
  const date = settlement.outcome === "reversed" ? accrual.reversalDate : accrual.accrualDate;
  return { ...accrual, settlement: { ...settlement, date } };
}

function pendingView(row: Row): PendingAccrual {
  return {
    id: String(row.id),
    name: String(row.name),
    period: String(row.period),
    accrualEntryId: String(row.accrual_entry_id),
    reversalDate: String(row.reversal_date),
  };
}

function controlRepository(db: Db): AccrualControlRepository {
  return {
    async accrualReserve(company, excludedEntryId) {
      const [row] = await db.query(
        `SELECT coalesce(sum(a.amount_minor),0) reserve FROM accruals a
          WHERE a.company_id=? AND a.accrual_entry_id IS NOT ? AND ${pendingSql}`,
        [company, excludedEntryId],
      );
      return Number(row?.reserve ?? 0);
    },
    async pendingAccrualsDue(company, from, to, limit) {
      const where = `a.company_id=? AND a.reversal_date BETWEEN ? AND ? AND ${pendingSql}`;
      const range = [company, `${from}-01`, `${to}-31`];
      const rows = await db.query(
        `SELECT a.* FROM accruals a WHERE ${where} ORDER BY a.reversal_date,a.created_at,a.id
          LIMIT ?`,
        [...range, limit],
      );
      const [counted] = await db.query(`SELECT count(*) n FROM accruals a WHERE ${where}`, range);
      return { items: rows.map(pendingView), count: Number(counted?.n ?? 0) };
    },
  };
}

function readRepository(db: Db) {
  return {
    async accrual(company: string, id: string) {
      const [row] = await db.query(`${accrualSelect} AND a.id=?`, [company, id]);
      return row ? accrualView(row) : null;
    },
    async accrualSettlementByCommand(company: string, commandKey: string) {
      const [row] = await db.query(
        "SELECT * FROM accrual_settlements WHERE company_id=? AND command_key=?",
        [company, commandKey],
      );
      return row ? settlementRow(row, "") : null;
    },
    async accrualsPage(company: string, after: AccrualsAfter | null, limit: number) {
      const order = "ORDER BY a.created_at DESC,a.id DESC LIMIT ?";
      const rows = after
        ? await db.query(`${accrualSelect} AND (a.created_at,a.id)<(?,?) ${order}`, [
            ...[company, after.createdAt, after.id, limit],
          ])
        : await db.query(`${accrualSelect} ${order}`, [company, limit]);
      return rows.map(accrualView);
    },
    async accrualPendingCount(company: string) {
      const [row] = await db.query(
        `SELECT count(*) n FROM accruals a WHERE a.company_id=? AND ${pendingSql}`,
        [company],
      );
      return Number(row?.n ?? 0);
    },
    async accrualNameTaken(company: string, period: string, name: string) {
      const rows = await db.query(
        `SELECT 1 FROM accruals a WHERE a.company_id=? AND a.period=? AND a.name=?
          AND NOT EXISTS (SELECT 1 FROM accrual_settlements t WHERE t.company_id=a.company_id
            AND t.accrual_id=a.id AND t.outcome='voided') LIMIT 1`,
        [company, period, name.trim()],
      );
      return rows.length > 0;
    },
  };
}

function writeRepository(db: Db) {
  return {
    async insertAccrual(company: string, row: AccrualRow) {
      await db.query(
        `INSERT INTO accruals(company_id,id,kind,name,basis,amount_minor,period,accrual_date,
          reversal_date,balance_account,pl_account,accrual_entry_id,command_key,fingerprint,created_at)
          VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          ...[company, row.id, row.kind, row.name, row.basis, row.amountMinor, row.period],
          ...[row.accrualDate, row.reversalDate, row.balanceAccount, row.plAccount],
          ...[row.accrualEntryId, row.commandKey, row.fingerprint, row.createdAt],
        ],
      );
    },
    async insertAccrualSettlement(company: string, row: AccrualSettlementRow) {
      await db.query(
        `INSERT INTO accrual_settlements(company_id,accrual_id,outcome,entry_id,command_key,
          fingerprint,created_at) VALUES(?,?,?,?,?,?,?)`,
        [
          ...[company, row.accrualId, row.outcome, row.entryId],
          ...[row.commandKey, row.fingerprint, row.createdAt],
        ],
      );
    },
  };
}

export function accrualRepository(db: Db): AccrualControlRepository & AccrualRepository {
  return { ...controlRepository(db), ...readRepository(db), ...writeRepository(db) };
}
