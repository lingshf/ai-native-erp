// INV-04: sales invoices of stock products issue FIFO with cost of sales in the same journal
// (AC-5), keep the date chain (AC-6), cancel in reverse order restoring the layers (AC-7),
// replay to the same state (AC-10), roll back as a whole (AC-15) and re-plan at confirm
// (AC-16 C1–C3). Fixtures are fixed ids; receipt costs include the non-deductible half of the
// VAT, so one unit at 2.00 costs 2.13 at the 13 % rate and 2.09 at 9 % (from 03-15).
import { describe, expect, it } from "vitest";
import { InventoryService } from "@erp/core/application";
import type { TradeInvoiceCommand, TradeInvoiceLineInput } from "@erp/core/domain";
import {
  consume,
  type FifoLayer,
  receive,
  restore,
  reverseReceipt,
} from "../../../core/src/domain/inventory-fifo.ts";
import {
  INVENTORY_ACCOUNT,
  inventoryRejection,
  inventorySteps,
  invoiceOnDay,
  keyOf,
  stockLine,
  useInventoryLedger,
} from "../support/inventory-ledger.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { withReadonly } from "../support/trade-ledger.ts";

const env = useInventoryLedger("erp-inv04");
const { ledger } = env;
const {
  postFixed,
  cancelOn,
  inventoryRows,
  consumptionRows,
  foreignKeyProblems,
  snapshot,
  withFailingAudit,
  overHttp,
} = inventorySteps(env);

const purchase = (n: number, day: string, lines: TradeInvoiceLineInput[]) =>
  invoiceOnDay(n, day, lines);
const sale = (n: number, day: string, lines: TradeInvoiceLineInput[]) =>
  invoiceOnDay(n, day, lines, { side: "AR", party: "C1" });
const confirmWith = (command: TradeInvoiceCommand, fingerprint: string) =>
  ledger.service.confirm({
    command,
    fingerprint,
    idempotencyKey: keyOf(command),
    confirmation: "POST",
  });
const journalOf = (preview: Awaited<ReturnType<typeof postFixed>>["preview"]) =>
  preview.journal.journals[0].lines.map(({ account, debit, credit }) => ({
    account,
    debit,
    credit,
  }));
const remaining = async () =>
  (await inventoryRows()).layers.map((row) => {
    const layer = row as { remaining_quantity_micros: number; remaining_cost_minor: number };
    return [layer.remaining_quantity_micros, layer.remaining_cost_minor];
  });
const kinds = async () =>
  (await inventoryRows()).movements.map((row) => (row as { kind: string }).kind);
const insufficient = (product: string, availableQuantity: string, requiredQuantity: string) =>
  inventoryRejection("INSUFFICIENT_STOCK", "lines.0.quantity", {
    product,
    availableQuantity,
    requiredQuantity,
  });

describe("INV-04 sales issues (real SQLite)", () => {
  it("AC-5 posts revenue, output tax and cost of sales in one journal; lines of one product consume in line order", async () => {
    await postFixed(purchase(1, "2026-02-01", [stockLine("L1", "BOLT", "10", "2.00")]));
    await postFixed(purchase(2, "2026-02-02", [stockLine("L1", "BOLT", "10", "4.00")]));
    const command = sale(3, "2026-02-03", [
      stockLine("L1", "BOLT", "6", "5.00"),
      stockLine("L2", "BOLT", "6", "5.00"),
    ]);
    const { preview, receipt } = await postFixed(command);
    const plan = {
      lines: [
        {
          kind: "issue",
          lineId: "L1",
          lineNo: 1,
          product: "BOLT",
          quantity: "6",
          cogsAccount: "5000",
          cost: 1278,
          margin: 1722,
          consumptions: [
            { layerSequence: 1, inventoryAccount: INVENTORY_ACCOUNT, quantity: "6", cost: 1278 },
          ],
        },
        {
          kind: "issue",
          lineId: "L2",
          lineNo: 2,
          product: "BOLT",
          quantity: "6",
          cogsAccount: "5000",
          cost: 1704,
          margin: 1296,
          consumptions: [
            { layerSequence: 1, inventoryAccount: INVENTORY_ACCOUNT, quantity: "4", cost: 852 },
            { layerSequence: 2, inventoryAccount: INVENTORY_ACCOUNT, quantity: "2", cost: 852 },
          ],
        },
      ],
    };
    expect(preview.inventory).toEqual(plan);
    expect(receipt.inventory).toEqual(plan);
    expect(journalOf(preview)).toEqual([
      { account: "1300", debit: 3390, credit: 0 },
      { account: "1300", debit: 3390, credit: 0 },
      { account: "4000", debit: 0, credit: 3000 },
      { account: "2200", debit: 0, credit: 390 },
      { account: "4000", debit: 0, credit: 3000 },
      { account: "2200", debit: 0, credit: 390 },
      { account: "5000", debit: 1278, credit: 0 },
      { account: INVENTORY_ACCOUNT, debit: 0, credit: 1278 },
      { account: "5000", debit: 1704, credit: 0 },
      { account: INVENTORY_ACCOUNT, debit: 0, credit: 1704 },
    ]);
    expect(await remaining()).toEqual([
      [0, 0],
      [8_000_000, 3408],
    ]);
    expect(await consumptionRows()).toEqual([
      expect.objectContaining({ movement_sequence: 3, layer_sequence: 1, cost_minor: 1278 }),
      expect.objectContaining({ movement_sequence: 4, layer_sequence: 1, cost_minor: 852 }),
      expect.objectContaining({ movement_sequence: 4, layer_sequence: 2, cost_minor: 852 }),
    ]);
    expect(await foreignKeyProblems()).toEqual([]);
  });

  it("AC-5 refuses short stock at preview and confirm, for one line or a product's line group, writing nothing", async () => {
    await postFixed(purchase(10, "2026-02-01", [stockLine("L1", "BOLT", "5", "2.00")]));
    const before = await snapshot();
    const none = sale(11, "2026-02-02", [stockLine("L1", "NUT", "1", "5.00")]);
    await expect(ledger.service.preview(none)).rejects.toEqual(insufficient("NUT", "0", "1"));
    const group = sale(12, "2026-02-02", [
      stockLine("L1", "BOLT", "3", "5.00"),
      stockLine("L2", "BOLT", "2.5", "5.00"),
    ]);
    await expect(ledger.service.preview(group)).rejects.toEqual(insufficient("BOLT", "5", "5.5"));
    await expect(postFixed(group)).rejects.toEqual(insufficient("BOLT", "5", "5.5"));
    expect(await snapshot()).toEqual(before);
  });

  it("writes the consumptions of a zero-cost issue but no cost of sales lines", async () => {
    // A whole invoice may not total zero; the zero-cost stock line rides with a priced one.
    await postFixed(
      purchase(20, "2026-02-01", [
        stockLine("L1", "BOLT", "5", "0.00"),
        stockLine("L2", "RENT", "1", "1.00"),
      ]),
    );
    const { preview } = await postFixed(
      sale(21, "2026-02-02", [stockLine("L1", "BOLT", "2", "5.00")]),
    );
    expect(preview.inventory?.lines).toEqual([
      expect.objectContaining({ cost: 0, margin: 1000, consumptions: [expect.anything()] }),
    ]);
    expect(journalOf(preview).map(({ account }) => account)).toEqual(["1300", "4000", "2200"]);
    expect(await consumptionRows()).toEqual([
      expect.objectContaining({ quantity_micros: 2_000_000, cost_minor: 0 }),
    ]);
  });
});

describe("INV-04 date chain and reverse-order cancellation (real SQLite)", () => {
  it("AC-6 runs the §5 example: cancelling an issue keeps the high-water, history reads the prefix", async () => {
    const bought = purchase(30, "2026-06-01", [stockLine("L1", "BOLT", "10", "2.00")]);
    const sold = sale(31, "2026-06-03", [stockLine("L1", "BOLT", "4", "5.00")]);
    await postFixed(bought);
    await postFixed(sold);
    await cancelOn(sold.documentId, 301, "2026-06-05");
    const backdated = sale(32, "2026-06-02", [stockLine("L1", "BOLT", "1", "5.00")]);
    const earliest = { earliestDate: "2026-06-05" };
    const dateOrder = inventoryRejection("INVENTORY_DATE_ORDER", "accountingDate", earliest);
    await expect(ledger.service.preview(backdated)).rejects.toEqual(dateOrder);
    await expect(postFixed(backdated)).rejects.toEqual(dateOrder);
    const inventory = new InventoryService(env.store);
    const onHand = async (asOf: string) => {
      const { quantityMicros, valueMinor } = await inventory.balance("DEFAULT", "BOLT", asOf);
      return [quantityMicros, valueMinor];
    };
    expect(await onHand("2026-06-04")).toEqual([6_000_000, 1254]);
    expect(await onHand("2026-06-05")).toEqual([10_000_000, 2090]);
    await expect(cancelOn(bought.documentId, 302, "2026-06-04")).rejects.toEqual(dateOrder);
    await cancelOn(bought.documentId, 303, "2026-06-05");
    expect(await remaining()).toEqual([[0, 0]]);
  });

  it("AC-7 cancels purchase, sale, sale in reverse order, restoring each sale's layers exactly", async () => {
    const other = purchase(40, "2026-02-01", [stockLine("L1", "NUT", "3", "2.00")]);
    const bought = purchase(41, "2026-02-01", [stockLine("L1", "BOLT", "10", "1.00")]);
    const first = sale(42, "2026-02-02", [stockLine("L1", "BOLT", "3", "5.00")]);
    const second = sale(43, "2026-02-03", [
      stockLine("L1", "BOLT", "2", "5.00"),
      stockLine("L2", "BOLT", "2", "5.00"),
    ]);
    await postFixed(other);
    await postFixed(bought);
    const beforeFirst = await remaining();
    await postFixed(first);
    const beforeSecond = await remaining();
    await postFixed(second);
    const blocked = await snapshot();
    await expect(cancelOn(bought.documentId, 400, "2026-02-04")).rejects.toEqual(
      inventoryRejection("INVENTORY_CANCEL_ORDER", "itemId", {
        laterDocuments: `${first.documentId},${second.documentId}`,
      }),
    );
    await expect(cancelOn(first.documentId, 401, "2026-02-04")).rejects.toEqual(
      inventoryRejection("INVENTORY_CANCEL_ORDER", "itemId", {
        laterDocuments: second.documentId,
      }),
    );
    expect(await snapshot()).toEqual(blocked);
    await cancelOn(second.documentId, 402, "2026-02-04");
    expect(await remaining()).toEqual(beforeSecond);
    const cancelled = await snapshot();
    await expect(cancelOn(second.documentId, 403, "2026-02-04")).rejects.toMatchObject({
      issue: { rule: "reference" },
    });
    expect(await snapshot()).toEqual(cancelled);
    await cancelOn(first.documentId, 404, "2026-02-04");
    expect(await remaining()).toEqual(beforeFirst);
    await cancelOn(bought.documentId, 405, "2026-02-04");
    expect(await remaining()).toEqual([beforeFirst[0], [0, 0]]);
    expect(await kinds()).toEqual([
      "receipt",
      "receipt",
      "issue",
      "issue",
      "issue",
      "issue_reversal",
      "issue_reversal",
      "issue_reversal",
      "receipt_reversal",
    ]);
    expect((await inventoryRows()).layers[1]).toMatchObject({
      original_quantity_micros: 10_000_000,
      original_cost_minor: 1065,
    });
    expect(await foreignKeyProblems()).toEqual([]);
  });
});

interface StoredMovement {
  sequence: number;
  kind: string;
  product_id: string;
  quantity_micros: number;
  cost_minor: number;
  reverses_sequence: number | null;
}
interface StoredConsumption {
  layerSequence: number;
  inventoryAccount: string;
  quantityMicros: number;
  costMinor: number;
}

/** Rebuilds one product's layers from its stored movements with the FIFO functions. */
function replay(
  movements: readonly StoredMovement[],
  accounts: ReadonlyMap<number, string>,
  consumptionsOf: (sequence: number) => StoredConsumption[],
): FifoLayer[] {
  let layers: FifoLayer[] = [];
  for (const movement of movements) {
    const { sequence, quantity_micros: quantityMicros, reverses_sequence: reverses } = movement;
    if (movement.kind === "receipt") {
      const inventoryAccount = accounts.get(sequence) ?? "";
      layers = receive(layers, {
        sequence,
        inventoryAccount,
        quantityMicros,
        costMinor: movement.cost_minor,
      });
    } else if (movement.kind === "issue") {
      const result = consume(layers, quantityMicros);
      if (!result.ok) throw new Error("replay short");
      expect(result.issue.consumptions).toEqual(consumptionsOf(sequence));
      layers = result.layers;
    } else if (movement.kind === "issue_reversal")
      layers = restore(layers, consumptionsOf(reverses ?? 0));
    else layers = reverseReceipt(layers, reverses ?? 0).layers;
  }
  return layers;
}

describe("INV-04 replay (real SQLite)", () => {
  it("AC-10 rebuilds the same layers, consumptions and on-hand from all four movement kinds after a restart", async () => {
    const first = purchase(50, "2026-02-01", [stockLine("L1", "BOLT", "4", "1.00")]);
    const second = purchase(51, "2026-02-02", [stockLine("L1", "BOLT", "6", "3.00")]);
    const sold = sale(52, "2026-02-03", [stockLine("L1", "BOLT", "7", "5.00")]);
    const late = purchase(53, "2026-02-04", [stockLine("L1", "BOLT", "1", "1.00")]);
    for (const command of [first, second, sold, late]) await postFixed(command);
    await cancelOn(late.documentId, 500, "2026-02-05");
    await cancelOn(sold.documentId, 501, "2026-02-05");
    await postFixed(sale(54, "2026-02-06", [stockLine("L1", "BOLT", "5", "5.00")]));
    await env.store.close();
    env.store = createMasterDataStore({ filename: ledger.filename });
    const stored = await withReadonly(ledger.filename, (raw) => ({
      movements: raw
        .prepare("SELECT * FROM inventory_movements WHERE product_id='BOLT' ORDER BY sequence")
        .all() as StoredMovement[],
      layers: raw
        .prepare(
          "SELECT sequence,inventory_account AS inventoryAccount,original_quantity_micros AS originalQuantityMicros,original_cost_minor AS originalCostMinor,remaining_quantity_micros AS remainingQuantityMicros,remaining_cost_minor AS remainingCostMinor FROM inventory_layers ORDER BY sequence",
        )
        .all() as FifoLayer[],
      consumptions: raw
        .prepare(
          "SELECT movement_sequence AS movementSequence,layer_sequence AS layerSequence,inventory_account AS inventoryAccount,quantity_micros AS quantityMicros,cost_minor AS costMinor FROM inventory_consumptions ORDER BY movement_sequence,layer_sequence",
        )
        .all() as (StoredConsumption & { movementSequence: number })[],
    }));
    expect(new Set(stored.movements.map((movement) => movement.kind)).size).toBe(4);
    const accounts = new Map(
      stored.layers.map((layer) => [layer.sequence, layer.inventoryAccount]),
    );
    const consumptionsOf = (sequence: number) =>
      stored.consumptions
        .filter((consumption) => consumption.movementSequence === sequence)
        .map(({ movementSequence: _, ...consumption }) => consumption);
    const rebuilt = replay(stored.movements, accounts, consumptionsOf);
    expect(rebuilt).toEqual(stored.layers);
    const onHand = await new InventoryService(env.store).balance("DEFAULT", "BOLT");
    expect([onHand.quantityMicros, onHand.valueMinor]).toEqual([
      rebuilt.reduce((sum, layer) => sum + layer.remainingQuantityMicros, 0),
      rebuilt.reduce((sum, layer) => sum + layer.remainingCostMinor, 0),
    ]);
  });
});

describe("INV-04 rollback and confirm-time re-planning (real SQLite)", () => {
  it("AC-15 a failure after the issue writes rolls everything back; the same key then posts one group", async () => {
    await postFixed(purchase(60, "2026-02-01", [stockLine("L1", "BOLT", "5", "2.00")]));
    const command = sale(61, "2026-02-02", [stockLine("L1", "BOLT", "3", "5.00")]);
    const { fingerprint } = await ledger.service.preview(command);
    const before = await snapshot();
    await withFailingAudit(() => confirmWith(command, fingerprint));
    expect(await snapshot()).toEqual(before);
    const receipt = await confirmWith(command, fingerprint);
    expect(await confirmWith(command, fingerprint)).toEqual(receipt);
    expect(await kinds()).toEqual(["receipt", "issue"]);
    expect(await consumptionRows()).toHaveLength(1);
    expect(await foreignKeyProblems()).toEqual([]);
  });

  /** Previews A, posts B, then confirms A on the stale preview. */
  async function previewThenConfirmAfter(layers: TradeInvoiceLineInput[], takenByB: string) {
    await postFixed(purchase(70, "2026-02-01", layers));
    const a = sale(71, "2026-02-02", [stockLine("L1", "BOLT", "4", "5.00")]);
    const { fingerprint, inventory } = await ledger.service.preview(a);
    await postFixed(sale(72, "2026-02-02", [stockLine("L1", "BOLT", takenByB, "5.00")]));
    const before = await snapshot();
    return { confirmA: () => confirmWith(a, fingerprint), planned: inventory, before };
  }

  it("AC-16 C1: B takes only what A does not need from a uniform layer, A confirms at the previewed cost", async () => {
    const { confirmA, planned } = await previewThenConfirmAfter(
      [stockLine("L1", "BOLT", "10", "2.00")],
      "3",
    );
    expect((await confirmA()).inventory).toEqual(planned);
  });

  it("AC-16 C2: B takes from A's layer at another cost, A's confirm is stale and writes nothing", async () => {
    const { confirmA, before } = await previewThenConfirmAfter(
      [stockLine("L1", "BOLT", "5", "2.00"), stockLine("L2", "BOLT", "5", "4.00")],
      "3",
    );
    await expect(confirmA()).rejects.toMatchObject({ code: "CONFLICT", issue: { rule: "stale" } });
    expect(await snapshot()).toEqual(before);
  });

  it("AC-16 C3: B leaves too little, A's confirm is refused as short stock before the fingerprint check", async () => {
    const { confirmA, before } = await previewThenConfirmAfter(
      [stockLine("L1", "BOLT", "10", "2.00")],
      "8",
    );
    await expect(confirmA()).rejects.toEqual(insufficient("BOLT", "2", "4"));
    expect(await snapshot()).toEqual(before);
  });
});

describe("INV-04 rejection params through the production worker and HTTP", () => {
  it("keeps reason, product, availableQuantity and requiredQuantity across the SQLite executor", async () => {
    await postFixed(purchase(80, "2026-02-01", [stockLine("L1", "BOLT", "1.5", "2.00")]));
    const short = sale(81, "2026-02-02", [stockLine("L1", "BOLT", "2", "5.00")]);
    await overHttp(async (postJson) => {
      const reply = await postJson("/api/v1/trade/invoices/preview", short);
      expect([reply.statusCode, reply.body]).toEqual([
        400,
        expect.objectContaining({
          params: {
            reason: "INSUFFICIENT_STOCK",
            product: "BOLT",
            availableQuantity: "1.5",
            requiredQuantity: "2",
          },
          fieldErrors: [
            {
              path: "lines.0.quantity",
              messageKey: "api.error.tradeDocument.inventoryInsufficientStock",
            },
          ],
        }),
      ]);
    });
  });
});
