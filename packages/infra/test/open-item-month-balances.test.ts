// PERF-AGE (D871 AC1, AC3, AC4): the hand-computed fixture of design/tasks/PERF-AGE-trade-ageing-cache.md.
// One CNY AR invoice of 1,130.00 (net 1,000.00, tax 130.00), dated 2026-01-05, due 2026-01-31; a
// 130.00 receipt on 2026-01-20, a 400.00 receipt on 2026-02-10 and a 100.00 advance applied on
// 2026-03-05. The domain rejects any event dated before an item's latest one, so ledger A posts them
// in date order, and ledger B posts the last two and then receives A's 2026-01-20 receipt row as a
// raw back-dated insert, which only the triggers see (D874 ②). The table stores what each item has
// been reduced by (D874 ①); the balance is the original amount minus that reduction.
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, expect, it } from "vitest";
import { cachedMonthBalances } from "./support/open-item-month-balances.ts";
import { ageingLedger } from "./support/trade-ageing-ledger.ts";
import { seedTradeTemplate, withReadonly } from "./support/trade-ledger.ts";

let directory: string;
let a: Awaited<ReturnType<typeof ageingLedger>>, b: Awaited<ReturnType<typeof ageingLedger>>;
const invoiceId = randomUUID();
const card = (amount: string) => ({ count: 1, amount, top: [[invoiceId, "2026-01-31", amount]] });
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-perf-age-"));
  const template = join(directory, "template.sqlite");
  await seedTradeTemplate(template);
  a = await ageingLedger(template, join(directory, "a.sqlite"), invoiceId);
  b = await ageingLedger(template, join(directory, "b.sqlite"), invoiceId);
  await a.postInvoice();
  expect(await a.rows()).toEqual([["2026-01", 113000, 0]]);
  await a.receive(13000, "2026-01-20"); // 100,000×130/1,130: net 115.04, tax 14.96
  await a.receive(40000, "2026-02-10"); // 88,496×400/1,000: net 353.98, tax 46.02
  await a.applyAdvance(10000, "2026-03-05"); // 53,098×100/600: net 88.50, tax 11.50
});
afterAll(async () => {
  await a?.close();
  await b?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});

const final = [
  ["2026-01", 100000, 1],
  ["2026-02", 60000, 2],
  ["2026-03", 50000, 3],
];
it("AC1 writes one row per month in which the invoice changed", async () => {
  expect(await a.rows()).toEqual(final);
});

it("AC1 a back-dated receipt updates the later rows in the same insert", async () => {
  await b.postInvoice();
  await b.receive(40000, "2026-02-10"); // 100,000×400/1,130: net 353.98, tax 46.02
  await b.applyAdvance(10000, "2026-03-05"); // 64,602×100/730: net 88.50, tax 11.50
  expect(await b.rows()).toEqual([
    ["2026-01", 113000, 0],
    ["2026-02", 73000, 1],
    ["2026-03", 63000, 2],
  ]);
  expect(await b.overdueCard("2026-02")).toEqual(card("730.00"));
  await b.close();
  const raw = new Database(b.filename);
  try {
    raw.pragma("foreign_keys = OFF");
    raw.prepare("ATTACH DATABASE ? AS a").run(a.filename);
    // The payment, receipt and journal behind A's row are not copied, so only their guard is lifted.
    raw.exec("DROP TRIGGER settlements_payment_source");
    const inserted = raw
      .prepare(
        "INSERT INTO settlements SELECT * FROM a.settlements WHERE item_id=? AND accounting_date='2026-01-20'",
      )
      .run(invoiceId);
    expect(inserted.changes).toBe(1);
  } finally {
    raw.close();
  }
  // No row is added; January, February and March all move, and every amount matches ledger A.
  expect(await b.rows()).toEqual(final);
  const invoiceRows = (file: string) =>
    withReadonly(file, (db) => cachedMonthBalances(db).filter((row) => row.item_id === invoiceId));
  expect(await invoiceRows(b.filename)).toEqual(await invoiceRows(a.filename));
});

// Balances after all three events: gross, net, tax, overdue days, bucket, historical revision.
const expected = {
  "2026-01": [100000, 88496, 11504, 0, "notDue", 2],
  "2026-02": [60000, 53098, 6902, 28, "overdue1_30", 3],
  "2026-03": [50000, 44248, 5752, 59, "overdue31_60", 4],
} as const;

it.for(Object.entries(expected))("AC1 reports, details and ages %s", async ([month, row]) => {
  const report = await a.service.report("DEFAULT", { month, limit: 100 });
  const item = report.items.find((found) => found.documentId === invoiceId);
  const [gross, net, tax, days, bucket, version] = row;
  expect(item).toMatchObject({
    remainingGrossMinor: gross,
    remainingNetMinor: net,
    remainingTaxMinor: tax,
    overdueDays: days,
    ageingBucket: bucket,
    version,
  });
  expect((await a.service.itemDetail("DEFAULT", invoiceId, month)).selected).toEqual(item);
  const totals = expect.objectContaining({
    currency: "CNY",
    invoiceGrossMinor: gross,
    [bucket]: gross,
  });
  expect(report.totals).toEqual([totals]);
  const cutoff = report.asOf as string;
  const ageing = await a.repository((repo) =>
    repo.tradeAgeing("DEFAULT", { side: "AR" }, cutoff, cutoff, 5),
  );
  expect(ageing.totals).toEqual([totals]);
  expect(ageing.overdue.map((due) => [due.remainingGrossMinor, due.overdueDays])).toEqual(
    days > 0 ? [[gross, days]] : [],
  );
});

it("AC1 reports the balance with no month selected and nothing before the invoice", async () => {
  const report = await a.service.report("DEFAULT", { limit: 100 });
  const item = report.items.find((found) => found.documentId === invoiceId);
  expect(item).toMatchObject({ remainingGrossMinor: 50000, remainingNetMinor: 44248, version: 4 });
  const before = await a.repository(async (repo) => [
    await repo.tradeReportItem("DEFAULT", invoiceId, "2025-12-31", "2025-12-31"),
    (await repo.tradeReport("DEFAULT", {}, "2025-12-31", "2025-12-31", { limit: 100 })).items,
  ]);
  expect(before).toEqual([null, []]);
});

it("AC1 home insights follow the month rows", async () => {
  expect(await a.overdueCard("2026-01")).toBeUndefined();
  expect(await a.overdueCard("2026-02")).toEqual(card("600.00"));
  expect(await a.overdueCard("2026-03")).toEqual(card("500.00"));
});

async function sourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory()
        ? sourceFiles(join(directory, entry.name))
        : [join(directory, entry.name)],
    ),
  );
  return nested.flat();
}

it("AC4 no production source writes the table: only the migration's triggers do", async () => {
  const root = join(import.meta.dirname, "..", "..");
  const packages = await readdir(root);
  const files = (
    await Promise.all(packages.map((name) => sourceFiles(join(root, name, "src")).catch(() => [])))
  ).flat();
  expect(files.length).toBeGreaterThan(100);
  const writes =
    /(INSERT\s+(OR\s+\w+\s+)?INTO|UPDATE|DELETE\s+FROM|REPLACE\s+INTO)\s+["`]?open_item_month_balances\b/iu;
  const writers = [];
  for (const file of files) if (writes.test(await readFile(file, "utf8"))) writers.push(file);
  expect(writers).toEqual([]);
});
