// FX-05 acceptance 1–3 (FX-AC-1, 2, 3, 6): currencies, rate selection and posting a foreign
// invoice in accounting currency with its transaction-currency notes, on the EUR-accounting
// ledger of support/fx-trade-fixture.ts. Stale and replayed confirms: fx-invoice-confirm.test.ts.
import { describe, expect, it } from "vitest";
import { DimensionService, TradeQuoteService } from "@erp/core/application";
import { journalTools } from "../src/storage/journals.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";
import {
  company,
  fxInvoice,
  fxLine,
  fxSteps,
  planLines,
  rateOf,
  seedFxTradeTemplate,
} from "./support/fx-trade-fixture.ts";
import { order, orderLine } from "./support/trade-ledger.ts";

const env = useInventoryLedger("erp-fx05-invoice", seedFxTradeTemplate);
const { ledger } = env;
const { addRate, allCounts, entryLines, postFx, rows, sideCounts } = fxSteps(env);
const fxError = (reason: string, params: object) => expect.objectContaining({ reason, params });
const sale = (day: string, unitPrice = "1000.00") =>
  fxInvoice(day, [fxLine("L1", "CONSULT", unitPrice, "V20")], { side: "AR", party: "C1" });

describe("FX-05 document currencies", () => {
  const quotes = () => new TradeQuoteService(env.store, ledger.service, journalTools);
  const quote = (currency: string) => ({
    company,
    quoteId: `Q-${currency}`,
    party: "C1",
    currency,
    quoteDate: "2026-07-01",
    validUntil: "2026-07-31",
    priceIncludesTax: false,
    rounding: "line" as const,
    lines: [{ ...orderLine("L1", "3", "10.01"), product: "CONSULT" }],
  });
  const fxOrder = (currency: string, unitPrice: string) =>
    order({
      orderId: `PO-${currency}`,
      currency,
      orderDate: "2026-07-01",
      lines: [orderLine("OL1", "3", unitPrice)],
    });

  it("prices USD and JPY orders and a USD quote at each currency's own scale", async () => {
    expect((await ledger.service.createOrder(fxOrder("USD", "10.01"))).lines[0]).toMatchObject({
      net: 3003,
    });
    expect((await ledger.service.createOrder(fxOrder("JPY", "1001"))).lines[0]).toMatchObject({
      net: 3003,
    });
    expect((await quotes().createQuote(quote("USD"))).lines[0]).toMatchObject({ net: 3003 });
  });

  it("rejects an unregistered or inactive currency on orders, quotes and invoices without writing", async () => {
    const before = await allCounts();
    for (const currency of ["GBP", "CHF"]) {
      const unknown = fxError("FX_CURRENCY_UNKNOWN", { currency });
      await expect(ledger.service.createOrder(fxOrder(currency, "1.00"))).rejects.toEqual(unknown);
      await expect(quotes().createQuote(quote(currency))).rejects.toEqual(unknown);
      await expect(ledger.service.preview({ ...sale("2026-07-03"), currency })).rejects.toEqual(
        unknown,
      );
    }
    expect(await allCounts()).toEqual(before);
  });

  it("keeps accounting-currency documents free of fx blocks and side rows", async () => {
    const eur = fxInvoice("2026-07-03", [fxLine("L1", "RENT", "100.00", "V20")], {
      currency: "EUR",
    });
    const before = await sideCounts();
    const { preview, receipt } = await postFx(eur);
    expect(preview).not.toHaveProperty("fx");
    expect(receipt).not.toHaveProperty("fx");
    expect(planLines(preview.journal).every((line) => !("fx" in line))).toBe(true);
    expect((await ledger.service.detail(company, eur.documentId)).document).not.toHaveProperty(
      "fx",
    );
    expect(await sideCounts()).toEqual(before);
  });
});

describe("FX-05 rate selection (§4.4)", () => {
  it("takes the version in force on the business day and reports a missing rate", async () => {
    const early = await postFx(sale("2026-07-03"));
    await addRate({
      type: "spot",
      currency: "USD",
      validFrom: "2026-07-01",
      rate: "0.91",
      factor: 1,
    });
    const later = await postFx(sale("2026-07-06"));
    expect(rateOf(early.preview)).toEqual({ validFrom: "2026-07-01", version: 1 });
    expect(rateOf(later.preview)).toEqual({ validFrom: "2026-07-01", version: 2 });
    expect((await ledger.service.detail(company, early.receipt.documentId)).document.fx).toEqual(
      early.receipt.fx,
    );
    const before = await allCounts();
    await expect(ledger.service.preview(sale("2026-06-30"))).rejects.toEqual(
      fxError("FX_RATE_MISSING", { currency: "USD", date: "2026-06-30" }),
    );
    expect(await allCounts()).toEqual(before);
  });
});

describe("FX-05 posting (§5.1 example 1)", () => {
  it("posts control 109482, revenue 91235 and tax 18247 with their USD notes and side rows", async () => {
    const { preview, receipt } = await postFx(sale("2026-07-03"));
    const [entryId] = receipt.journalIds;
    const usd = { currency: "USD", rateE8: 91234567, factor: 1 };
    expect(await entryLines(entryId as string)).toEqual([
      {
        lineNo: 1,
        account: "1300",
        debit: 109482,
        credit: 0,
        ...usd,
        debitTxn: 120000,
        creditTxn: 0,
      },
      {
        lineNo: 2,
        account: "4000",
        debit: 0,
        credit: 91235,
        ...usd,
        debitTxn: 0,
        creditTxn: 100000,
      },
      {
        lineNo: 3,
        account: "2200",
        debit: 0,
        credit: 18247,
        ...usd,
        debitTxn: 0,
        creditTxn: 20000,
      },
    ]);
    expect(planLines(preview.journal).map((line) => line.fx)).toEqual([
      { currency: "USD", debitTxnMinor: 120000, creditTxnMinor: 0 },
      { currency: "USD", debitTxnMinor: 0, creditTxnMinor: 100000 },
      { currency: "USD", debitTxnMinor: 0, creditTxnMinor: 20000 },
    ]);
    const id = receipt.documentId;
    expect(
      await rows(
        "SELECT valid_from,version,rate_e8,net_acc_minor,tax_acc_minor,gross_acc_minor FROM fx_document_amounts WHERE document_id=?",
        id,
      ),
    ).toEqual([
      {
        valid_from: "2026-07-01",
        version: 1,
        rate_e8: 91234567,
        net_acc_minor: 91235,
        tax_acc_minor: 18247,
        gross_acc_minor: 109482,
      },
    ]);
    expect(
      await rows("SELECT gross_acc_minor FROM fx_document_line_amounts WHERE document_id=?", id),
    ).toEqual([{ gross_acc_minor: 109482 }]);
    expect(
      await rows(
        "SELECT valid_from,version,gross_acc_minor FROM fx_item_amounts WHERE item_id=?",
        id,
      ),
    ).toEqual([{ valid_from: "2026-07-01", version: 1, gross_acc_minor: 109482 }]);
    expect(
      await rows(
        "SELECT currency,gross_minor,net_minor,tax_minor FROM open_items WHERE item_id=?",
        id,
      ),
    ).toEqual([{ currency: "USD", gross_minor: 120000, net_minor: 100000, tax_minor: 20000 }]);
  });

  it("sums a three-line, two-tax-code, two-dimension invoice line by line", async () => {
    const dimensions = new DimensionService(env.store);
    const range = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
    await dimensions.save(company, {
      ...range,
      kind: "dimension",
      code: "DEPT",
      name: "Department",
    });
    for (const code of ["A", "B"])
      await dimensions.save(company, {
        ...range,
        kind: "value",
        dimension: "DEPT",
        code,
        name: code,
      });
    const { receipt } = await postFx(
      fxInvoice("2026-07-03", [
        fxLine("L1", "RENT", "333.33", "V20", { dimensions: { DEPT: "A" } }),
        fxLine("L2", "RENT", "333.33", "V20", { dimensions: { DEPT: "B" } }),
        fxLine("L3", "RENT", "0.05", "EXEMPT", { dimensions: { DEPT: "A" } }),
      ]),
    );
    expect(receipt.fx?.lines.map((line) => line.grossAccMinor)).toEqual([36494, 36494, 5]);
    // Converting the 800.05 USD total directly would give 72992.
    expect(receipt.fx).toMatchObject({
      grossAccMinor: 72993,
      netAccMinor: 60827,
      taxAccMinor: 12166,
    });
    const lines = await entryLines(receipt.journalIds[0] as string);
    const sum = (key: "debit" | "credit" | "debitTxn" | "creditTxn") =>
      lines.reduce((total, line) => total + (line[key] ?? 0), 0);
    expect([sum("debit"), sum("credit"), sum("debitTxn"), sum("creditTxn")]).toEqual([
      72993, 72993, 80005, 80005,
    ]);
    expect(lines.every((line) => line.currency === "USD")).toBe(true);
  });

  it("converts 10,000 JPY at 0.61234567 EUR per 100 JPY to 6123 (§5.1 example 2)", async () => {
    const { receipt } = await postFx(
      fxInvoice("2026-07-03", [fxLine("L1", "RENT", "10000", "EXEMPT")], { currency: "JPY" }),
    );
    expect(receipt.fx).toMatchObject({
      grossAccMinor: 6123,
      rate: { currency: "JPY", factor: 100, rate: "0.61234567" },
    });
  });
});
