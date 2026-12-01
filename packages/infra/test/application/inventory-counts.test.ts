// INV-17a AC1–AC6a: stocktake submission and approval through `InventoryCountService` on the
// production master-data store (real SQLite). Purchases carry fully deductible VAT, so a layer
// costs exactly its net amount and the §16.4 / §16.5 examples come out as written.
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import {
  COUNT_RECORDED_AT,
  countSteps,
  inventoryRejection,
  seedInventoryTemplate,
  stockLine,
  useInventoryLedger,
} from "../support/inventory-ledger.ts";
import { returnSteps } from "../support/inventory-returns.ts";

const env = useInventoryLedger("erp-inv17a", (file) => seedInventoryTemplate(file, "100"));
const { purchase, snapshot, inventoryRows, consumptionRows } = returnSteps(env);
const { service, submitCount, approval, approveCount, countRows } = countSteps(env);
const units = (count: number) => count * 1_000_000;
const counted = (product: string, quantity: string, surplusCost?: string) => ({
  product,
  countedQuantity: quantity,
  ...(surplusCost === undefined ? {} : { surplusCost }),
});
/** Everything a refused command must leave unchanged: ledger, inventory and count rows. */
const allRows = async () => ({ ledger: await snapshot(), counts: await countRows() });
const journalLines = async (countId: string, day: string) =>
  (await service().previewApprove(approval(countId, day))).journal?.journals[0].lines.map(
    ({ account, debit, credit }) => ({ account, debit, credit }),
  );
/** BOLT and NUT each with layer L1 10 / 1,000 and layer L2 10 / 1,300 (§16.4). */
async function twoLayers() {
  await purchase(1, "2026-06-01", [
    stockLine("L1", "BOLT", "10", "1.00"),
    stockLine("L2", "NUT", "10", "1.00"),
  ]);
  await purchase(2, "2026-06-02", [
    stockLine("L1", "BOLT", "10", "1.30"),
    stockLine("L2", "NUT", "10", "1.30"),
  ]);
}

describe("INV-17a approval postings (real SQLite)", () => {
  it("shortage posting: FIFO 7 → 700 and 12 → 1,260, grouped on one journal (§16.4, D662)", async () => {
    await twoLayers();
    await submitCount("count-1", "2026-06-03", [counted("BOLT", "13"), counted("NUT", "8")]);
    expect(await journalLines("count-1", "2026-06-03")).toEqual([
      { account: "1310", debit: 0, credit: 1960 },
      { account: "5000", debit: 1960, credit: 0 },
    ]);
    const posted = await approveCount("count-1", "2026-06-03");
    expect(posted).toMatchObject({ state: "posted", accountingDate: "2026-06-03" });
    expect((await inventoryRows()).movements.slice(4)).toEqual([
      expect.objectContaining({
        kind: "count_shortage",
        quantity_micros: units(7),
        cost_minor: 700,
      }),
      expect.objectContaining({
        kind: "count_shortage",
        quantity_micros: units(12),
        cost_minor: 1260,
      }),
    ]);
    expect(await consumptionRows()).toEqual([
      {
        movement_sequence: 5,
        layer_sequence: 1,
        inventory_account: "1310",
        quantity_micros: units(7),
        cost_minor: 700,
      },
      {
        movement_sequence: 6,
        layer_sequence: 2,
        inventory_account: "1310",
        quantity_micros: units(10),
        cost_minor: 1000,
      },
      {
        movement_sequence: 6,
        layer_sequence: 4,
        inventory_account: "1310",
        quantity_micros: units(2),
        cost_minor: 260,
      },
    ]);
  });

  it("surplus posting: latest layer 3 → 390, manual 0 writes its layer but no journal line, no cost refused", async () => {
    await twoLayers();
    await submitCount("count-1", "2026-06-03", [counted("BOLT", "23"), counted("NUT", "21")]);
    await submitCount("count-2", "2026-06-03", [counted("BOLT", "23"), counted("NUT", "21", "0")]);
    expect(await journalLines("count-2", "2026-06-03")).toEqual([
      { account: "1310", debit: 390, credit: 0 },
      { account: "4000", debit: 0, credit: 390 },
    ]);
    await approveCount("count-2", "2026-06-03");
    expect((await inventoryRows()).layers.slice(4)).toEqual([
      expect.objectContaining({
        product_id: "BOLT",
        original_cost_minor: 390,
        remaining_quantity_micros: units(3),
      }),
      expect.objectContaining({
        product_id: "NUT",
        original_cost_minor: 0,
        remaining_quantity_micros: units(1),
      }),
    ]);
    // count-2 posted on count-1's date, so count-1's book snapshot is stale (§16.3).
    await expect(service().previewApprove(approval("count-1", "2026-06-03"))).rejects.toEqual(
      inventoryRejection("INVENTORY_COUNT_BOOK_CHANGED", "lines", {
        products: "BOLT,NUT",
        total: "2",
      }),
    );
  });

  it("surplus posting: a product that never had a layer and no manual cost is refused with no writes", async () => {
    await submitCount("count-1", "2026-06-03", [counted("NUT", "1")]);
    const before = await allRows();
    const refused = inventoryRejection("INVENTORY_COUNT_COST_MISSING", "lines", {
      products: "NUT",
      total: "1",
    });
    await expect(service().previewApprove(approval("count-1", "2026-06-03"))).rejects.toEqual(
      refused,
    );
    await expect(approveCount("count-1", "2026-06-03")).rejects.toEqual(refused);
    expect(await allRows()).toEqual(before);
  });

  it("simulated approval: no acknowledgement is refused unwritten; the event records the simulated roles", async () => {
    await twoLayers();
    await submitCount("count-1", "2026-06-03", [counted("BOLT", "19")]);
    const before = await allRows();
    const unacknowledged = { ...approval("count-1", "2026-06-03"), acknowledgeSimulated: false };
    await expect(service().approve(unacknowledged)).rejects.toMatchObject({
      code: "INVALID_INPUT",
      issue: { path: "acknowledgeSimulated", rule: "shape" },
    });
    expect(await allRows()).toEqual(before);
    await approveCount("count-1", "2026-06-03");
    const rows = await countRows();
    expect(rows.inventory_counts).toEqual([
      expect.objectContaining({
        prepared_role: "simulated-preparer",
        actor: "LOCAL",
        recorded_at: COUNT_RECORDED_AT,
      }),
    ]);
    expect(rows.inventory_count_events).toEqual([
      expect.objectContaining({
        kind: "approved",
        role: "simulated-approver",
        actor: "LOCAL",
        recorded_at: COUNT_RECORDED_AT,
      }),
    ]);
  });

  it("account missing: a differing product without count accounts is refused; an equal one needs none", async () => {
    await twoLayers();
    const raw = new Database(env.ledger.filename);
    try {
      raw.exec("UPDATE trade_products SET shrinkage_account=NULL, overage_account=NULL");
    } finally {
      raw.close();
    }
    await submitCount("count-1", "2026-06-03", [counted("BOLT", "19"), counted("NUT", "20")]);
    const before = await allRows();
    await expect(service().previewApprove(approval("count-1", "2026-06-03"))).rejects.toEqual(
      inventoryRejection("INVENTORY_COUNT_ACCOUNT_MISSING", "lines", {
        products: "BOLT",
        total: "1",
        account: "shrinkage",
      }),
    );
    expect(await allRows()).toEqual(before);
    await submitCount("count-2", "2026-06-03", [counted("BOLT", "20"), counted("NUT", "20")]);
    expect(await approveCount("count-2", "2026-06-03")).toMatchObject({ state: "posted" });
  });
});
