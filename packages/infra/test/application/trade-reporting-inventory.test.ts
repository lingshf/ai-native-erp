// INV-05: inventory control accounts in the trade GL reconciliation (INV-AC-9). The subledger
// is the signed movement cost through the cutoff by the account frozen on the layer, so the
// trade difference stays 0 on every date across rebinding, cross-layer issues and
// cancellations; legacy inventory GL is other source only, and AP/AR rows are unchanged.
import { describe, expect, it } from "vitest";
import type { TradeInvoiceLineInput, TradeReconciliationRow } from "@erp/core/domain";
import { tradeReportingRepository } from "../../src/storage/trade-reporting.ts";
import type { Connection } from "../../src/storage/types.ts";
import {
  fixedId,
  INVENTORY_ACCOUNT,
  inventorySteps,
  invoiceOnDay,
  stockLine,
  useInventoryLedger,
} from "../support/inventory-ledger.ts";
import { importLegacyJournal } from "../support/legacy-journal.ts";
import { withReadonly } from "../support/trade-ledger.ts";
import { legacyTradeReportingRepository } from "../support/trade-reporting-legacy.ts";

const env = useInventoryLedger("erp-inv05");
const { ledger } = env;
const { postFixed, cancelOn, rebindInventory, inventoryRows, consumptionRows } =
  inventorySteps(env);

const REBOUND = "1320";
const CURRENT = "9999-12-31";
const purchase = (n: number, day: string, lines: TradeInvoiceLineInput[]) =>
  postFixed(invoiceOnDay(n, day, lines));
const sale = (n: number, day: string, lines: TradeInvoiceLineInput[]) =>
  postFixed(invoiceOnDay(n, day, lines, { side: "AR", party: "C1" }));

const reconciliation = (cutoff: string) =>
  env.store.read((repo) => repo.tradeReconciliation("DEFAULT", cutoff));
const isInventory = (row: TradeReconciliationRow) =>
  [INVENTORY_ACCOUNT, REBOUND].includes(row.account);
async function inventoryAt(cutoff: string) {
  return (await reconciliation(cutoff)).filter(isInventory);
}
/** Subledger per inventory account on `cutoff`, after asserting the trade difference is 0. */
async function balancedSubledgers(cutoff: string) {
  const rows = await inventoryAt(cutoff);
  for (const row of rows)
    expect(row, `${row.account} on ${cutoff}`).toMatchObject({
      tradeDifferenceMinor: 0,
      openingGlMinor: 0,
      otherSourceMinor: 0,
    });
  return Object.fromEntries(rows.map((row) => [row.account, row.subledgerMinor]));
}
/** The open layers' remaining cost per account: the current subledger by conservation (§3). */
async function remainingByAccount() {
  const totals: Record<string, number> = {};
  for (const layer of (await inventoryRows()).layers as {
    inventory_account: string;
    remaining_cost_minor: number;
  }[])
    totals[layer.inventory_account] =
      (totals[layer.inventory_account] ?? 0) + layer.remaining_cost_minor;
  return totals;
}

const layerCosts = async () =>
  ((await inventoryRows()).layers as { original_cost_minor: number }[]).map(
    (layer) => layer.original_cost_minor,
  );
const consumedFrom = async (account: string) =>
  ((await consumptionRows()) as { inventory_account: string; cost_minor: number }[])
    .filter((row) => row.inventory_account === account)
    .reduce((sum, row) => sum + row.cost_minor, 0);

describe("INV-05 inventory reconciliation (real SQLite)", () => {
  it("AC-9 rebinding, a cross-account issue and its cancellation balance on every date", async () => {
    await purchase(1, "2026-02-01", [stockLine("L1", "BOLT", "10", "2.00")]);
    await rebindInventory("BOLT", REBOUND);
    await purchase(2, "2026-02-02", [stockLine("L1", "BOLT", "10", "3.00")]);
    await sale(3, "2026-02-03", [stockLine("L1", "BOLT", "15", "5.00")]);
    const [oldLayer, newLayer] = await layerCosts();
    const takenFromNew = await consumedFrom(REBOUND);
    expect(await consumedFrom(INVENTORY_ACCOUNT)).toBe(oldLayer);
    await cancelOn(fixedId(3), 900, "2026-02-04");
    // History is read after the cancellation: later actions never change earlier dates.
    expect(await balancedSubledgers("2026-01-31")).toEqual({ 1310: 0, 1320: 0 });
    expect(await balancedSubledgers("2026-02-01")).toEqual({ 1310: oldLayer, 1320: 0 });
    expect(await balancedSubledgers("2026-02-02")).toEqual({ 1310: oldLayer, 1320: newLayer });
    expect(await balancedSubledgers("2026-02-03")).toEqual({
      1310: 0,
      1320: newLayer - takenFromNew,
    });
    expect(await balancedSubledgers("2026-02-04")).toEqual({ 1310: oldLayer, 1320: newLayer });
    expect(await balancedSubledgers(CURRENT)).toEqual(await remainingByAccount());
  });

  it("AC-9 any posting and cancellation sequence keeps every date balanced down to zero", async () => {
    const dates = new Set<string>();
    async function step(day: string, run: () => Promise<unknown>) {
      await run();
      dates.add(day);
      for (const cutoff of dates) await balancedSubledgers(cutoff);
      expect(await balancedSubledgers(CURRENT)).toEqual(
        expect.objectContaining(await remainingByAccount()),
      );
    }
    await runSequence(step);
    expect(await balancedSubledgers(CURRENT)).toEqual({ 1310: 0, 1320: 0 });
  });

  it("AC-9 legacy inventory GL counts as other source only", async () => {
    await purchase(1, "2026-01-05", [stockLine("L1", "BOLT", "1", "2.00")]);
    const before = await inventoryAt(CURRENT);
    await importLegacyJournal(ledger.filename, INVENTORY_ACCOUNT, "100.00");
    const [row] = await inventoryAt(CURRENT);
    expect(row).toEqual({
      ...before[0],
      glMinor: before[0].glMinor + 10000,
      otherSourceMinor: 10000,
      differenceMinor: before[0].differenceMinor + 10000,
    });
    expect(row).toMatchObject({ openingGlMinor: 0, tradeDifferenceMinor: 0 });
  });

  it("AC-9 keeps AP/AR rows identical to the frozen pre-inventory query", async () => {
    const dates = new Set<string>();
    await runSequence(async (day, run) => {
      await run();
      dates.add(day);
    });
    await withReadonly(ledger.filename, async (raw) => {
      const db = {
        query: async (sql: string, values: readonly unknown[] = []) =>
          raw.prepare(sql).all(...values) as Record<string, unknown>[],
      } as Pick<Connection, "query">;
      for (const cutoff of [...dates, CURRENT]) {
        const optimized = await tradeReportingRepository(db).tradeReconciliation("DEFAULT", cutoff);
        const legacy = await legacyTradeReportingRepository(db).tradeReconciliation(
          "DEFAULT",
          cutoff,
        );
        expect(optimized.filter((row) => !isInventory(row))).toEqual(legacy);
        expect(optimized.filter(isInventory).map((row) => row.account)).toEqual([
          INVENTORY_ACCOUNT,
          REBOUND,
        ]);
      }
    });
  });
});

/**
 * Two products, a rebinding, sales crossing layers and accounts, then every document cancelled
 * in reverse order; `step` runs each action with its accounting date.
 */
async function runSequence(step: (day: string, run: () => Promise<unknown>) => Promise<void>) {
  await step("2026-01-05", () =>
    purchase(10, "2026-01-05", [
      stockLine("L1", "BOLT", "4", "2.00"),
      stockLine("L2", "NUT", "3", "3.00"),
    ]),
  );
  await step("2026-01-10", () =>
    purchase(11, "2026-01-10", [stockLine("L1", "BOLT", "6", "2.50")]),
  );
  await rebindInventory("NUT", REBOUND);
  await step("2026-01-15", () => purchase(12, "2026-01-15", [stockLine("L1", "NUT", "5", "4.00")]));
  await step("2026-01-20", () =>
    sale(13, "2026-01-20", [
      stockLine("L1", "BOLT", "7", "5.00"),
      stockLine("L2", "NUT", "6", "6.00"),
    ]),
  );
  await step("2026-01-25", () => sale(14, "2026-01-25", [stockLine("L1", "BOLT", "2", "5.00")]));
  for (const [n, day] of [
    [14, "2026-01-26"],
    [13, "2026-01-27"],
    [12, "2026-01-28"],
    [11, "2026-01-29"],
    [10, "2026-01-30"],
  ] as const)
    await step(day, () => cancelOn(fixedId(n), 900 + n, day));
}
