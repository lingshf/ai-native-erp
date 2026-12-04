// PERF-AGE (D871 AC2/AC3/AC5, D657): the mixed ledger of the adjacent upgrade. Legacy company F
// brings EUR opening items it then settles and applies; company DEFAULT (EUR) posts AP/AR invoices
// in EUR, USD and JPY with payments, an advance applied, a credit, a reversal and a cancellation.
// Counter ids and one fixed clock make its four source tables repeatable: the same file ran on
// base 5a4d349 (034) to write `fixtures/perf-age-base.json` (scripts/perf-age-baseline.ts).
import Database from "better-sqlite3";
import { FxService, MasterDataService } from "@erp/core/application";
import { executeLegacyImport } from "../../src/storage/legacy-import.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { policies, seedFxSettlementTemplate } from "./fx-settlement-steps.ts";
import { fxInvoice, fxLine } from "./fx-trade-fixture.ts";
import { choices, fixture, opening } from "./legacy-opening-fixture.ts";
import { rowHashes, tableColumns } from "./migration-rows.ts";
import { type Trader, trader } from "./trade-ageing-trader.ts";
import { oracleProjection } from "./trade-projection-oracle.ts";

/** The source tables the cache derives from, hashed whole across the upgrade. */
export const sourceTables = ["open_items", "settlements", "trade_actions", "trade_action_items"];
const cleanups: (() => void)[] = [];
const context = { onTestFinished: (fn: () => void) => cleanups.push(fn) } as Parameters<
  typeof fixture
>[0];

/** Moves the write-ahead log into the file, so a plain file copy holds every row. */
export function checkpoint(filename: string): void {
  const db = new Database(filename);
  try {
    db.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    db.close();
  }
}

function sql(filename: string, statement: string) {
  const db = new Database(filename);
  try {
    return db.prepare(statement).all() as Record<string, string>[];
  } finally {
    db.close();
  }
}

/** Imports legacy company F, opens 2026-01 for trade, then settles and applies its openings. */
async function legacyCompany(filename: string) {
  const f = fixture(context);
  try {
    await executeLegacyImport(f.snapshot, { target: filename, choices, openingItems: opening() });
  } finally {
    for (const cleanup of cleanups.splice(0)) cleanup();
  }
  sql(filename, "UPDATE legacy_import_runs SET status='reconciled' RETURNING id");
  const store = createMasterDataStore({ filename });
  try {
    const master = new MasterDataService(store);
    const periods = await master.periods("F", { limit: 12 });
    const january = periods.items.find((item) => item.month === "2026-01");
    await master.setPeriod(
      "F",
      "2026-01",
      january?.revision ?? 0,
      "open",
      "Fictional trade",
      true,
      ["trade", "tax"],
    );
  } finally {
    await store.close();
  }
  const ids = Object.fromEntries(
    sql(filename, "SELECT external_no,item_id FROM trade_item_sources WHERE company_id='F'").map(
      (row) => [row.external_no, row.item_id],
    ),
  ) as Record<string, string>;
  const f1 = trader(filename, "F", 1000);
  try {
    await f1.pay("AR", "C1", "EUR", ids["OPEN-1300-1"] as string, 30, "2026-01-31");
    await f1.pay("AP", "V1", "EUR", ids["OPEN-2100-1"] as string, 50, "2026-01-31");
    await f1.apply(ids["ADV-1300-1"] as string, ids["OPEN-1300-2"] as string, 40, "2026-01-31");
  } finally {
    await f1.close();
  }
}

const sale = (day: string, currency: string, quantity: string) =>
  fxInvoice(day, [fxLine("L1", "CONSULT", "100.00", "V20", { quantity })], {
    side: "AR",
    party: "C1",
    currency,
  });
const purchase = (day: string, currency: string, price: string) =>
  fxInvoice(day, [fxLine("L1", "RENT", price, "V20")], { currency });

/** DEFAULT's foreign and EUR trade over July to October 2026. */
async function foreignTrade(d: Trader) {
  const eurSale = await d.post(sale("2026-07-01", "EUR", "3"));
  const usdSale = await d.post(sale("2026-07-03", "USD", "2"));
  const jpyBuy = await d.post(purchase("2026-07-05", "JPY", "30000"));
  const eurBuy = await d.post(purchase("2026-07-08", "EUR", "100.00"));
  const cancelled = await d.post(sale("2026-07-09", "EUR", "1"));
  await d.credit(eurSale, "L1", "1", "2026-07-10");
  const payment = await d.pay("AR", "C1", "EUR", eurSale, 5_000, "2026-08-15");
  await d.pay("AR", "C1", "USD", usdSale, 10_000, "2026-08-20");
  await d.pay("AP", "V1", "JPY", jpyBuy, 12_000, "2026-09-01");
  const advance = await d.advance("AP", "V1", "EUR", 3_000, "2026-09-10");
  await d.apply(advance, eurBuy, 2_000, "2026-09-12");
  await d.reverse(payment, eurSale, "2026-10-05");
  await d.cancel(cancelled, "2026-10-06");
}

/** Builds the mixed ledger at `filename`, which must not exist yet. */
export async function mixedLedger(filename: string): Promise<void> {
  await legacyCompany(filename);
  await seedFxSettlementTemplate(filename);
  const d = trader(filename, "DEFAULT", 2000);
  try {
    await new FxService(d.store).saveSettings("DEFAULT", {
      ...policies[1],
      effectiveFrom: "2026-01-01",
    });
    await foreignTrade(d);
  } finally {
    await d.close();
  }
  checkpoint(filename);
}

/** Month ends from the first item month through the last event month, then no month. */
export function baselineCutoffs(filename: string): string[] {
  const [range] = sql(
    filename,
    `SELECT min(substr(d,1,7)) first,max(substr(d,1,7)) last FROM (SELECT accounting_date d FROM open_items
     UNION ALL SELECT accounting_date FROM settlements UNION ALL SELECT accounting_date FROM trade_actions)`,
  );
  const cutoffs = [];
  for (let month = range?.first as string; month <= (range?.last as string); ) {
    const [year, m] = month.split("-").map(Number) as [number, number];
    cutoffs.push(new Date(Date.UTC(year, m, 0)).toISOString().slice(0, 10));
    month = new Date(Date.UTC(year, m, 1)).toISOString().slice(0, 7);
  }
  return [...cutoffs, "9999-12-31"];
}

/** Each item's balances, historical revision and bucket at every baseline cutoff, per company. */
export function projectionReads(filename: string, build = oracleProjection) {
  const db = new Database(filename, { readonly: true });
  try {
    const companies = db.prepare("SELECT DISTINCT company_id FROM open_items ORDER BY 1").pluck();
    return Object.fromEntries(
      (companies.all() as string[]).flatMap((company) =>
        baselineCutoffs(filename).map((cutoff) => {
          const ageing = cutoff === "9999-12-31" ? "2030-01-01" : cutoff;
          const { sql: cte, values } = build(company, {}, cutoff, ageing, { detail: true });
          const read = db.prepare(`${cte} SELECT item_id,balance_gross,balance_net,balance_tax,
            historical_revision,bucket FROM aged ORDER BY item_id`);
          return [`${company} ${cutoff}`, read.all(...values)];
        }),
      ),
    );
  } finally {
    db.close();
  }
}

/** The source tables' columns and row hashes and the oracle reads: the adjacent baseline. */
export function baselineOf(filename: string) {
  const all = tableColumns(filename);
  const columns = Object.fromEntries(sourceTables.map((table) => [table, all[table] ?? []]));
  return { columns, hashes: rowHashes(filename, columns), reads: projectionReads(filename) };
}
