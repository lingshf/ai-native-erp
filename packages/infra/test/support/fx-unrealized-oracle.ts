// FX-12: oracles for the U storage. `unrealizedConsistency` reads the U balances next to the
// journal's signed sums per balance key (acceptance 4); `unrealizedReads` reads every changed read
// point at a cutoff (`actual`) next to the same amounts computed straight from the U journal with
// the pre-030 formulas (`expected`), which must be equal at any cutoff (acceptance 3). Report and scan membership come from
// the items, settlements and actions themselves.
import type Database from "better-sqlite3";
import {
  fxItemBalance,
  fxItemConsumed,
  fxUnrealizedBuckets,
} from "../../src/storage/fx-amounts-reads.ts";
import { fxRevaluationItemScan } from "../../src/storage/fx-revaluation-objects.ts";
import { fxRevaluationRepository } from "../../src/storage/fx-revaluation.ts";
import { projection } from "../../src/storage/trade-reporting-projection.ts";
import type { Row } from "../../src/storage/types.ts";

type Raw = Database.Database;
const dbOf = (raw: Raw) => ({
  query: async (sql: string, values: readonly unknown[] = []) =>
    raw.prepare(sql).all(...values) as Row[],
});
const all = (raw: Raw, sql: string, ...values: unknown[]) =>
  raw.prepare(sql).all(...values) as Row[];
const ids = (rows: Row[], column: string) => rows.map((row) => String(row[column]));

/** Rows of `sql` with integers read exactly, as BigInt. */
const exact = (raw: Raw, sql: string) => raw.prepare(sql).safeIntegers(true).all() as Row[];
/**
 * The U balances next to the journal's non-zero signed sums per key, both read exactly, how many
 * balances are 0, and the raw journal and source rows in key order.
 */
export function unrealizedConsistency(raw: Raw) {
  const key = "company_id,item_id,pl_account,dimension_key";
  return {
    balances: exact(
      raw,
      `SELECT ${key},amount_acc_minor amount FROM fx_unrealized_balances ORDER BY ${key}`,
    ),
    journal: exact(
      raw,
      `SELECT ${key},sum(amount_acc_minor) amount FROM fx_unrealized_entries
      GROUP BY ${key} HAVING sum(amount_acc_minor)<>0 ORDER BY ${key}`,
    ),
    zeroBalances: raw
      .prepare("SELECT count(*) FROM fx_unrealized_balances WHERE amount_acc_minor=0")
      .pluck()
      .get(),
    entries: exact(
      raw,
      `SELECT * FROM fx_unrealized_entries ORDER BY company_id,effective_date,source_kind,
      source_id,item_id,pl_account,dimension_key`,
    ),
    sources: exact(
      raw,
      "SELECT * FROM fx_unrealized_sources ORDER BY company_id,source_kind,source_id,effective_date",
    ),
  };
}
/** The pre-030 guard read, which walked the lines' object index. */
const GUARD_REFERENCE = `SELECT l.object_id,max(r.revaluation_date) day FROM fx_revaluation_lines l
  JOIN fx_revaluation_runs r ON r.company_id=l.company_id AND r.run_id=l.run_id
  WHERE l.company_id=? AND ((l.object_kind='item' AND l.object_id IN (SELECT value FROM json_each(?)))
    OR (l.object_kind='account' AND l.object_id IN (SELECT value FROM json_each(?))))
    AND r.cancels IS NULL AND (SELECT CASE WHEN c.run_id IS NULL THEN r.revaluation_date>=?
      ELSE r.revaluation_date<=? AND c.accounting_date>? END
      FROM (SELECT NULL) LEFT JOIN fx_revaluation_runs c ON c.company_id=r.company_id
        AND c.cancels=r.run_id)
  GROUP BY l.object_id ORDER BY l.object_id`;

function guardReference(
  raw: Raw,
  company: string,
  date: string,
  items: string[],
  accounts: string[],
) {
  const rows = all(
    raw,
    GUARD_REFERENCE,
    company,
    JSON.stringify(items),
    JSON.stringify(accounts),
    date,
    date,
    date,
  );
  if (!rows.length) return null;
  const days = ids(rows, "day").sort();
  return { objects: ids(rows, "object_id"), date: days[days.length - 1] };
}

/** Per item: U up to `cutoff` from the journal, and its buckets, zero buckets omitted. */
function journalAt(raw: Raw, company: string, cutoff: string, item: string) {
  const buckets = all(
    raw,
    `SELECT pl_account,dimension_key,sum(amount_acc_minor) amount FROM fx_unrealized_entries
    WHERE company_id=? AND item_id=? AND effective_date<=?
    GROUP BY pl_account,dimension_key HAVING sum(amount_acc_minor)<>0`,
    company,
    item,
    cutoff,
  ).map((row) => ({
    plAccount: String(row.pl_account),
    dimensionKey: String(row.dimension_key),
    amountAccMinor: Number(row.amount),
  }));
  const unrealized = all(
    raw,
    `SELECT coalesce(sum(amount_acc_minor),0) amount FROM fx_unrealized_entries
    WHERE company_id=? AND item_id=? AND effective_date<=?`,
    company,
    item,
    cutoff,
  )[0];
  return { buckets, unrealized: Number(unrealized?.amount) };
}

/** Gross of `item` booked at `gross` still open at `cutoff`: less settled and action-changed. */
function remainingGross(raw: Raw, company: string, cutoff: string, item: string, gross: number) {
  const [settled] = all(
    raw,
    `SELECT coalesce(sum(applied_gross_minor),0) gross FROM settlements
    WHERE company_id=? AND item_id=? AND accounting_date<=?`,
    company,
    item,
    cutoff,
  );
  const records = all(
    raw,
    `SELECT a.record FROM trade_actions a JOIN trade_action_items i
      ON i.company_id=a.company_id AND i.action_id=a.action_id
    WHERE a.company_id=? AND i.item_id=? AND a.accounting_date<=?`,
    company,
    item,
    cutoff,
  );
  type Change = {
    before: { itemId: string; remainingGross: number };
    after: { remainingGross: number };
  };
  const changed = records
    .flatMap((row) => (JSON.parse(String(row.record)).receipt?.changes ?? []) as Change[])
    .filter((change) => change.before?.itemId === item)
    .reduce((sum, change) => sum + change.before.remainingGross - change.after.remainingGross, 0);
  return gross - Number(settled?.gross) - changed;
}

/** Every changed U read point at `cutoff` (`actual`) and its journal-derived value (`expected`). */
export async function unrealizedReads(raw: Raw, company: string, cutoff: string) {
  const db = dbOf(raw);
  const held = all(
    raw,
    `SELECT f.item_id,f.gross_acc_minor,o.gross_minor,o.accounting_date FROM fx_item_amounts f
      JOIN open_items o ON o.company_id=f.company_id AND o.item_id=f.item_id
    WHERE f.company_id=? ORDER BY f.item_id`,
    company,
  );
  const items = ids(held, "item_id");
  const accounts = ids(
    all(raw, "SELECT account FROM account_currencies WHERE company_id=?", company),
    "account",
  );
  type ItemReads = { buckets: unknown[]; balance: number | null };
  const actual = {
    items: {} as Record<string, ItemReads>,
    report: {},
    scan: {},
    guard: {} as unknown,
  };
  const expected = {
    items: {} as Record<string, ItemReads>,
    report: {},
    scan: {},
    guard: {} as unknown,
  };
  // The report holds every foreign item booked by the cutoff; the scan those still open.
  const report: Record<string, number> = {};
  const scan: Record<string, number> = {};
  for (const row of held) {
    const item = String(row.item_id);
    const journal = journalAt(raw, company, cutoff, item);
    const consumed = await fxItemConsumed(db, company, item, cutoff);
    const balance = Number(row.gross_acc_minor) - consumed + journal.unrealized;
    expected.items[item] = { buckets: journal.buckets, balance };
    actual.items[item] = {
      buckets: await fxUnrealizedBuckets(db, company, item, cutoff),
      balance: await fxItemBalance(db, company, item, cutoff),
    };
    if (String(row.accounting_date) > cutoff) continue;
    report[item] = balance;
    if (remainingGross(raw, company, cutoff, item, Number(row.gross_minor)) !== 0)
      scan[item] = balance;
  }
  expected.report = report;
  expected.scan = scan;
  const p = projection(company, {}, cutoff, cutoff, { detail: false });
  const reported = await db.query(
    `${p.sql} SELECT item_id,balance_acc FROM aged ORDER BY item_id`,
    p.values,
  );
  const foreign = (rows: { id: string; amount: unknown }[]) =>
    Object.fromEntries(
      rows.filter((row) => items.includes(row.id)).map((row) => [row.id, Number(row.amount)]),
    );
  actual.report = foreign(
    reported.map((row) => ({ id: String(row.item_id), amount: row.balance_acc })),
  );
  const scanned = (await fxRevaluationItemScan(db, company, cutoff)).items;
  actual.scan = Object.fromEntries(scanned.map((row) => [row.itemId, row.balanceAccMinor]));
  const objects = { itemIds: items, accounts };
  actual.guard = await fxRevaluationRepository(db).fxRevaluedObjects(company, cutoff, objects);
  expected.guard = guardReference(raw, company, cutoff, items, accounts);
  return { actual, expected };
}
