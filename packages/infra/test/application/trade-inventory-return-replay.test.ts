// INV-11 AC-4 (§15.9, D705): returns and their reversals replay layer by layer from the stored
// movements, on every date and after a restart; and §15.6: a purchase return reads the cost of
// sales account in one batched history read, only for products with a rounding difference.
// Fixtures use fixed ids and dates.
import { InventoryService, type MasterDataRepository } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { stockLine, useInventoryLedger } from "../support/inventory-ledger.ts";
import { onHandOf, readStoredLedger, replayLayers } from "../support/inventory-replay.ts";
import { journalOf, returned, returnSteps } from "../support/inventory-returns.ts";

const env = useInventoryLedger("erp-inv11-replay");
const { ledger } = env;
const { purchase, sale, creditOn, cancelCreditOn, rebindInventory, withRepository } =
  returnSteps(env);
const DAYS = ["2026-02-01", "2026-02-02", "2026-02-03", "2026-02-04", "2026-02-05", "2026-02-06"];
const RETURN_KINDS = [
  "purchase_return",
  "sales_return",
  "purchase_return_reversal",
  "sales_return_reversal",
];

describe("INV-11 replay (real SQLite)", () => {
  it("AC-4 replays every return kind layer by layer on every date and after a restart", async () => {
    // Two accounts, so a quantity or cost moved between layers cannot hide in an account total.
    await purchase(1, DAYS[0], [stockLine("L1", "BOLT", "10", "10.00")]);
    await rebindInventory("BOLT", "1320");
    await purchase(2, DAYS[0], [stockLine("L1", "BOLT", "10", "12.00")]);
    await sale(3, DAYS[1], [stockLine("L1", "BOLT", "15", "20.00")]);
    await creditOn(3, 100, DAYS[2], [returned("L1", "7")]);
    await creditOn(2, 101, DAYS[3], [returned("L1", "3")]);
    await creditOn(3, 102, DAYS[3], [returned("L1", "2")]);
    await cancelCreditOn(102, 3, 103, DAYS[4]);
    await cancelCreditOn(101, 2, 104, DAYS[4]);
    await sale(4, DAYS[5], [stockLine("L1", "BOLT", "8", "20.00")]);
    await env.store.close();
    env.store = createMasterDataStore({ filename: ledger.filename });

    const stored = await readStoredLedger(ledger.filename, "BOLT");
    const kinds = new Set(stored.movements.map((movement) => movement.kind));
    expect(RETURN_KINDS.filter((kind) => kinds.has(kind))).toEqual(RETURN_KINDS);
    // The last sale takes from a sales return's layer, so replay must have rebuilt it exactly.
    const takenFrom = stored.consumptions.filter((item) => item.movementSequence === 10);
    expect(takenFrom.map((item) => item.layerSequence)).toEqual([2, 4]);
    expect(replayLayers(stored)).toEqual(stored.layers);

    const inventory = new InventoryService(env.store);
    for (const day of DAYS) {
      const balance = await inventory.balance("DEFAULT", "BOLT", day);
      const { quantityMicros, valueMinor } = balance;
      expect({ quantityMicros, valueMinor }, day).toEqual(onHandOf(replayLayers(stored, day)));
    }
  });
});

describe("INV-11 purchase return reads (real SQLite)", () => {
  /** Counts the repository's history config reads while `work` runs. */
  async function historyConfigReads<T>(work: () => Promise<T>) {
    const reads: string[][] = [];
    const counting = (repo: MasterDataRepository) =>
      new Proxy(repo, {
        get(target, key, receiver) {
          const value = Reflect.get(target, key, receiver);
          if (key !== "tradeConfig" && key !== "tradeConfigsByCodes") return value;
          return (...args: unknown[]) => {
            if (args[3] !== undefined) reads.push([args[2]].flat() as string[]);
            return (value as (...all: unknown[]) => unknown).apply(target, args);
          };
        },
      });
    const result = await withRepository(counting, work);
    return { result, reads };
  }

  it("reads cost of sales once for all products with a rounding difference and never without one", async () => {
    await purchase(1, DAYS[0], [
      stockLine("L1", "NUT", "3", "3.33"),
      stockLine("L2", "NUT", "3", "3.33"),
      stockLine("L3", "NUT", "3", "3.33"),
      stockLine("L4", "BOLT", "10", "10.00"),
    ]);
    const exact = await historyConfigReads(() => creditOn(1, 100, DAYS[1], [returned("L4", "3")]));
    expect(exact.reads).toEqual([]);
    expect(journalOf(exact.result.preview).map((line) => line.account)).not.toContain("5000");

    const rounded = await historyConfigReads(() =>
      creditOn(
        1,
        101,
        DAYS[2],
        ["L1", "L2", "L3", "L4"].map((id) => returned(id, "1")),
      ),
    );
    // Preview and confirm each plan once: one read of NUT each, BOLT has no difference.
    expect(rounded.reads).toEqual([["NUT"], ["NUT"]]);
    expect(journalOf(rounded.result.preview)).toContainEqual({
      account: "5000",
      debit: 3,
      credit: 0,
    });
  });
});
