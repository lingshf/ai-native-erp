// INV-11: physical returns on credit notes (§15.2–§15.6, §15.9). A purchase return takes cost
// from its own receipt layer only; a sales return takes its issue back newest layer first into
// one new layer per account; both post on the credit's one journal, keep the date chain and
// reconcile on every date. Fixtures use fixed ids and dates.
import { InventoryService } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  fixedId,
  INVENTORY_ACCOUNT,
  inventoryRejection,
  stockLine,
  useInventoryLedger,
} from "../support/inventory-ledger.ts";
import { journalOf, returned, returnSteps } from "../support/inventory-returns.ts";

const env = useInventoryLedger("erp-inv11");
const { ledger } = env;
const {
  counts,
  purchase,
  sale,
  creditCommand,
  creditOn,
  cancelCreditOn,
  cancelOn,
  rebindInventory,
  returnMovements,
  layerRemaining,
  consumptionRows,
  snapshot,
  expectReconciled,
} = returnSteps(env);
const REBOUND = "1320";
const micros = (units: number) => units * 1_000_000;
const movement = (sequence: number, kind: string, day: string, qty: number, cost: number) => ({
  sequence,
  kind,
  accounting_date: day,
  line_id: "L1",
  quantity_micros: micros(qty),
  cost_minor: cost,
});

describe("INV-11 purchase returns (real SQLite)", () => {
  it("purchase return takes cost from its source layer only and refuses more than it holds", async () => {
    await purchase(1, "2026-02-01", [stockLine("L1", "BOLT", "10", "10.00")]);
    await purchase(2, "2026-02-01", [stockLine("L1", "BOLT", "5", "11.00")]);
    const [first, second] = await layerRemaining();
    const { preview } = await creditOn(1, 100, "2026-02-02", [returned("L1", "3")]);
    expect(preview.creditLines).toEqual([
      expect.objectContaining({ sourceLineId: "L1", quantity: "3", returnCost: 3195 }),
    ]);
    expect(preview.creditLines[0]).not.toHaveProperty("marginEffect");
    // Zero residual: no cost-of-sales line is written, the movement still is.
    expect(journalOf(preview).map((line) => line.account)).not.toContain("5000");
    expect(await returnMovements()).toEqual([
      {
        ...movement(3, "purchase_return", "2026-02-02", 3, 3195),
        credit_id: fixedId(100),
        source_sequence: 1,
        reverses_sequence: null,
      },
    ]);
    expect(await layerRemaining()).toEqual([
      { ...first, remaining_quantity_micros: micros(7), remaining_cost_minor: 7455 },
      second,
    ]);
    expect((await consumptionRows()).at(-1)).toMatchObject({
      movement_sequence: 3,
      layer_sequence: 1,
      cost_minor: 3195,
    });

    const before = await snapshot();
    const overCredited = await creditCommand(2, 101, "2026-02-03", [returned("L1", "6")]);
    await expect(ledger.service.previewAction(overCredited)).rejects.toMatchObject({
      issue: { path: "lines.L1.quantity", rule: "quantity" },
    });
    expect(await snapshot()).toEqual(before);

    await sale(3, "2026-02-03", [stockLine("L1", "BOLT", "6", "20.00")]);
    const sold = await snapshot();
    const short = await creditCommand(1, 102, "2026-02-04", [returned("L1", "2")]);
    await expect(ledger.service.previewAction(short)).rejects.toEqual(
      inventoryRejection("INVENTORY_RETURN_LAYER_SHORT", "lines.0.quantity", {
        product: "BOLT",
        available: "1",
        required: "2",
      }),
    );
    expect(await snapshot()).toEqual(sold);
  });
});

describe("INV-11 sales returns (real SQLite)", () => {
  /** BOLT sold 15 from a 1310 layer (10 for 10650) and a 1320 layer (5 of 10 for 6390). */
  async function soldAcrossTwoAccounts() {
    await purchase(1, "2026-02-01", [stockLine("L1", "BOLT", "10", "10.00")]);
    await rebindInventory("BOLT", REBOUND);
    await purchase(2, "2026-02-01", [stockLine("L1", "BOLT", "10", "12.00")]);
    await sale(3, "2026-02-02", [stockLine("L1", "BOLT", "15", "20.00")]);
  }
  const salesReturn = (sequence: number, day: string, qty: number, cost: number) => ({
    ...movement(sequence, "sales_return", day, qty, cost),
    credit_id: expect.any(String),
    source_sequence: 3,
    reverses_sequence: null,
  });
  const newLayer = (sequence: number, account: string, qty: number, cost: number) => ({
    sequence,
    inventory_account: account,
    remaining_quantity_micros: micros(qty),
    remaining_cost_minor: cost,
  });

  it("sales return takes the issue back newest layer first into one new layer per account", async () => {
    await soldAcrossTwoAccounts();
    const { preview } = await creditOn(3, 100, "2026-02-03", [returned("L1", "7")]);
    expect(preview.creditLines).toEqual([
      expect.objectContaining({ net: 14000, returnCost: 8520, marginEffect: 8520 - 14000 }),
    ]);
    await creditOn(3, 101, "2026-02-04", [returned("L1", "8")]);
    expect(await returnMovements()).toEqual([
      salesReturn(4, "2026-02-03", 5, 6390),
      salesReturn(5, "2026-02-03", 2, 2130),
      salesReturn(6, "2026-02-04", 8, 8520),
    ]);
    // Two returns cost the issue's 10650 + 6390 in total, as one full return does below.
    expect((await layerRemaining()).slice(2)).toEqual([
      newLayer(4, REBOUND, 5, 6390),
      newLayer(5, INVENTORY_ACCOUNT, 2, 2130),
      newLayer(6, INVENTORY_ACCOUNT, 8, 8520),
    ]);

    await sale(4, "2026-02-05", [stockLine("L1", "BOLT", "6", "20.00")]);
    const taken = (await consumptionRows()).filter(
      (row) => (row as { movement_sequence: number }).movement_sequence === 7,
    );
    expect(taken).toMatchObject([
      { layer_sequence: 2, quantity_micros: micros(5), cost_minor: 6390 },
      { layer_sequence: 4, quantity_micros: micros(1), cost_minor: 1278 },
    ]);
  });

  it("sales return of everything at once costs what two partial returns cost", async () => {
    await soldAcrossTwoAccounts();
    await creditOn(3, 100, "2026-02-03", [returned("L1", "15")]);
    expect(await returnMovements()).toEqual([
      salesReturn(4, "2026-02-03", 5, 6390),
      salesReturn(5, "2026-02-03", 10, 10650),
    ]);
  });
});

describe("INV-11 credit journal (real SQLite)", () => {
  it("credit journal of a purchase return credits inventory at cost and the residual to cost of sales", async () => {
    await purchase(1, "2026-02-01", [
      stockLine("L1", "NUT", "3", "3.33"),
      stockLine("L2", "BOLT", "10", "10.00"),
    ]);
    const before = counts();
    const { preview } = await creditOn(1, 100, "2026-02-02", [
      returned("L1", "1"),
      returned("L2", "3"),
    ]);
    expect(journalOf(preview)).toEqual(PURCHASE_RETURN_JOURNAL);
    expect(counts().journal_entries).toBe(before.journal_entries + 1);
  });

  it("credit journal of a sales return adds inventory and cost of sales, grouped per D662", async () => {
    await purchase(1, "2026-02-01", [stockLine("L1", "BOLT", "10", "10.00")]);
    await sale(2, "2026-02-02", [
      stockLine("L1", "BOLT", "4", "20.00"),
      stockLine("L2", "BOLT", "6", "20.00"),
    ]);
    const { preview } = await creditOn(2, 100, "2026-02-03", [
      returned("L1", "2"),
      returned("L2", "3"),
    ]);
    expect(journalOf(preview)).toEqual(SALES_RETURN_JOURNAL);
  });
});

describe("INV-11 reconciliation and dates (real SQLite)", () => {
  it("reconciles after returns and their cancellations on every date", async () => {
    const days = ["2026-02-01", "2026-02-02", "2026-02-03", "2026-02-04", "2026-02-05"];
    await purchase(1, days[0], [stockLine("L1", "BOLT", "10", "3.33")]);
    await sale(2, days[1], [stockLine("L1", "BOLT", "7", "20.00")]);
    await creditOn(2, 100, days[2], [returned("L1", "3")]);
    await expectReconciled(days.slice(0, 3));
    await creditOn(1, 101, days[3], [returned("L1", "3")]);
    await expectReconciled(days.slice(0, 4));
    await cancelCreditOn(101, 1, 102, days[4]);
    await cancelCreditOn(100, 2, 103, days[4]);
    await expectReconciled(days);
    const inventory = new InventoryService(env.store);
    const onHand = await Promise.all(days.map((day) => inventory.balance("DEFAULT", "BOLT", day)));
    expect(onHand.map((balance) => balance.quantityMicros)).toEqual([10, 3, 6, 3, 3].map(micros));
  });

  it("return dates follow the date chain and a reversal is dated on its cancellation", async () => {
    await purchase(1, "2026-02-01", [stockLine("L1", "BOLT", "10", "10.00")]);
    await sale(2, "2026-02-05", [stockLine("L1", "BOLT", "2", "20.00")]);
    const early = await creditCommand(1, 100, "2026-02-03", [returned("L1", "3")]);
    await expect(ledger.service.previewAction(early)).rejects.toEqual(
      inventoryRejection("INVENTORY_DATE_ORDER", "accountingDate", { earliestDate: "2026-02-05" }),
    );
    await creditOn(1, 101, "2026-02-06", [returned("L1", "3")]);
    await sale(3, "2026-02-08", [stockLine("L1", "BOLT", "1", "20.00")]);
    await cancelOn(fixedId(3), 104, "2026-02-08");
    await expect(cancelCreditOn(101, 1, 102, "2026-02-07")).rejects.toEqual(
      inventoryRejection("INVENTORY_DATE_ORDER", "accountingDate", { earliestDate: "2026-02-08" }),
    );
    await cancelCreditOn(101, 1, 103, "2026-02-09");
    const ofCredit = ((await returnMovements()) as CreditMovement[]).filter(
      (row) => row.credit_id === fixedId(101),
    );
    const dates = ofCredit.map((row) => row.accounting_date);
    expect(dates).toEqual(["2026-02-06", "2026-02-09"]);
  });
});

interface CreditMovement {
  readonly accounting_date: string;
  readonly credit_id: string | null;
}
const line = (account: string, debit: number, credit: number) => ({ account, debit, credit });
/** NUT 1 of 3 @3.33 costs 355 of its 1064 layer against 354 of gross less deductible tax. */
const PURCHASE_RETURN_JOURNAL = [
  line("2100", 376, 0),
  line("2100", 3390, 0),
  line("1400", 0, 22),
  line("1400", 0, 195),
  line(INVENTORY_ACCOUNT, 0, 3550),
  line("5000", 1, 0),
];
const SALES_RETURN_JOURNAL = [
  line("1300", 0, 4520),
  line("1300", 0, 6780),
  line("4000", 4000, 0),
  line("2200", 520, 0),
  line("4000", 6000, 0),
  line("2200", 780, 0),
  line(INVENTORY_ACCOUNT, 5325, 0),
  line("5000", 0, 5325),
];
