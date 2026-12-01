// FX-11 acceptance 3: the deterministic ledger behind the revaluation equivalence snapshot — 2,000
// SQL-seeded foreign items (like the F4 bench) over 149 DEPT keys, a few items posted, settled,
// cancelled and applied through the services with fixed ids, injected tools and the rows of a run.
import { DimensionService, type JournalTools } from "@erp/core/application";
import { type TradeSettlementCommand, type TradeSide, tradeDimensionKey } from "@erp/core/domain";
import type Database from "better-sqlite3";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { withRaw } from "./fx-amounts-fixture.ts";
import type { fxRevaluationSteps } from "./fx-revaluation-steps.ts";
import { seedFxSettlementTemplate } from "./fx-settlement-steps.ts";
import { company, fxInvoice, fxLine } from "./fx-trade-fixture.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";

export const SEEDED_ITEMS = 2_000;
/** Not a multiple of 3, so every key holds both receivables and payables. */
const DEPTS = 149;
const dept = (n: number) => `D${String(n % DEPTS).padStart(3, "0")}`;
/** A UUID-shaped id: `prefix` names the kind, `n` counts. */
export const fixedId = (prefix: string, n: number) =>
  `${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** Ids from a counter and one fixed clock: the worker's tools, made repeatable. */
export function fixedTools(): JournalTools {
  let next = 0;
  return {
    id: () => fixedId("00000000", ++next),
    now: () => "2026-09-01T00:00:00.000Z",
    hash: journalTools.hash,
  };
}

/** The FX-06 template plus DEPT D000…D148: over 250 packing units, so items pack into 2 journals. */
export async function seedGoldenTemplate(filename: string) {
  await seedFxSettlementTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    const range = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
    const dimensions = new DimensionService(store);
    await dimensions.save(company, { ...range, kind: "dimension", code: "DEPT", name: "Dept" });
    const value = { ...range, kind: "value", dimension: "DEPT", code: "D000", name: "D000" };
    await dimensions.save(company, value as Parameters<DimensionService["save"]>[1]);
  } finally {
    await store.close();
  }
  // D001…D148 cloned from D000 in one statement, as fx-revaluation-batches does (149 saves exceed the hook).
  await withRaw(filename, (db) =>
    db
      .prepare(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<${DEPTS - 1})
        INSERT INTO dimension_values SELECT company_id,dimension_code,printf('D%03d',i),printf('D%03d',i),
        active,valid_from,valid_to,revision FROM dimension_values,n WHERE company_id=? AND value_code='D000'`)
      .run(company),
  );
}

/** Item `n`: USD or JPY, AR or AP, one or two DEPT segments, booked in July or (some JPY) August. */
function seededItem(n: number) {
  const currency = n % 4 === 3 ? "JPY" : "USD";
  const lateYen = currency === "JPY" && n % 8 === 7;
  const day = lateYen ? "2026-08-03" : `2026-07-${String(1 + (n % 20)).padStart(2, "0")}`;
  const gross =
    currency === "JPY" ? 100 + ((n * 7919) % 2_000_000) : 1_000 + ((n * 7919) % 500_000);
  const keys = n % 5 === 0 ? [dept(n), dept(n + 1)] : [dept(n)];
  const first = keys.length === 2 ? Math.floor(gross / 3) : gross;
  const segments = keys.map((code, i) => ({
    key: tradeDimensionKey({ DEPT: code }),
    gross: i === 0 ? first : gross - first,
  }));
  return {
    id: fixedId("10000000", n),
    side: n % 3 === 0 ? "AP" : "AR",
    currency,
    day,
    rateFrom: currency === "JPY" && day >= "2026-07-15" ? "2026-07-15" : "2026-07-01",
    gross,
    segments,
    dimensions: keys.length === 2 ? "{}" : (segments[0]?.key ?? "{}"),
  };
}

/** The seeded items with their source, terms, segments and H₀ at their spot rate, in one transaction. */
function insertSeededItems(db: Database.Database) {
  const journal = db.prepare("SELECT id FROM journal_entries ORDER BY sequence LIMIT 1").pluck();
  const rate = db.prepare(`SELECT rate_e8,factor FROM fx_rates WHERE company_id=?
    AND rate_type='spot' AND currency=? AND valid_from=? AND version=1`);
  const insert = {
    source: db.prepare("INSERT INTO trade_item_sources VALUES(?,?,'invoice',?,?,NULL)"),
    item: db.prepare("INSERT INTO open_items VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,0,?,?,0,'open',1)"),
    terms: db.prepare("INSERT INTO trade_invoice_terms VALUES(?,?,'0',0)"),
    segment: db.prepare("INSERT INTO trade_control_segments VALUES(?,?,?,?,?)"),
    amounts: db.prepare("INSERT INTO fx_item_amounts VALUES(?,?,'spot',?,?,1,?,?,?,?,0)"),
  };
  const sourceJournal = journal.get();
  for (let n = 0; n < SEEDED_ITEMS; n++) {
    const { id, side, currency, day, rateFrom, gross, segments, dimensions } = seededItem(n);
    const snapshot = rate.get(company, currency, rateFrom) as { rate_e8: number; factor: number };
    const scaled = (gross * snapshot.rate_e8) / 1e8 / snapshot.factor;
    const held = Math.max(1, Math.round(scaled * (currency === "JPY" ? 100 : 1)));
    const [party, control] = side === "AR" ? ["C1", "1300"] : ["V1", "2100"];
    insert.source.run(company, id, `GOLDEN-${n}`, sourceJournal);
    const dates = [day, day, day, day];
    const header = [company, id, side, party, control, dimensions, currency];
    insert.item.run(...header, ...dates, gross, gross, gross, gross);
    insert.terms.run(company, id);
    for (const segment of segments)
      insert.segment.run(company, id, segment.key, segment.gross, segment.gross);
    const rateColumns = [rateFrom, snapshot.rate_e8, snapshot.factor];
    insert.amounts.run(company, id, currency, ...rateColumns, held, held);
  }
}

type Steps = ReturnType<typeof fxRevaluationSteps>;
type PostedItem = "split" | "partial" | "settled" | "payable" | "yen" | "cancelled" | "target";
type PostedItems = Record<PostedItem, string>;

/** The services' part of the golden ledger, each id fixed. */
export function goldenLedger(env: InventoryTestLedger, steps: Steps) {
  const revision = async (itemId: string) =>
    (
      await steps.rows<{ revision: number }>(
        "SELECT revision FROM open_items WHERE item_id=?",
        itemId,
      )
    )[0]?.revision ?? 0;
  const dated = (day: string) => ({ accountingDate: day, documentDate: day, taxDate: day });
  const header = (n: number, day: string) => ({
    company,
    actionId: fixedId("02000000", n),
    ...dated(day),
  });
  async function invoice(n: number, day: string, lines: ReturnType<typeof fxLine>[], changes = {}) {
    await steps.rate(day, `0.9${n}`);
    const documentId = fixedId("01000000", n);
    const command = fxInvoice(day, lines, { side: "AR", party: "C1", documentId, ...changes });
    return (await steps.postFx(command)).receipt.documentId;
  }
  const line = (id: string, price: string, code: string) =>
    fxLine(id, "CONSULT", price, "EXEMPT", { dimensions: { DEPT: code } });
  async function settle(n: number, side: TradeSide, day: string, itemId: string, gross: number) {
    const items = [{ itemId, revision: await revision(itemId), gross, takeDiscount: false }];
    const party = side === "AR" ? "C1" : "V1";
    const paymentId = fixedId("03000000", n);
    const command = { company, paymentId, side, party, currency: "USD", ...dated(day), items };
    const preview = await env.ledger.service.previewSettlement(command as TradeSettlementCommand);
    const rate = preview.fx?.rate;
    await env.ledger.service.confirmSettlement({
      command: command as TradeSettlementCommand,
      fingerprint: preview.fingerprint,
      idempotencyKey: fixedId("04000000", n),
      confirmation: "POST",
      ...(rate && { rate: { validFrom: rate.validFrom, version: rate.version } }),
    });
  }
  return {
    seedItems: () => withRaw(env.ledger.filename, (db) => db.transaction(insertSeededItems)(db)),
    /** Two segments, a partial and a full receipt, a payable, JPY, one to cancel and one to apply to. */
    postItems: async (): Promise<PostedItems> => ({
      split: await invoice(1, "2026-07-02", [
        line("L1", "1000.00", "D001"),
        line("L2", "500.00", "D002"),
      ]),
      partial: await invoice(2, "2026-07-03", [line("L1", "700.00", "D003")]),
      settled: await invoice(3, "2026-07-03", [line("L1", "300.00", "D004")]),
      payable: await invoice(4, "2026-07-04", [fxLine("L1", "RENT", "800.00", "EXEMPT")], {
        side: "AP",
        party: "V1",
      }),
      yen: await invoice(5, "2026-07-05", [line("L1", "90000", "D005")], { currency: "JPY" }),
      cancelled: await invoice(6, "2026-07-06", [line("L1", "400.00", "D006")]),
      target: await invoice(7, "2026-07-07", [line("L1", "600.00", "D007")]),
    }),
    /** Before the July run: a cancel (refused once U is open) and an advance. */
    async julyActions(items: PostedItems) {
      await steps.act({
        ...header(1, "2026-07-10"),
        kind: "cancel",
        itemId: items.cancelled,
        revision: await revision(items.cancelled),
        relatedRevision: null,
        reason: "Fictional cancellation",
      });
      await steps.act({
        ...header(2, "2026-07-20"),
        ...{ kind: "advance", side: "AR", party: "C1", currency: "USD", gross: 25_000 },
        dimensions: {},
      });
    },
    /**
     * August, before D: partial, full and payable settlements and the advance applied; `after`
     * runs after each of them.
     */
    async augustActivity(items: PostedItems, after: () => Promise<unknown> = async () => {}) {
      await settle(1, "AR", "2026-08-10", items.partial, 40_000);
      await after();
      await settle(2, "AR", "2026-08-12", items.settled, 30_000);
      await after();
      await settle(3, "AP", "2026-08-15", items.payable, 20_000);
      await after();
      const advance = fixedId("02000000", 2);
      await steps.act({
        ...header(3, "2026-08-20"),
        kind: "apply",
        sourceId: advance,
        sourceRevision: await revision(advance),
        targetId: items.target,
        targetRevision: await revision(items.target),
        gross: 25_000,
      });
      await after();
    },
  };
}

/** Every row run `runId` wrote: column names, then each row as its JSON array (one line each). */
export function runRows(raw: Database.Database, runId: string) {
  const table = (sql: string) => {
    const statement = raw.prepare(sql).raw();
    const rows = statement.all({ company, run: runId }) as unknown[][];
    return {
      columns: statement.columns().map((column) => column.name),
      rows: rows.map((row) => JSON.stringify(row)),
    };
  };
  const ofRun = "company_id=@company AND run_id=@run";
  const entries = `SELECT journal_id FROM fx_revaluation_journals WHERE ${ofRun}`;
  const ofEntries = `company_id=@company AND entry_id IN (${entries}) ORDER BY entry_id,line_no`;
  return {
    run: table(`SELECT * FROM fx_revaluation_runs WHERE ${ofRun}`),
    lines: table(
      `SELECT * FROM fx_revaluation_lines WHERE ${ofRun} ORDER BY object_kind,object_id`,
    ),
    journals: table(`SELECT * FROM fx_revaluation_journals WHERE ${ofRun} ORDER BY journal_id`),
    unrealized: table(`SELECT * FROM fx_unrealized_entries WHERE company_id=@company
      AND source_kind='revaluation' AND source_id=@run ORDER BY item_id,pl_account,dimension_key`),
    entries: table(`SELECT * FROM journal_entries WHERE company_id=@company AND id IN (${entries})
      ORDER BY sequence`),
    entryLines: table(`SELECT * FROM journal_lines WHERE ${ofEntries}`),
    lineCurrency: table(`SELECT * FROM journal_line_currency WHERE ${ofEntries}`),
  };
}
