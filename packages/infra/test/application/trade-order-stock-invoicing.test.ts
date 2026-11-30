// TORD-09 (D676): orders and quotes carrying stock products on the real SQLite ledger. Saving
// checks no stock; invoicing an order line receives or issues stock under the existing rules.
// Receipt costs include the non-deductible half of the VAT: 6 units at 2.00 cost 12.78 at 13 %.
import { describe, expect, it } from "vitest";
import { TradeQuoteService } from "@erp/core/application";
import type { TradeInvoiceCommand, TradeOrderCommand } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import {
  INVENTORY_ACCOUNT,
  inventoryRejection,
  inventorySteps,
  invoiceOnDay,
  stockLine,
  useInventoryLedger,
} from "../support/inventory-ledger.ts";
import {
  order,
  orderInvoicingSteps,
  orderLine,
  storedStatusesIn,
  withReadonly,
} from "../support/trade-ledger.ts";

const env = useInventoryLedger("erp-tord09");
const { ledger } = env;
const { postFixed, inventoryRows, snapshot } = inventorySteps(env);
const { expectStored } = orderInvoicingSteps(ledger);

const sales = { side: "AR", party: "C1" } as const;
const boltLine = (lineId: string, quantity: string, unitPrice: string) => ({
  ...orderLine(lineId, quantity, unitPrice),
  product: "BOLT",
});
const purchaseOrder = (quantity: string) =>
  order({ orderId: "PO-S", orderDate: "2026-02-01", lines: [boltLine("OL1", quantity, "2.00")] });
const salesOrder = (quantity: string) =>
  order({
    ...sales,
    orderId: "SO-S",
    orderDate: "2026-02-01",
    lines: [boltLine("OL1", quantity, "5.00")],
  });
/** Invoice `n` on line OL1 of `orderId`, as an order's invoice draft carries it. */
const fromOrder = (
  n: number,
  day: string,
  orderId: string,
  quantity: string,
  unitPrice: string,
  changes: Partial<TradeInvoiceCommand> = {},
): TradeInvoiceCommand => {
  const line = { ...stockLine("L1", "BOLT", quantity, unitPrice), orderLineId: "OL1" };
  return invoiceOnDay(n, day, [line], { orderId, ...changes });
};
const receiveBolts = (quantity: string, unitPrice = "2.00", n = 1, day = "2026-02-01") =>
  postFixed(invoiceOnDay(n, day, [stockLine("L1", "BOLT", quantity, unitPrice)]));
const layers = async () =>
  (await inventoryRows()).layers.map((row) => {
    const layer = row as { original_quantity_micros: number; original_cost_minor: number };
    return [layer.original_quantity_micros, layer.original_cost_minor];
  });
const invoicedQuantity = async (orderId: string) =>
  (await ledger.service.orderInvoicing("DEFAULT", orderId)).invoiced.map(
    (row) => row.invoicedQuantity,
  );
/** Quotes dated by a server clock fixed at 2026-03-20 (VAT 9 % from 2026-03-15). */
const quoteService = () =>
  new TradeQuoteService(env.store, ledger.service, {
    ...journalTools,
    now: () => "2026-03-20T12:00:00.000Z",
  });
const stockQuote = (quantity: string) => ({
  company: "DEFAULT",
  quoteId: "Q-S",
  party: "C1",
  currency: "CNY",
  quoteDate: "2026-03-01",
  validUntil: "2026-03-31",
  priceIncludesTax: false,
  rounding: "line" as const,
  lines: [boltLine("L1", quantity, "50.00")],
});

/** The line inputs a quote conversion copies; amounts are priced afresh on the order date. */
const lineInputs = (line: TradeOrderCommand["lines"][number]) => ({
  product: line.product,
  quantity: line.quantity,
  unitPrice: line.unitPrice,
  discountPercent: line.discountPercent,
  taxCode: line.taxCode,
});

describe("TORD-09 invoicing stock order lines (real SQLite)", () => {
  it("receives stock invoiced from a purchase order", async () => {
    await ledger.service.createOrder(purchaseOrder("10"));
    await postFixed(fromOrder(2, "2026-02-02", "PO-S", "6", "2.00"));
    expect(await invoicedQuantity("PO-S")).toEqual(["6"]);
    await expectStored({ "PO-S": "partial" });
    await postFixed(fromOrder(3, "2026-02-03", "PO-S", "4", "2.00"));
    await expectStored({ "PO-S": "full" });
    const kinds = (await inventoryRows()).movements.map((row) => (row as { kind: string }).kind);
    expect(kinds).toEqual(["receipt", "receipt"]);
    expect(await layers()).toEqual([
      [6_000_000, 1278],
      [4_000_000, 852],
    ]);
  });

  it("issues stock invoiced from a sales order at FIFO cost", async () => {
    await receiveBolts("4", "2.00", 1, "2026-02-01");
    await receiveBolts("6", "3.00", 2, "2026-02-02");
    expect(await layers()).toEqual([
      [4_000_000, 852],
      [6_000_000, 1917],
    ]);
    await ledger.service.createOrder(salesOrder("6"));
    const { preview } = await postFixed(fromOrder(3, "2026-02-03", "SO-S", "6", "5.00", sales));
    // FIFO takes all 4 old units (8.52) and 2 of the 6 new ones (19.17 × 2/6 = 6.39): 14.91.
    // LIFO would give 6 new units (19.17), the moving average 27.69 × 6/10 = 16.61.
    const fifoCost = 852 + 639;
    expect(preview.inventory).toMatchObject({
      lines: [
        { kind: "issue", product: "BOLT", quantity: "6", cogsAccount: "5000", cost: fifoCost },
      ],
    });
    expect(preview.journal.journals[0].lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ account: "5000", debit: fifoCost, credit: 0 }),
        expect.objectContaining({ account: INVENTORY_ACCOUNT, debit: 0, credit: fifoCost }),
      ]),
    );
    await expectStored({ "SO-S": "full" });
  });

  it("rejects an order invoice short of stock like a direct invoice", async () => {
    await receiveBolts("5");
    await ledger.service.createOrder(salesOrder("6"));
    const state = async () => ({
      ledger: await snapshot(),
      invoiced: await invoicedQuantity("SO-S"),
      statuses: await withReadonly(ledger.filename, storedStatusesIn),
    });
    const before = await state();
    const short = inventoryRejection("INSUFFICIENT_STOCK", "lines.0.quantity", {
      product: "BOLT",
      availableQuantity: "5",
      requiredQuantity: "6",
    });
    const direct = invoiceOnDay(2, "2026-02-03", [stockLine("L1", "BOLT", "6", "5.00")], sales);
    await expect(postFixed(direct)).rejects.toEqual(short);
    const onOrder = fromOrder(3, "2026-02-03", "SO-S", "6", "5.00", sales);
    await expect(postFixed(onOrder)).rejects.toEqual(short);
    expect(await state()).toEqual(before);
  });
});

describe("TORD-09 saving stock orders and quotes (real SQLite)", () => {
  it("saves orders and quotes regardless of stock on hand", async () => {
    await expect(ledger.service.createOrder(salesOrder("10"))).resolves.toMatchObject({
      orderId: "SO-S",
      lines: [{ product: "BOLT", quantity: "10" }],
    });
    await expect(quoteService().createQuote(stockQuote("10"))).resolves.toMatchObject({
      quoteId: "Q-S",
      lines: [{ product: "BOLT", quantity: "10" }],
    });
    expect(await inventoryRows()).toEqual({ movements: [], layers: [] });
  });

  it("converts a stock quote keeping its inputs and taxing on the order date", async () => {
    const quotes = quoteService();
    const quote = await quotes.createQuote(stockQuote("2"));
    expect(quote.lines).toMatchObject([{ net: 10000, tax: 1300 }]);
    const converted = await quotes.convertQuote({
      company: "DEFAULT",
      quoteId: "Q-S",
      orderId: "SO-Q",
      orderDate: "2026-03-20",
    });
    expect(converted.lines.map(lineInputs)).toEqual(quote.lines.map(lineInputs));
    // 2 × 50.00 taxed at the order date's 9 %, not the quote date's 13 %.
    expect(converted.lines).toMatchObject([{ net: 10000, tax: 900 }]);
  });
});
