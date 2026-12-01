// FX-12: oracles for the reads by run and by source that 030 changed. Each reader's output
// (`actual`) sits next to the same rows read straight from the tables (`expected`): a run's U as
// the cancel reads it, a run's lines as the run detail pages them, and a settlement's or action's
// U as its reversal reads it (fx-settlement-amounts.ts).
import type Database from "better-sqlite3";
import { fxRevaluationRepository } from "../../src/storage/fx-revaluation.ts";
import { fxSettlementRepository } from "../../src/storage/fx-settlement-amounts.ts";
import type { Row } from "../../src/storage/types.ts";

type Raw = Database.Database;
const dbOf = (raw: Raw) => ({
  query: async (sql: string, values: readonly unknown[] = []) =>
    raw.prepare(sql).all(...values) as Row[],
});
const all = (raw: Raw, sql: string, ...values: unknown[]) =>
  raw.prepare(sql).all(...values) as Row[];
const ids = (rows: Row[], column: string) => rows.map((row) => String(row[column]));
const runIds = (raw: Raw, company: string) =>
  ids(
    all(raw, "SELECT run_id FROM fx_revaluation_runs WHERE company_id=? ORDER BY run_id", company),
    "run_id",
  );
const entryView = (row: Row) => ({
  itemId: String(row.item_id),
  plAccount: String(row.pl_account),
  dimensionKey: String(row.dimension_key),
  amountAccMinor: Number(row.amount_acc_minor),
});
/** The U rows `kind` `source` wrote, straight from the journal. */
const journalOf = (raw: Raw, company: string, kind: string, source: string) =>
  all(
    raw,
    `SELECT item_id,pl_account,dimension_key,amount_acc_minor FROM fx_unrealized_entries
    WHERE company_id=? AND source_kind=? AND source_id=? ORDER BY item_id,pl_account,dimension_key`,
    company,
    kind,
    source,
  ).map(entryView);

const LINES = `SELECT * FROM fx_revaluation_lines WHERE company_id=? AND run_id=?
  ORDER BY object_id`;
const lineOf = (row: Row) => ({
  objectKind: row.object_kind,
  objectId: String(row.object_id),
  currency: String(row.currency),
  balanceTxnMinor: Number(row.balance_txn_minor),
  validFrom: String(row.valid_from),
  version: Number(row.version),
  rateE8: Number(row.rate_e8),
  factor: Number(row.factor),
  targetAccMinor: Number(row.target_acc_minor),
  beforeAccMinor: Number(row.before_acc_minor),
  deltaAccMinor: Number(row.delta_acc_minor),
});
/** A run's lines in one page and walked two at a time by cursor. */
async function pagedLines(raw: Raw, company: string, runId: string) {
  const repository = fxRevaluationRepository(dbOf(raw));
  const whole = await repository.fxRevaluationLinesPage(company, runId, { limit: 1_000_000 });
  const walked: unknown[] = [];
  let cursor: string | undefined;
  do {
    const page = await repository.fxRevaluationLinesPage(company, runId, { limit: 2, cursor });
    walked.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor !== undefined);
  return { whole: whole.items, walked };
}

/** The settlements and actions with U shares, each with the items it touched. */
function shareSources(raw: Raw, company: string) {
  const touched = all(
    raw,
    `SELECT 'settlement' kind,settlement_id source,item_id FROM fx_settlement_amounts
      WHERE company_id=?
    UNION SELECT 'action',action_id,item_id FROM fx_action_item_amounts WHERE company_id=?
    ORDER BY 1,2,3`,
    company,
    company,
  );
  const sources = new Map<string, { kind: string; source: string; items: string[] }>();
  for (const row of touched) {
    const key = `${row.kind}:${row.source}`;
    const entry = sources.get(key) ?? {
      kind: String(row.kind),
      source: String(row.source),
      items: [],
    };
    entry.items.push(String(row.item_id));
    sources.set(key, entry);
  }
  return [...sources.values()];
}

type Reads = Record<"runs" | "lines" | "sources", Record<string, unknown>>;
/** Every run, line and share-source read next to its table-derived value. */
export async function historyReads(raw: Raw, company: string) {
  const revaluations = fxRevaluationRepository(dbOf(raw));
  const settlements = fxSettlementRepository(dbOf(raw));
  const actual: Reads = { runs: {}, lines: {}, sources: {} };
  const expected: Reads = { runs: {}, lines: {}, sources: {} };
  for (const runId of runIds(raw, company)) {
    actual.runs[runId] = await revaluations.fxRevaluationUnrealized(company, runId);
    expected.runs[runId] = journalOf(raw, company, "revaluation", runId);
    actual.lines[runId] = await pagedLines(raw, company, runId);
    const table = all(raw, LINES, company, runId).map(lineOf);
    expected.lines[runId] = { whole: table, walked: table };
  }
  for (const { kind, source, items } of shareSources(raw, company)) {
    const sourceKind = kind as "settlement" | "action";
    const key = `${kind}:${source}`;
    actual.sources[key] = await settlements.fxUnrealizedBySource(
      company,
      items,
      sourceKind,
      source,
    );
    expected.sources[key] = journalOf(raw, company, kind, source);
  }
  return { actual, expected };
}
