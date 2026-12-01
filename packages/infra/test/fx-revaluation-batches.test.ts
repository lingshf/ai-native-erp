// FX-07 acceptance 3 (FX-AC-11): journal batches of at most 500 lines including counter lines,
// one-transaction rollback, and preview statements independent of the item count. The large
// fixtures clone a posted item in SQL; 1300 / 2100 are the AR / AP control accounts, 6611 / 6621
// the settings version 1 gain / loss accounts.
import { randomUUID } from "node:crypto";
import { FxRevaluationService, JournalService } from "@erp/core/application";
import Database from "better-sqlite3";
import { describe, expect, it, vi } from "vitest";
import { journalTools } from "../src/storage/journals.ts";
import { withRaw } from "./support/fx-amounts-fixture.ts";
import { fxRevaluationSteps } from "./support/fx-revaluation-steps.ts";
import { seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { company, fxInvoice, fxLine } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx07-batches", seedFxSettlementTemplate);
const steps = fxRevaluationSteps(env);
const { closing, receivable, revalue, rows, tableCounts } = steps;

type Raw = Parameters<Parameters<typeof withRaw>[1]>[0];
const CLONED: Record<string, Record<string, string>> = {
  trade_item_sources: { external_no: "'FX07-'||(c.value->>0)" },
  open_items: { dimensions: "json_object('DEPT',c.value->>1)" },
  trade_invoice_terms: {},
  trade_control_segments: { dimension_key: "json_object('DEPT',c.value->>1)" },
  fx_item_amounts: {},
};

/** Copies of item `source`, one per [new item id, DEPT value], in every table the item lives in. */
function cloneItem(db: Raw, source: string, clones: readonly (readonly [string, string])[]) {
  for (const [table, overrides] of Object.entries(CLONED)) {
    const columns = (db.pragma(`table_info(${table})`) as { name: string }[]).map((c) => c.name);
    const values = columns.map((name) =>
      name === "item_id" ? "c.value->>0" : (overrides[name] ?? `t.${name}`),
    );
    db.prepare(
      `INSERT INTO ${table}(${columns.join(",")}) SELECT ${values.join(",")} FROM ${table} t,
        json_each(?) c WHERE t.company_id=? AND t.item_id=?`,
    ).run(JSON.stringify(clones), company, source);
  }
}
const cloneIds = (count: number, dept: (n: number) => string) =>
  Array.from({ length: count }, (_, n) => [randomUUID(), dept(n)] as const);
const dept = (n: number) => `D${String(n % 300).padStart(3, "0")}`;

/** DEPT D000–D299; then an AR item (two per DEPT value) and an AP item (one per value) at 0.9. */
async function wideLedger() {
  await steps.saveSettings(1, "2026-07-01");
  await steps.departments(["D000"]);
  await withRaw(env.ledger.filename, (db) =>
    db
      .prepare(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<299)
        INSERT INTO dimension_values SELECT company_id,dimension_code,printf('D%03d',i),name,active,
        valid_from,valid_to,revision FROM dimension_values,n WHERE company_id=? AND value_code='D000'`)
      .run(company),
  );
  const ar = await receivable("2026-07-02", "0.9", [
    fxLine("L1", "CONSULT", "1000.00", "EXEMPT", { dimensions: { DEPT: "D000" } }),
  ]);
  const ap = fxInvoice("2026-07-02", [
    fxLine("L1", "RENT", "1000.00", "EXEMPT", { dimensions: { DEPT: "D000" } }),
  ]);
  const apId = (await steps.postFx(ap)).receipt.documentId;
  await withRaw(env.ledger.filename, (db) => {
    cloneItem(
      db,
      ar,
      cloneIds(599, (n) => dept(n + 1)),
    );
    cloneItem(
      db,
      apId,
      cloneIds(299, (n) => dept(n + 1)),
    );
  });
  await closing("2026-07-31", "0.92");
}

const journalLines = (journalId: string) =>
  rows<{ account: string; key: string; debit: number; credit: number }>(
    `SELECT account_code account,dimensions key,debit_minor debit,credit_minor credit
     FROM journal_lines WHERE entry_id=? ORDER BY line_no`,
    journalId,
  );
const signed = (line: { debit: number; credit: number }) => line.debit - line.credit;
const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

describe("FX-07 journal batches (acceptance 3)", () => {
  it("packs 600 control keys into balanced journals of at most 500 lines", async () => {
    await wideLedger();
    const { receipt } = await revalue("items", "2026-07-31");
    expect(receipt.journalIds).toHaveLength(3);
    const journals = await Promise.all(receipt.journalIds.map(journalLines));
    const all = journals.flat();
    for (const lines of journals) {
      expect(lines.length).toBeLessThanOrEqual(500);
      expect(sum(lines.map(signed))).toBe(0);
    }
    const control = all.filter((line) => ["1300", "2100"].includes(line.account));
    const keys = control.map((line) => `${line.account}${line.key}`);
    expect(new Set(keys).size).toBe(600);
    expect(keys).toHaveLength(600);
    expect(control.filter((line) => line.account === "1300").every((l) => l.debit === 4000)).toBe(
      true,
    );
    expect(control.filter((line) => line.account === "2100").every((l) => l.credit === 2000)).toBe(
      true,
    );
    const [delta] = await rows<{ delta: number; objects: number }>(
      `SELECT sum(delta_acc_minor) delta,count(*) objects FROM fx_revaluation_lines WHERE run_id=?`,
      receipt.runId,
    );
    expect(delta).toEqual({ delta: 900 * 2000, objects: 900 });
    expect(sum(control.map(signed))).toBe(600 * 2000 - 300 * 2000);
    const counter = all.filter((line) => ["6611", "6621"].includes(line.account));
    expect(counter).toHaveLength(600);
    expect(counter.filter((line) => line.account === "6611").every((l) => l.credit === 4000)).toBe(
      true,
    );
    const written = await rows<{ account: string; amount: number }>(
      `SELECT pl_account account,sum(amount_acc_minor) amount FROM fx_unrealized_entries
       WHERE source_id=? GROUP BY pl_account ORDER BY pl_account`,
      receipt.runId,
    );
    const booked = (account: string) =>
      Math.abs(sum(counter.filter((line) => line.account === account).map(signed)));
    expect(written).toEqual([
      { account: "6611", amount: booked("6611") },
      { account: "6621", amount: booked("6621") },
    ]);
  });

  it("nets one key with mixed signs, keeping the gain and loss lines apart", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await receivable("2026-07-02", "0.9");
    await receivable("2026-07-03", "0.94");
    await receivable("2026-07-04", "0.91", [fxLine("L1", "CONSULT", "500.00", "EXEMPT")]);
    await closing("2026-07-31", "0.92");
    const mixed = await revalue("items", "2026-07-31");
    expect(await journalLines(mixed.receipt.journalIds[0] as string)).toMatchObject([
      { account: "1300", debit: 500, credit: 0 },
      { account: "6611", debit: 0, credit: 2500 },
      { account: "6621", debit: 2000, credit: 0 },
    ]);
  });

  it("writes no control line for a key netting to zero", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await receivable("2026-07-02", "0.9");
    await receivable("2026-07-03", "0.94");
    await closing("2026-07-31", "0.92");
    const zero = await revalue("items", "2026-07-31");
    expect(await journalLines(zero.receipt.journalIds[0] as string)).toMatchObject([
      { account: "6611", debit: 0, credit: 2000 },
      { account: "6621", debit: 2000, credit: 0 },
    ]);
  });

  it("rolls back every row when the second journal fails", async () => {
    await wideLedger();
    const before = await tableCounts();
    const journals = new JournalService(env.store, journalTools);
    const commit = journals.commit.bind(journals);
    let calls = 0;
    journals.commit = (...args) => {
      calls += 1;
      return calls === 2 ? Promise.reject(new Error("injected")) : commit(...args);
    };
    const service = new FxRevaluationService(env.store, journals, journalTools);
    const request = { company, scope: "items" as const, revaluationDate: "2026-07-31" };
    const { fingerprint } = await service.preview(request);
    await expect(service.confirm({ ...request, fingerprint })).rejects.toThrow();
    expect(calls).toBe(2);
    expect(await tableCounts()).toEqual(before);
  });
});

describe("FX-07 preview statements (performance)", () => {
  it("prepares the same statements for 1,000 and 10,000 foreign items", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await steps.departments(["D000"]);
    const ar = await receivable("2026-07-02", "0.9");
    await closing("2026-07-31", "0.92");
    const statements = async (total: number) => {
      await withRaw(env.ledger.filename, (db) => {
        const existing = db.prepare("SELECT count(*) FROM fx_item_amounts").pluck().get() as number;
        cloneItem(
          db,
          ar,
          cloneIds(total - existing, () => "D000"),
        );
      });
      const prepare = vi.spyOn(Database.prototype, "prepare");
      try {
        const shown = await steps.preview("items", "2026-07-31");
        expect(shown.objectCount).toBe(total);
        return prepare.mock.calls.length;
      } finally {
        prepare.mockRestore();
      }
    };
    const thousand = await statements(1_000);
    const tenThousand = await statements(10_000);
    console.info(`FX-07 preview statements: 1,000 items ${thousand}, 10,000 items ${tenThousand}`);
    expect(tenThousand).toBe(thousand);
  });
});
