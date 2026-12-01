// INV-03: purchase invoices of stock products open FIFO layers in the same transaction and
// journal (AC-4), keep the per-product date chain (AC-6), cancel only as the last valid group
// (AC-7), refuse stock credits (AC-8) and roll back as a whole (AC-15). Fixtures are fixed ids.
import { describe, expect, it } from "vitest";
import type { TradeInvoiceCommand, TradeInvoiceLineInput } from "@erp/core/domain";
import {
  fixedId,
  INVENTORY_ACCOUNT,
  inventoryRejection,
  inventorySteps,
  invoiceOnDay,
  keyOf,
  stockLine,
  useInventoryLedger,
} from "../support/inventory-ledger.ts";
import { line } from "../support/trade-ledger.ts";

const env = useInventoryLedger("erp-inv03");
const { ledger } = env;
const {
  counts,
  postFixed,
  cancelCommand,
  cancelOn,
  inventoryRows,
  foreignKeyProblems,
  withFailingAudit,
  overHttp,
} = inventorySteps(env);
/** An AP invoice dated `day` throughout. */
const purchase = (n: number, day: string, lines: TradeInvoiceLineInput[]): TradeInvoiceCommand =>
  invoiceOnDay(n, day, lines);

describe("INV-03 purchase receipts (real SQLite)", () => {
  it("AC-4 debits inventory with the non-deductible tax in the invoice journal and opens one layer", async () => {
    const command = purchase(1, "2026-02-01", [stockLine("L1", "BOLT", "10", "10.00")]);
    const { preview, receipt } = await postFixed(command);
    const plan = {
      lines: [
        {
          kind: "receipt",
          lineId: "L1",
          lineNo: 1,
          product: "BOLT",
          quantity: "10",
          inventoryAccount: INVENTORY_ACCOUNT,
          cost: 10650,
        },
      ],
    };
    expect(preview.inventory).toEqual(plan);
    expect(receipt.inventory).toEqual(plan);
    const journal = preview.journal.journals[0].lines.map(({ account, debit, credit }) => ({
      account,
      debit,
      credit,
    }));
    expect(journal).toEqual([
      { account: "2100", debit: 0, credit: 11300 },
      { account: INVENTORY_ACCOUNT, debit: 10650, credit: 0 },
      { account: "1400", debit: 650, credit: 0 },
    ]);
    expect(await inventoryRows()).toEqual({
      movements: [
        {
          kind: "receipt",
          product_id: "BOLT",
          accounting_date: "2026-02-01",
          document_id: command.documentId,
          line_id: "L1",
          quantity_micros: 10_000_000,
          cost_minor: 10650,
          reverses_sequence: null,
        },
      ],
      layers: [
        {
          product_id: "BOLT",
          inventory_account: INVENTORY_ACCOUNT,
          original_quantity_micros: 10_000_000,
          original_cost_minor: 10650,
          remaining_quantity_micros: 10_000_000,
          remaining_cost_minor: 10650,
        },
      ],
    });
    expect(await foreignKeyProblems()).toEqual([]);
  });

  it("records a zero-cost receipt as a real zero-cost layer, and non-stock invoices move nothing", async () => {
    const { receipt } = await postFixed(
      purchase(2, "2026-02-01", [
        stockLine("L1", "BOLT", "5", "0.00"),
        stockLine("L2", "RENT", "1", "10.00"),
      ]),
    );
    expect(receipt.inventory?.lines.map(({ lineId, cost }) => ({ lineId, cost }))).toEqual([
      { lineId: "L1", cost: 0 },
    ]);
    const rent = await postFixed(purchase(3, "2026-02-01", [line({ lineId: "L1" })]));
    expect(rent.preview.inventory).toEqual({ lines: [] });
    expect(rent.receipt).not.toHaveProperty("inventory");
    expect((await inventoryRows()).layers).toEqual([
      expect.objectContaining({ original_cost_minor: 0, remaining_quantity_micros: 5_000_000 }),
    ]);
  });

  it("AC-6 rejects receipts dated before a product's high-water at preview and confirm, naming the earliest date", async () => {
    await postFixed(purchase(4, "2026-02-10", [stockLine("L1", "BOLT", "1", "1.00")]));
    const early = purchase(5, "2026-02-05", [
      stockLine("L1", "NUT", "1", "1.00"),
      stockLine("L2", "BOLT", "1", "1.00"),
    ]);
    const rejected = inventoryRejection("INVENTORY_DATE_ORDER", "accountingDate", {
      earliestDate: "2026-02-10",
    });
    const before = { counts: counts(), rows: await inventoryRows() };
    await expect(ledger.service.preview(early)).rejects.toEqual(rejected);
    await expect(postFixed(early)).rejects.toEqual(rejected);
    expect({ counts: counts(), rows: await inventoryRows() }).toEqual(before);
    await postFixed(purchase(6, "2026-02-05", [stockLine("L1", "NUT", "1", "1.00")]));
    await postFixed(purchase(7, "2026-02-10", [stockLine("L1", "BOLT", "1", "1.00")]));
  });
});

describe("INV-03 purchase cancellation (real SQLite)", () => {
  it("AC-7 cancels only the last group per product, then the previous one (R6, R7, R8)", async () => {
    const first = purchase(10, "2026-02-01", [
      stockLine("L1", "BOLT", "2", "1.00"),
      stockLine("L2", "BOLT", "3", "1.00"),
    ]);
    const second = purchase(11, "2026-02-02", [stockLine("L1", "BOLT", "1", "1.00")]);
    const otherProduct = purchase(12, "2026-02-03", [stockLine("L1", "NUT", "1", "1.00")]);
    for (const command of [first, second, otherProduct]) await postFixed(command);
    const before = { counts: counts(), rows: await inventoryRows() };
    await expect(cancelOn(first.documentId, 100, "2026-02-04")).rejects.toEqual(
      inventoryRejection("INVENTORY_CANCEL_ORDER", "itemId", {
        laterDocuments: second.documentId,
      }),
    );
    expect({ counts: counts(), rows: await inventoryRows() }).toEqual(before);
    await cancelOn(second.documentId, 101, "2026-02-04");
    await cancelOn(first.documentId, 102, "2026-02-04");
    const { movements, layers } = await inventoryRows();
    expect(movements.map((row) => (row as { kind: string }).kind)).toEqual([
      "receipt",
      "receipt",
      "receipt",
      "receipt",
      "receipt_reversal",
      "receipt_reversal",
      "receipt_reversal",
    ]);
    expect(
      layers.map((row) => (row as { remaining_quantity_micros: number }).remaining_quantity_micros),
    ).toEqual([0, 0, 0, 1_000_000]);
    expect(layers[0]).toMatchObject({
      original_quantity_micros: 2_000_000,
      original_cost_minor: 213,
    });
    expect(await foreignKeyProblems()).toEqual([]);
  });

  it("AC-6 keeps the high-water after a cancellation: the cancel and later receipts may not go back", async () => {
    const first = purchase(20, "2026-02-01", [stockLine("L1", "BOLT", "1", "1.00")]);
    const second = purchase(21, "2026-02-02", [stockLine("L1", "BOLT", "1", "1.00")]);
    await postFixed(first);
    await postFixed(second);
    await cancelOn(second.documentId, 200, "2026-02-08");
    const earliest = { earliestDate: "2026-02-08" };
    await expect(cancelOn(first.documentId, 201, "2026-02-05")).rejects.toEqual(
      inventoryRejection("INVENTORY_DATE_ORDER", "accountingDate", earliest),
    );
    await expect(
      postFixed(purchase(22, "2026-02-03", [stockLine("L1", "BOLT", "1", "1.00")])),
    ).rejects.toEqual(inventoryRejection("INVENTORY_DATE_ORDER", "accountingDate", earliest));
    await cancelOn(first.documentId, 202, "2026-02-08");
  });

  it("AC-7 keeps the existing gates: a repeated cancel is refused and writes no movement", async () => {
    const command = purchase(30, "2026-02-01", [stockLine("L1", "BOLT", "1", "1.00")]);
    await postFixed(command);
    await cancelOn(command.documentId, 300, "2026-02-02");
    const before = { counts: counts(), rows: await inventoryRows() };
    await expect(cancelOn(command.documentId, 301, "2026-02-03")).rejects.toMatchObject({
      issue: { rule: "reference" },
    });
    expect({ counts: counts(), rows: await inventoryRows() }).toEqual(before);
  });
});

describe("INV-03 credits on stock lines (real SQLite)", () => {
  it("AC-8 refuses a price-only credit on a stock line (no movement); other lines still post and block cancellation", async () => {
    const command = purchase(40, "2026-02-01", [
      stockLine("L1", "RENT", "2", "5.00"),
      stockLine("L2", "BOLT", "2", "5.00"),
    ]);
    await postFixed(command);
    const credit = (actionNo: number, sourceLineId: string) => ({
      company: "DEFAULT",
      actionId: fixedId(actionNo),
      accountingDate: "2026-02-02",
      documentDate: "2026-02-02",
      taxDate: "2026-02-02",
      kind: "credit" as const,
      invoiceId: command.documentId,
      revision: 1,
      lines: [{ sourceLineId, quantity: "1" }],
    });
    await expect(ledger.service.previewAction(credit(400, "L2"))).rejects.toEqual(
      inventoryRejection("INVENTORY_CREDIT_UNSUPPORTED", "lines.0.sourceLineId"),
    );
    const allowed = credit(401, "L1");
    const preview = await ledger.service.previewAction(allowed);
    await ledger.service.confirmAction({
      command: allowed,
      fingerprint: preview.fingerprint,
      idempotencyKey: fixedId(5401),
      confirmation: "POST",
    });
    await expect(cancelOn(command.documentId, 402, "2026-02-03")).rejects.toMatchObject({
      issue: { rule: "reference" },
    });
  });
});

describe("INV-03 rollback (real SQLite)", () => {
  it("AC-15 a failure after the inventory writes rolls everything back; the same key then posts one group", async () => {
    const command = purchase(50, "2026-02-01", [stockLine("L1", "BOLT", "4", "2.50")]);
    const { fingerprint } = await ledger.service.preview(command);
    const confirm = () =>
      ledger.service.confirm({
        command,
        fingerprint,
        idempotencyKey: keyOf(command),
        confirmation: "POST",
      });
    const before = { counts: counts(), rows: await inventoryRows() };
    // The store reports the injected failure as a storage error and rolls back.
    await withFailingAudit(confirm);
    expect({ counts: counts(), rows: await inventoryRows() }).toEqual(before);
    const receipt = await confirm();
    expect(await confirm()).toEqual(receipt);
    const { movements, layers } = await inventoryRows();
    expect([movements.length, layers.length]).toEqual([1, 1]);
    expect(await foreignKeyProblems()).toEqual([]);
  });
});

describe("INV-03 rejection params through the production worker and HTTP", () => {
  it("keeps reason, earliestDate and laterDocuments across the SQLite executor", async () => {
    const first = purchase(60, "2026-02-01", [stockLine("L1", "BOLT", "1", "1.00")]);
    const second = purchase(61, "2026-02-10", [stockLine("L1", "BOLT", "1", "1.00")]);
    for (const command of [first, second]) await postFixed(command);
    const early = purchase(62, "2026-02-05", [stockLine("L1", "BOLT", "1", "1.00")]);
    const cancelFirst = await cancelCommand(first.documentId, 160, "2026-02-10");
    await overHttp(async (postJson) => {
      const date = await postJson("/api/v1/trade/invoices/preview", early);
      expect([date.statusCode, date.body]).toEqual([
        400,
        expect.objectContaining({
          params: { reason: "INVENTORY_DATE_ORDER", earliestDate: "2026-02-10" },
          fieldErrors: [
            { path: "accountingDate", messageKey: "api.error.tradeDocument.inventoryDateOrder" },
          ],
        }),
      ]);
      const order = await postJson("/api/v1/trade/actions/preview", cancelFirst);
      expect([order.statusCode, order.body]).toEqual([
        400,
        expect.objectContaining({
          params: { reason: "INVENTORY_CANCEL_ORDER", laterDocuments: second.documentId },
          fieldErrors: [
            { path: "itemId", messageKey: "api.error.tradeDocument.inventoryCancelOrder" },
          ],
        }),
      ]);
    });
  });
});
