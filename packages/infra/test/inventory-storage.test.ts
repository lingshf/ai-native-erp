// INV-01a: the inventory storage modules round-trip movements, layers and consumptions on a
// migrated ledger, and the 021 triggers reject evidence that breaks §3 of
// design/inventory-design.md (stock products only, layers start as their receipt, consumptions
// belong to an issue of the layer's product and account, nothing but a layer's remainder changes).
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  inventoryConsumptionsOfMovement,
  inventoryMovementsOfDocument,
  openInventoryLayers,
} from "../src/storage/inventory-reads.ts";
import type { NewInventoryMovement } from "../src/storage/inventory-rows.ts";
import {
  insertInventoryConsumption,
  insertInventoryLayer,
  insertInventoryMovement,
  updateInventoryLayerRemaining,
} from "../src/storage/inventory-writes.ts";
import { sqliteBackend } from "../src/storage/sqlite.ts";
import type { Backend, Connection } from "../src/storage/types.ts";
import { postedTradeLedger } from "./support/inventory-fixture.ts";

const company = "DEFAULT",
  stock = "WIDGET",
  inventoryAccount = "1000";
let templateDirectory: string, template: string, directory: string;
let backend: Backend, db: Connection;
beforeAll(async () => {
  templateDirectory = await mkdtemp(join(tmpdir(), "erp-inv01a-storage-template-"));
  template = join(templateDirectory, "template.sqlite");
  await postedTradeLedger(template);
  // A full posted ledger exceeds the default hook timeout under a loaded full suite.
}, 60_000);
afterAll(async () => {
  if (templateDirectory) await rm(templateDirectory, { recursive: true, force: true });
});
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-inv01a-storage-"));
  const filename = join(directory, "ledger.sqlite");
  await copyFile(template, filename);
  backend = sqliteBackend({ filename });
  db = await backend.acquire(false, false);
  await db.query(
    "INSERT INTO trade_products SELECT company_id,?,'Fictional widget',1,1,valid_from,valid_to,'stock',NULL,revenue_account,allowed_tax_codes,default_dimensions,?,?,NULL,NULL FROM trade_products WHERE company_id=? AND code='CONSULT'",
    [stock, inventoryAccount, await rentExpenseAccount(), company],
  );
});
afterEach(async () => {
  await db?.release();
  await backend?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});

async function rentExpenseAccount(): Promise<string> {
  const [row] = await db.query(
    "SELECT expense_account FROM trade_products WHERE company_id=? AND code='RENT'",
    [company],
  );
  return String(row.expense_account);
}
/** A movement of the stock product on the first posted invoice line, under the first journal. */
async function movement(changes: Partial<NewInventoryMovement>): Promise<NewInventoryMovement> {
  const [line] = await db.query(
    "SELECT document_id,line_id FROM trade_document_lines WHERE company_id=? ORDER BY document_id,line_id LIMIT 1",
    [company],
  );
  const [journal] = await db.query(
    "SELECT id FROM journal_entries WHERE company_id=? ORDER BY id LIMIT 1",
    [company],
  );
  return {
    company,
    kind: "receipt",
    product: stock,
    accountingDate: "2026-04-20",
    documentId: String(line.document_id),
    lineId: String(line.line_id),
    quantityMicros: 1_000_000,
    costMinor: 300,
    journalId: String(journal.id),
    reversesSequence: null,
    creditId: null,
    sourceSequence: null,
    ...changes,
  };
}
/** A layer of the stock product opened by the receipt `sequence`, still whole. */
function layerOf(sequence: number, quantityMicros: number, costMinor: number) {
  return {
    company,
    sequence,
    product: stock,
    inventoryAccount,
    originalQuantityMicros: quantityMicros,
    originalCostMinor: costMinor,
  };
}
/** The part of `layerSequence` the issue `movementSequence` consumed. */
function consumptionOf(
  movementSequence: number,
  layerSequence: number,
  quantityMicros: number,
  costMinor: number,
) {
  return { company, movementSequence, layerSequence, inventoryAccount, quantityMicros, costMinor };
}
/** Inserts a receipt movement and opens its layer; returns the layer's sequence. */
async function receipt(quantityMicros: number, costMinor: number): Promise<number> {
  const sequence = await insertInventoryMovement(db, await movement({ quantityMicros, costMinor }));
  await insertInventoryLayer(db, layerOf(sequence, quantityMicros, costMinor));
  return sequence;
}
function setRemaining(sequence: number, quantityMicros: number, costMinor: number) {
  return updateInventoryLayerRemaining(db, {
    company,
    sequence,
    remainingQuantityMicros: quantityMicros,
    remainingCostMinor: costMinor,
  });
}

it("round-trips movements, layers and consumptions and reads open layers in FIFO order", async () => {
  const first = await receipt(2_000_000, 600);
  const second = await receipt(3_000_000, 1_200);
  const issue = await insertInventoryMovement(
    db,
    await movement({ kind: "issue", quantityMicros: 3_000_000, costMinor: 1_000 }),
  );
  const consumptions = [
    consumptionOf(issue, first, 2_000_000, 600),
    consumptionOf(issue, second, 1_000_000, 400),
  ];
  for (const consumption of consumptions) await insertInventoryConsumption(db, consumption);
  await setRemaining(first, 0, 0);
  await setRemaining(second, 2_000_000, 800);

  const { documentId } = await movement({});
  expect(
    (await inventoryMovementsOfDocument(db, company, documentId)).map((row) => [
      row.sequence,
      row.kind,
      row.quantityMicros,
      row.costMinor,
    ]),
  ).toEqual([
    [first, "receipt", 2_000_000, 600],
    [second, "receipt", 3_000_000, 1_200],
    [issue, "issue", 3_000_000, 1_000],
  ]);
  expect(await openInventoryLayers(db, company, stock)).toEqual([
    {
      ...layerOf(second, 3_000_000, 1_200),
      remainingQuantityMicros: 2_000_000,
      remainingCostMinor: 800,
    },
  ]);
  expect(await inventoryConsumptionsOfMovement(db, company, issue)).toEqual(consumptions);
});

it("reports a missing layer when its remainder is updated", async () => {
  await expect(setRemaining(999, 0, 0)).rejects.toMatchObject({ code: "NOT_FOUND" });
});

/** The query plan of the statement `read` sends, which then reads no rows. */
async function planOf(
  read: (connection: Pick<Connection, "query">) => Promise<unknown>,
): Promise<string[]> {
  const details: string[] = [];
  await read({
    async query(sql, parameters) {
      for (const row of await db.query(`EXPLAIN QUERY PLAN ${sql}`, parameters))
        details.push(String(row.detail));
      return [];
    },
  });
  return details;
}
// One SEARCH line and no "USE TEMP B-TREE FOR ORDER BY": each read is bounded by its index and
// already in the order it returns.
it.for([
  {
    read: "one invoice's movements",
    plan: () => planOf((c) => inventoryMovementsOfDocument(c, company, "AP-1")),
    expected:
      "SEARCH inventory_movements USING INDEX inventory_movements_document (company_id=? AND document_id=?)",
  },
  {
    read: "a product's open layers",
    plan: () => planOf((c) => openInventoryLayers(c, company, stock)),
    expected:
      "SEARCH inventory_layers USING INDEX inventory_layers_open (company_id=? AND product_id=?)",
  },
  {
    read: "one issue's consumptions",
    plan: () => planOf((c) => inventoryConsumptionsOfMovement(c, company, 1)),
    expected:
      "SEARCH inventory_consumptions USING PRIMARY KEY (company_id=? AND movement_sequence=?)",
  },
])("reads $read through its index, already in order", async ({ plan, expected }) => {
  expect(await plan()).toEqual([expected]);
});

describe("triggers reject", () => {
  it("a movement of a product that is not stock", async () => {
    await expect(insertInventoryMovement(db, await movement({ product: "RENT" }))).rejects.toThrow(
      "inventory movement needs a stock product",
    );
  });
  it("a reversal of a movement of the other kind", async () => {
    const layer = await receipt(1_000_000, 300);
    await expect(
      insertInventoryMovement(
        db,
        await movement({ kind: "issue_reversal", reversesSequence: layer }),
      ),
    ).rejects.toThrow("inventory reversal must reverse a movement of its kind");
  });
  it("changing or deleting a movement", async () => {
    const sequence = await receipt(1_000_000, 300);
    for (const sql of [
      "UPDATE inventory_movements SET cost_minor=0 WHERE sequence=?",
      "DELETE FROM inventory_movements WHERE sequence=?",
    ])
      await expect(db.query(sql, [sequence])).rejects.toThrow("immutable inventory evidence");
  });
  it("a layer that does not start as its receipt", async () => {
    const sequence = await insertInventoryMovement(db, await movement({}));
    await expect(insertInventoryLayer(db, layerOf(sequence, 2_000_000, 300))).rejects.toThrow(
      "inventory layer must start as its receipt",
    );
  });
  it("changing a layer's identity or deleting it", async () => {
    const sequence = await receipt(1_000_000, 300);
    await expect(
      db.query(
        "UPDATE inventory_layers SET original_cost_minor=0, remaining_cost_minor=0 WHERE sequence=?",
        [sequence],
      ),
    ).rejects.toThrow("inventory layer identity is immutable");
    await expect(
      db.query("DELETE FROM inventory_layers WHERE sequence=?", [sequence]),
    ).rejects.toThrow("immutable inventory evidence");
  });
  it("a consumption by a receipt or under another account, and changing it", async () => {
    const layer = await receipt(1_000_000, 300);
    const issue = await insertInventoryMovement(db, await movement({ kind: "issue" }));
    const consumption = consumptionOf(issue, layer, 1_000_000, 300);
    const rejected = "inventory consumption must be an issue of the layer product and account";
    await expect(
      insertInventoryConsumption(db, { ...consumption, movementSequence: layer }),
    ).rejects.toThrow(rejected);
    await expect(
      insertInventoryConsumption(db, {
        ...consumption,
        inventoryAccount: await rentExpenseAccount(),
      }),
    ).rejects.toThrow(rejected);
    await insertInventoryConsumption(db, consumption);
    for (const sql of [
      "UPDATE inventory_consumptions SET cost_minor=0 WHERE movement_sequence=?",
      "DELETE FROM inventory_consumptions WHERE movement_sequence=?",
    ])
      await expect(db.query(sql, [issue])).rejects.toThrow("immutable inventory evidence");
  });
});
