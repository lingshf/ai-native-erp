// INV-14 (INV-AC-37, -38, -39, -41; design/inventory-design.md §16.3, §16.7, §16.8): count
// storage on real SQLite. Book quantities take one query, count groups block earlier cancels
// until reversed, the subledger and the inventory page sign the four count kinds, and the state
// CASE matches a fixed table.
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { InventoryGroupRef } from "@erp/core/application";
import {
  type InventoryCountEventKind,
  inventoryCountStore,
} from "../../src/storage/inventory-counts.ts";
import { inventoryPageRepository } from "../../src/storage/inventory-page.ts";
import { inventoryLaterGroups } from "../../src/storage/inventory-return-reads.ts";
import type { InventoryMovement } from "../../src/storage/inventory-rows.ts";
import { int, str } from "../../src/storage/trade-document-rows.ts";
import { inventorySubledger } from "../../src/storage/trade-reporting-inventory.ts";
import type { Connection } from "../../src/storage/types.ts";
import { countDate } from "../support/inventory-count-fixture.ts";
import {
  cancelCount,
  decide,
  postedCount,
  submit,
  units,
} from "../support/inventory-count-ledger.ts";
import { INVENTORY_ACCOUNT } from "../support/inventory-ledger.ts";
import {
  company,
  postedStockLedger,
  stockInvoices,
  withConnection,
} from "../support/inventory-return-fixture.ts";

let directory: string, source: string;
let copies = 0;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-inv14-storage-"));
  source = join(directory, "source.sqlite");
  await postedStockLedger(source);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});
async function onFreshLedger(work: (db: Connection) => Promise<unknown>) {
  const filename = join(directory, `ledger-${copies++}.sqlite`);
  await copyFile(source, filename);
  await withConnection(filename, work);
}

const productColumns =
  "name,active,revision,valid_from,valid_to,type,expense_account,revenue_account,allowed_tax_codes,default_dimensions,inventory_account,cogs_account,shrinkage_account,overage_account";
/** `count` stock products cloned from NUT, P-0001 upwards, in one statement. */
async function cloneNut(db: Connection, count: number) {
  await db.query(
    `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<?) INSERT INTO trade_products(company_id,code,${productColumns}) SELECT company_id,printf('P-%04d',i),${productColumns} FROM trade_products, n WHERE company_id=? AND code='NUT'`,
    [count, company],
  );
  return Array.from({ length: count }, (_, i) => `P-${String(i + 1).padStart(4, "0")}`);
}
/** The number of SQL calls `read` makes on `db`. */
async function queriesOf(db: Connection, read: (counted: Connection) => Promise<unknown>) {
  let queries = 0;
  await read({
    ...db,
    query: (sql, params) => {
      queries++;
      return db.query(sql, params);
    },
  });
  return queries;
}

it("book as of", async () => {
  await onFreshLedger(async (db) => {
    const products = ["BOLT", "NUT", ...(await cloneNut(db, 1_998))];
    const day = "2026-01-12";
    const store = (counted: Connection) => inventoryCountStore(counted);

    // D788: both reads together take a fixed number of queries, the same at every size up to
    // 2,000 (501 is past the old 500-product chunk). Here that is one query per read.
    const queriesAt = (size: number) =>
      queriesOf(db, async (c) => {
        const some = products.slice(0, size);
        await store(c).bookAsOf(company, some, day);
        await store(c).latestLayers(company, some);
      });
    for (const size of [1, 100, 501, 2_000]) expect(await queriesAt(size), `${size}`).toBe(2);
    const book = await store(db).bookAsOf(company, products, day);
    expect(book.size).toBe(2_000);
    expect(book.get("BOLT")).toBe(units(6));
    const page = inventoryPageRepository(db);
    for (const product of products.slice(0, 100))
      expect(book.get(product), product).toBe(
        (await page.inventoryBalance(company, product, day))?.quantityMicros,
      );
  });
});
it("later groups", async () => {
  await onFreshLedger(async (db) => {
    const counted = await postedCount(db);
    const later = (after: InventoryMovement, self: InventoryGroupRef) =>
      inventoryLaterGroups(db, {
        company,
        products: [after.product],
        afterSequence: after.sequence,
        fromDate: after.accountingDate,
        self,
        limit: 10,
      });
    const invoice = { kind: "document", id: stockInvoices.purchase } as const;

    expect(await later(counted.receipt, invoice)).toEqual({
      documents: [stockInvoices.sale],
      credits: [],
      counts: ["count-1"],
    });
    // A credit note's cancel is blocked the same way: its exclusion is true on count rows.
    expect((await later(counted.receipt, { kind: "credit", id: "credit-1" })).counts).toEqual([
      "count-1",
    ]);
    expect((await later(counted.shortage, { kind: "count", id: "count-1" })).counts).toEqual([]);
    await cancelCount(db, counted);
    // Reversed count movements no longer block, and their reversals are never candidates.
    expect((await later(counted.receipt, invoice)).counts).toEqual([]);
  });
});

it("subledger and page", async () => {
  await onFreshLedger(async (db) => {
    const subledger = async () => {
      const { sql, values } = inventorySubledger(company, "9999-12-31");
      const rows = await db.query(
        `WITH ${sql} SELECT account,balance FROM inventory_subledger`,
        values,
      );
      return Object.fromEntries(rows.map((row) => [str(row.account), int(row.balance)]));
    };
    const page = inventoryPageRepository(db);
    const movements = async (product: string) =>
      (await page.inventoryMovementPage(company, product, { limit: 50 })).items.filter(
        (line) => line.countId,
      );
    const before = (await subledger())[INVENTORY_ACCOUNT];

    const counted = await postedCount(db);

    expect((await subledger())[INVENTORY_ACCOUNT]).toBe(before - 200 + 300);
    const [shortage] = await movements("BOLT");
    expect(shortage).toMatchObject({
      kind: "count_shortage",
      documentId: null,
      side: null,
      externalNo: null,
    });
    expect(shortage).toMatchObject({
      countId: "count-1",
      countNumber: "SC-000001",
      quantityMicros: -units(1),
      costMinor: -200,
    });
    expect((await movements("NUT")).map((line) => [line.kind, line.costMinor])).toEqual([
      ["count_surplus", 300],
    ]);
    const store = inventoryCountStore(db);
    expect((await store.latestLayers(company, ["BOLT", "NUT"])).get("NUT")?.sequence).toBe(
      counted.surplus.sequence,
    );

    await cancelCount(db, counted);

    expect((await subledger())[INVENTORY_ACCOUNT]).toBe(before);
    expect((await movements("BOLT")).map((line) => [line.kind, line.costMinor])).toEqual([
      ["count_shortage", -200],
      ["count_shortage_reversal", 200],
    ]);
    expect((await movements("NUT")).map((line) => [line.kind, line.costMinor])).toEqual([
      ["count_surplus", 300],
      ["count_surplus_reversal", -300],
    ]);
    expect((await store.countMovements(company, "count-1")).map((m) => m.kind)).toEqual([
      "count_shortage",
      "count_surplus",
      "count_shortage_reversal",
      "count_surplus_reversal",
    ]);
  });
});

/** Event sets tried on one count each and the state `countStateSql` gives. */
const stateTable: [InventoryCountEventKind[], string][] = [
  [[], "submitted"],
  [["approved"], "posted"],
  [["rejected"], "rejected"],
  [["approved", "cancelled"], "cancelled"],
  // Refused by inventory_count_events_cancel: the count stays submitted.
  [["cancelled"], "submitted"],
];
const refusedCancel = (error: unknown) =>
  expect(String(error)).toMatch("inventory count must be approved before it is cancelled");
it("state case", async () => {
  await onFreshLedger(async (db) => {
    for (const [index, [events]] of stateTable.entries()) {
      const countId = `count-${index + 1}`;
      await submit(db, countId, `SC-00000${index + 1}`);
      for (const kind of events) await decide(db, countId, kind).catch(refusedCancel);
    }
    const store = inventoryCountStore(db);
    const all = await store.countPage(company, { limit: 10 });
    expect(all.items.map((count) => [count.number, count.state])).toEqual(
      stateTable.map(([, state], index) => [`SC-00000${index + 1}`, state]).reverse(),
    );
    const posted = await store.countPage(company, { state: "posted", limit: 10 });
    expect(posted.items.map((count) => count.countId)).toEqual(["count-2"]);
    const first = await store.countPage(company, { limit: 2 });
    const rest = await store.countPage(company, { limit: 10, cursor: first.nextCursor ?? "" });
    expect([...first.items, ...rest.items].map((count) => count.number)).toEqual(
      all.items.map((c) => c.number),
    );
    const read = await store.readCount(company, "count-4");
    expect([read?.state, read?.lineCount, read?.differenceCount, read?.accountingDate]).toEqual([
      "cancelled",
      1,
      1,
      countDate,
    ]);
    expect(read?.events.map((event) => event.kind)).toEqual(["approved", "cancelled"]);
    const lines = await store.countLines(company, "count-1", { onlyDifferences: true, limit: 10 });
    expect(lines.items.map((line) => line.product)).toEqual(["BOLT"]);
  });
});
