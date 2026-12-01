// INV-17a AC7, AC8 and AC10: cancelling a count against later documents (§16.8), the ledger
// staying reconciled and replayable across counts, and the count state machine.
import { InventoryService } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  countSteps,
  fixedId,
  inventoryRejection,
  seedInventoryTemplate,
  stockLine,
  useInventoryLedger,
} from "../support/inventory-ledger.ts";
import { returnSteps } from "../support/inventory-returns.ts";

const env = useInventoryLedger("erp-inv17a-cancel", (file) => seedInventoryTemplate(file, "100"));
const { purchase, sale, cancelOn, snapshot, layerRemaining, expectReconciled } = returnSteps(env);
const { service, submitCount, approval, approveCount, cancelCount, countRows } = countSteps(env);
const bolt = (countedQuantity: string) => [{ product: "BOLT", countedQuantity }];
const cancelOrder = (params: object) =>
  inventoryRejection("INVENTORY_CANCEL_ORDER", "itemId", params);
const stateError = (state: string, action: string) =>
  inventoryRejection("INVENTORY_COUNT_STATE", "countId", { state, action });
const allRows = async () => ({ ledger: await snapshot(), counts: await countRows() });

describe("INV-17a cancel (real SQLite)", () => {
  it("cancel order: a posted count blocks an earlier invoice's cancel until it is cancelled (§16.8)", async () => {
    await purchase(1, "2026-06-01", [stockLine("L1", "BOLT", "10", "1.00")]);
    await submitCount("count-1", "2026-06-05", bolt("8"));
    await approveCount("count-1", "2026-06-05");
    await sale(2, "2026-06-08", [stockLine("L1", "BOLT", "3", "2.00")]);
    const before = await allRows();
    await expect(cancelOn(fixedId(1), 101, "2026-06-09")).rejects.toEqual(
      cancelOrder({ laterDocuments: fixedId(2), laterCounts: "count-1" }),
    );
    await expect(cancelCount("count-1", "2026-06-09")).rejects.toEqual(
      cancelOrder({ laterDocuments: fixedId(2) }),
    );
    expect(await allRows()).toEqual(before);
    await cancelOn(fixedId(2), 102, "2026-06-09");
    expect(await cancelCount("count-1", "2026-06-09")).toMatchObject({ state: "cancelled" });
    expect(await layerRemaining()).toEqual([
      expect.objectContaining({
        sequence: 1,
        remaining_quantity_micros: 10_000_000,
        remaining_cost_minor: 1000,
      }),
    ]);
    await cancelOn(fixedId(1), 103, "2026-06-09");
    expect(await layerRemaining()).toEqual([
      expect.objectContaining({
        sequence: 1,
        remaining_quantity_micros: 0,
        remaining_cost_minor: 0,
      }),
    ]);
    await expectReconciled(["2026-06-05", "2026-06-08", "2026-06-09"]);
  });

  it("reconcile replay: balances as of each day stay what they were live, and the ledger reconciles", async () => {
    const inventory = new InventoryService(env.store);
    const live = new Map<string, unknown>();
    const record = async (day: string) => live.set(day, await inventory.balance("DEFAULT", "BOLT"));
    await purchase(1, "2026-06-01", [stockLine("L1", "BOLT", "10", "1.00")]);
    await purchase(2, "2026-06-02", [stockLine("L1", "BOLT", "10", "1.30")]);
    await record("2026-06-02");
    await submitCount("count-1", "2026-06-03", bolt("13"));
    await approveCount("count-1", "2026-06-03");
    await record("2026-06-03");
    await sale(3, "2026-06-04", [stockLine("L1", "BOLT", "5", "2.00")]);
    await record("2026-06-04");
    await submitCount("count-2", "2026-06-06", bolt("11"));
    await approveCount("count-2", "2026-06-06");
    await record("2026-06-06");
    // FIFO left 8 of L2 after the shortage and the sale (1,040); the surplus 3 at L2's 1.30 adds 390.
    expect(live.get("2026-06-06")).toMatchObject({ quantityMicros: 11_000_000, valueMinor: 1430 });
    await cancelCount("count-2", "2026-06-07");
    await record("2026-06-07");
    for (const [day, balance] of live)
      expect(await inventory.balance("DEFAULT", "BOLT", day), day).toEqual(balance);
    await expectReconciled([...live.keys()]);
  });
});

describe("INV-17a state (real SQLite)", () => {
  it("state: repeat approval, cancelling a submitted count, rejecting a posted one and any action on a rejected one", async () => {
    await purchase(1, "2026-06-01", [stockLine("L1", "BOLT", "10", "1.00")]);
    await submitCount("posted", "2026-06-02", bolt("9"));
    await submitCount("waiting", "2026-06-02", bolt("9"));
    await submitCount("refused", "2026-06-02", bolt("9"));
    await approveCount("posted", "2026-06-02");
    expect(
      await service().reject({ company: "DEFAULT", countId: "refused", reason: "Recount" }),
    ).toMatchObject({
      state: "rejected",
    });
    const before = await allRows();
    const cancel = (countId: string) => ({
      company: "DEFAULT",
      countId,
      accountingDate: "2026-06-03",
    });
    const reject = (countId: string) => ({ company: "DEFAULT", countId, reason: "Again" });
    const refusals: [() => Promise<unknown>, unknown][] = [
      [() => approveCount("posted", "2026-06-03"), stateError("posted", "approve")],
      [() => service().previewCancel(cancel("waiting")), stateError("submitted", "cancel")],
      [() => service().reject(reject("posted")), stateError("posted", "reject")],
      [
        () => service().previewApprove(approval("refused", "2026-06-03")),
        stateError("rejected", "approve"),
      ],
      [() => service().previewCancel(cancel("refused")), stateError("rejected", "cancel")],
      [() => service().reject(reject("refused")), stateError("rejected", "reject")],
    ];
    for (const [attempt, refusal] of refusals) await expect(attempt()).rejects.toEqual(refusal);
    expect(await allRows()).toEqual(before);
  });
});
