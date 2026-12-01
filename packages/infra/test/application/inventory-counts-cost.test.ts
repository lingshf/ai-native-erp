// INV-17a AC16, AC17 and AC19 (D809): whether a count posts a journal follows its movements'
// cost, not its grouped lines. A count costing nothing posts no journal and its events and
// movements keep journal_id NULL; any cost posts one journal that every movement points to, with
// surplus and shortage grouped apart so equal amounts never net to nothing.
import Database from "better-sqlite3";
import { InventoryService } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  countSteps,
  inventoryRejection,
  seedInventoryTemplate,
  stockLine,
  useInventoryLedger,
} from "../support/inventory-ledger.ts";
import { returnSteps } from "../support/inventory-returns.ts";
import { withReadonly } from "../support/trade-ledger.ts";

const env = useInventoryLedger("erp-inv17a-cost", (file) => seedInventoryTemplate(file, "100"));
const { purchase, snapshot, layerRemaining, expectReconciled } = returnSteps(env);
const { service, approval, submitCount, approveCount, cancelCount, countRows } = countSteps(env);
const units = (count: number) => count * 1_000_000;
const counted = (product: string, countedQuantity: string, surplusCost?: string) => ({
  product,
  countedQuantity,
  ...(surplusCost === undefined ? {} : { surplusCost }),
});
const query = (sql: string, ...params: unknown[]) =>
  withReadonly(env.ledger.filename, (raw) => raw.prepare(sql).all(...params));
const journalCount = async () =>
  ((await query("SELECT COUNT(*) AS n FROM journal_entries")) as { n: number }[])[0].n;
/** A count's events and movements with the journal each carries, in writing order. */
const countLedger = async (countId: string) => ({
  events: await query(
    "SELECT kind,journal_id FROM inventory_count_events WHERE count_id=? ORDER BY kind",
    countId,
  ),
  movements: await query(
    "SELECT kind,product_id,quantity_micros,cost_minor,journal_id FROM inventory_movements WHERE count_id=? ORDER BY sequence",
    countId,
  ),
});
const journalOfEvent = async (countId: string, kind: "approved" | "cancelled") =>
  (
    (await query(
      "SELECT journal_id FROM inventory_count_events WHERE count_id=? AND kind=?",
      countId,
      kind,
    )) as { journal_id: string | null }[]
  )[0].journal_id;
const journalLinesOf = (journalId: string | null) =>
  query(
    "SELECT account_code,debit_minor,credit_minor FROM journal_lines WHERE entry_id=? ORDER BY account_code,debit_minor",
    journalId,
  );
const quantityOf = async (product: string) =>
  (await new InventoryService(env.store).balance("DEFAULT", product)).quantityMicros;
const allRows = async () => ({ ledger: await snapshot(), counts: await countRows() });

/** AC16: approve and cancel a count costing nothing; no journal, every journal_id NULL. */
async function expectJournalFree(countId: string, day: string, product: string, change: number) {
  const journals = await journalCount();
  const quantity = await quantityOf(product);
  expect((await service().previewApprove(approval(countId, day))).journal).toBeNull();
  expect(await approveCount(countId, day)).toMatchObject({ state: "posted" });
  expect(await journalCount()).toBe(journals);
  expect(await quantityOf(product)).toBe(quantity + change);
  const before = await allRows();
  await expect(approveCount(countId, day)).rejects.toEqual(
    inventoryRejection("INVENTORY_COUNT_STATE", "countId", { state: "posted", action: "approve" }),
  );
  expect(await allRows()).toEqual(before);
  expect(await cancelCount(countId, day)).toMatchObject({ state: "cancelled" });
  expect(await journalCount()).toBe(journals);
  expect(await quantityOf(product)).toBe(quantity);
  const { events, movements } = await countLedger(countId);
  expect(events).toEqual([
    { kind: "approved", journal_id: null },
    { kind: "cancelled", journal_id: null },
  ]);
  expect(movements).toHaveLength(2);
  for (const movement of movements)
    expect(movement).toMatchObject({ product_id: product, cost_minor: 0, journal_id: null });
}

describe("INV-17a zero cost (real SQLite, D809)", () => {
  it("zero cost: a surplus at manual cost 0 on a product with no stock builds a zero-cost layer", async () => {
    await submitCount("count-1", "2026-06-03", [counted("NUT", "1", "0")]);
    await expectJournalFree("count-1", "2026-06-03", "NUT", units(1));
    const [layer] = await query(
      "SELECT original_quantity_micros,original_cost_minor FROM inventory_layers WHERE product_id='NUT'",
    );
    expect(layer).toEqual({ original_quantity_micros: units(1), original_cost_minor: 0 });
    expect(await layerRemaining()).toEqual([
      expect.objectContaining({ remaining_quantity_micros: 0, remaining_cost_minor: 0 }),
    ]);
  });

  it("zero cost: a shortage consuming only zero-cost layers, then the seed count is cancellable", async () => {
    await submitCount("seed", "2026-06-02", [counted("BOLT", "2", "0")]);
    await approveCount("seed", "2026-06-02");
    await submitCount("count-1", "2026-06-03", [counted("BOLT", "1")]);
    const consumptions = () =>
      query("SELECT quantity_micros,cost_minor FROM inventory_consumptions");
    await expectJournalFree("count-1", "2026-06-03", "BOLT", -units(1));
    expect(await consumptions()).toEqual([{ quantity_micros: units(1), cost_minor: 0 }]);
    expect(await layerRemaining()).toEqual([
      expect.objectContaining({ remaining_quantity_micros: units(2), remaining_cost_minor: 0 }),
    ]);
    expect(await cancelCount("seed", "2026-06-04")).toMatchObject({ state: "cancelled" });
    expect(await quantityOf("BOLT")).toBe(0);
  });
});

/** NUT bought 10 at 1.00, so a shortage of 1 costs 100. */
const stockedNut = () => purchase(1, "2026-06-01", [stockLine("L1", "NUT", "10", "1.00")]);
/** Approve then cancel `countId`; every movement points to its event's journal. */
async function expectOneJournalEach(countId: string) {
  const journals = await journalCount();
  await approveCount(countId, "2026-06-03");
  const approved = await journalOfEvent(countId, "approved");
  expect(approved).not.toBeNull();
  await cancelCount(countId, "2026-06-04");
  const cancelled = await journalOfEvent(countId, "cancelled");
  expect(cancelled).not.toBeNull();
  expect(await journalCount()).toBe(journals + 2);
  const { movements } = await countLedger(countId);
  expect(movements.map((movement) => (movement as { journal_id: string }).journal_id)).toEqual([
    approved,
    approved,
    cancelled,
    cancelled,
  ]);
  await expectReconciled(["2026-06-03", "2026-06-04"]);
  return { approved, cancelled };
}

describe("INV-17a mixed and offsetting cost (real SQLite, D809)", () => {
  it("mixed cost: a zero-cost surplus and a costed shortage share one journal of the costed groups", async () => {
    await stockedNut();
    await submitCount("count-1", "2026-06-03", [counted("BOLT", "1", "0"), counted("NUT", "9")]);
    const { approved, cancelled } = await expectOneJournalEach("count-1");
    expect(await journalLinesOf(approved)).toEqual([
      { account_code: "1310", debit_minor: 0, credit_minor: 100 },
      { account_code: "5000", debit_minor: 100, credit_minor: 0 },
    ]);
    expect(await journalLinesOf(cancelled)).toEqual([
      { account_code: "1310", debit_minor: 100, credit_minor: 0 },
      { account_code: "5000", debit_minor: 0, credit_minor: 100 },
    ]);
  });

  it("offsetting cost: equal surplus and shortage on the same accounts post four lines, not none", async () => {
    await stockedNut();
    const raw = new Database(env.ledger.filename);
    try {
      raw.exec("UPDATE trade_products SET overage_account=shrinkage_account");
    } finally {
      raw.close();
    }
    await submitCount("count-1", "2026-06-03", [counted("BOLT", "1", "1.00"), counted("NUT", "9")]);
    const { approved, cancelled } = await expectOneJournalEach("count-1");
    const fourLines = [
      { account_code: "1310", debit_minor: 0, credit_minor: 100 },
      { account_code: "1310", debit_minor: 100, credit_minor: 0 },
      { account_code: "5000", debit_minor: 0, credit_minor: 100 },
      { account_code: "5000", debit_minor: 100, credit_minor: 0 },
    ];
    expect(await journalLinesOf(approved)).toEqual(fourLines);
    expect(await journalLinesOf(cancelled)).toEqual(fourLines);
  });
});
