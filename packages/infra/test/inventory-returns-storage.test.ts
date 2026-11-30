// INV-09 (INV-AC-22, INV-AC-23; design/inventory-design.md §15.4, §15.7): the return writes on real
// SQLite. The subledger follows every return and return reversal on every date, and the later
// groups query keys returns by credit note and excludes only the typed self group.
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { InventoryGroupRef } from "@erp/core/application";
import {
  inventoryLaterGroups,
  inventoryMovementsOfCredit,
  inventoryReturnedQuantities,
} from "../src/storage/inventory-return-reads.ts";
import type { InventoryMovement } from "../src/storage/inventory-rows.ts";
import { int, str } from "../src/storage/trade-document-rows.ts";
import { inventorySubledger } from "../src/storage/trade-reporting-inventory.ts";
import type { Connection } from "../src/storage/types.ts";
import { INVENTORY_ACCOUNT } from "./support/inventory-ledger.ts";
import {
  addCredit,
  company,
  counter,
  firstMovement,
  inventoryDigest,
  postedStockLedger,
  returnOf,
  reversalOf,
  seedInventoryReturn,
  stockInvoices,
  withConnection,
  writeReturn,
  writeReversal,
} from "./support/inventory-return-fixture.ts";

const RETURN_DAY = "2026-03-02";
const REVERSAL_DAY = "2026-03-09";
const CURRENT = "9999-12-31";

let directory: string, source: string;
let copies = 0;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-inv09-storage-"));
  source = join(directory, "source.sqlite");
  await postedStockLedger(source);
  // Seeding and posting three invoices exceed the default hook timeout under a loaded full suite.
}, 60_000);
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** Runs `work` on a fresh copy of the posted stock ledger; returns the copy's file name. */
async function onFreshLedger(work: (db: Connection) => Promise<unknown>): Promise<string> {
  const filename = join(directory, `ledger-${copies++}.sqlite`);
  await copyFile(source, filename);
  await withConnection(filename, work);
  return filename;
}

const balances = (rows: readonly Record<string, unknown>[]) =>
  Object.fromEntries(rows.map((row) => [str(row.account), int(row.balance)]));
async function subledger(db: Connection, cutoff: string) {
  const { sql, values } = inventorySubledger(company, cutoff);
  return balances(
    await db.query(`WITH ${sql} SELECT account,balance FROM inventory_subledger`, values),
  );
}
/** The open layers' remaining cost per account: the current subledger by conservation (§3). */
async function remainingByAccount(db: Connection) {
  return balances(
    await db.query(
      "SELECT inventory_account AS account,sum(remaining_cost_minor) AS balance FROM inventory_layers WHERE company_id=? GROUP BY inventory_account",
      [company],
    ),
  );
}

it("subledger includes returns", async () => {
  await onFreshLedger(async (db) => {
    const history: [string, Record<string, number>][] = [];
    /** Runs `write`, records the layers' balances on `day` and checks every recorded day. */
    async function step(day: string, write: () => Promise<unknown>) {
      await write();
      const now = await remainingByAccount(db);
      history.push([day, now]);
      for (const [past, expected] of history)
        expect(await subledger(db, past), past).toEqual(expected);
      expect(await subledger(db, CURRENT)).toEqual(now);
    }
    const receipt = await firstMovement(db, "receipt", stockInvoices.purchase);
    const issue = await firstMovement(db, "issue", stockInvoices.sale);
    const nextId = counter(100);
    const returned: InventoryMovement[] = [];
    await step("2026-02-28", async () => undefined);
    for (const [source, quantityMicros, day] of [
      [receipt, 2_000_000, "2026-03-01"],
      [issue, 1_000_000, "2026-03-02"],
    ] as const)
      await step(day, async () => {
        const creditId = nextId();
        await addCredit(db, source, creditId);
        returned.push(await writeReturn(db, returnOf(source, creditId, quantityMicros, day)));
      });
    const [purchaseReturn, salesReturn] = returned;
    await step("2026-03-03", () => writeReversal(db, reversalOf(purchaseReturn, "2026-03-03")));
    await step("2026-03-04", () => writeReversal(db, reversalOf(salesReturn, "2026-03-04")));

    const opening = history[0][1][INVENTORY_ACCOUNT];
    const [purchased, sold] = [purchaseReturn.costMinor, salesReturn.costMinor];
    expect(purchased * sold).toBeGreaterThan(0);
    expect(history.map(([, balance]) => balance[INVENTORY_ACCOUNT])).toEqual([
      opening,
      opening - purchased,
      opening - purchased + sold,
      opening + sold,
      opening,
    ]);
  });
});

const laterGroups = (db: Connection, after: InventoryMovement, self: InventoryGroupRef) =>
  inventoryLaterGroups(db, {
    company,
    products: [after.product],
    afterSequence: after.sequence,
    fromDate: after.accountingDate,
    self,
    limit: 10,
  });
const purchaseInvoice = { kind: "document", id: stockInvoices.purchase } as const;

it("later groups include credits", async () => {
  await onFreshLedger(async (db) => {
    const seeded = await seedInventoryReturn(db, { date: RETURN_DAY, nextId: counter(100) });
    const { receipt, issue, purchaseReturn, salesReturn } = seeded;
    const sources = [receipt.sequence, issue.sequence];
    // The cancelled sale's issue is reversed, so only the open sale is a later invoice.
    expect(await laterGroups(db, receipt, purchaseInvoice)).toEqual({
      documents: [stockInvoices.sale],
      credits: [purchaseReturn.creditId, salesReturn.creditId],
    });
    expect(await inventoryReturnedQuantities(db, company, sources)).toEqual(
      new Map([
        [receipt.sequence, 2_000_000],
        [issue.sequence, 1_000_000],
      ]),
    );

    const reversal = await writeReversal(db, reversalOf(salesReturn, REVERSAL_DAY));

    expect(await laterGroups(db, receipt, purchaseInvoice)).toEqual({
      documents: [stockInvoices.sale],
      credits: [purchaseReturn.creditId],
    });
    expect(await inventoryReturnedQuantities(db, company, sources)).toEqual(
      new Map([[receipt.sequence, 2_000_000]]),
    );
    const ofCredit = await inventoryMovementsOfCredit(db, company, String(salesReturn.creditId));
    expect(ofCredit.map((movement) => [movement.sequence, movement.kind])).toEqual([
      [salesReturn.sequence, "sales_return"],
      [reversal, "sales_return_reversal"],
    ]);
  });
});

it("later groups typed self", async () => {
  await onFreshLedger(async (db) => {
    const receipt = await firstMovement(db, "receipt", stockInvoices.purchase);
    const nextId = counter(200);
    const [first, second] = [nextId(), nextId()];
    const returns: InventoryMovement[] = [];
    for (const creditId of [first, second]) {
      await addCredit(db, receipt, creditId);
      returns.push(await writeReturn(db, returnOf(receipt, creditId, 1_000_000, RETURN_DAY)));
    }
    const [r1, r2] = returns;
    const selfR1 = { kind: "credit", id: first } as const;

    expect(await laterGroups(db, r1, selfR1)).toEqual({ documents: [], credits: [second] });
    await writeReversal(db, reversalOf(r2, REVERSAL_DAY));
    // R2's reversal row carries R2's credit id but is never a candidate.
    expect(await laterGroups(db, r1, selfR1)).toEqual({ documents: [], credits: [] });
    // The invoice as self keeps its own open return R1 as a later group.
    expect(await laterGroups(db, receipt, purchaseInvoice)).toEqual({
      documents: [stockInvoices.sale],
      credits: [first],
    });
  });
});

// Both copies start from the same posted ledger, so the seed's date and ids are the only inputs.
it("seedInventoryReturn gives the same inventory rows for the same date and ids", async () => {
  const seed = (db: Connection) =>
    seedInventoryReturn(db, { date: RETURN_DAY, nextId: counter(100) });
  const digests = [
    inventoryDigest(await onFreshLedger(seed)),
    inventoryDigest(await onFreshLedger(seed)),
  ];
  console.info(`INV-09 seedInventoryReturn inventory sha256 ${digests[0]}`);
  expect(digests[1]).toBe(digests[0]);
});
