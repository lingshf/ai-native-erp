// FX-05 acceptance 7 and 8 (§6.4, D737, FX-AC-16): credits of a foreign invoice inherit its rate
// snapshot without reading a rate, receipts enter stock at accounting-currency cost, and only
// transaction lines carry a currency note.
import { describe, expect, it } from "vitest";
import {
  type MasterDataRepository,
  type MasterDataStore,
  TradeDocumentService,
} from "@erp/core/application";
import { journalTools } from "../src/storage/journals.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";
import { returned, returnSteps } from "./support/inventory-returns.ts";
import { fxActions } from "./support/fx-trade-actions.ts";
import {
  company,
  fxInvoice,
  fxLine,
  fxSteps,
  type JournalRow,
  planLines,
  seedFxTradeTemplate,
} from "./support/fx-trade-fixture.ts";

const env = useInventoryLedger("erp-fx05-credit", seedFxTradeTemplate);
const { ledger } = env;
const { addRate, entryLines, postFx, rows, sideCounts } = fxSteps(env);
const actions = fxActions(env);
const { layerRemaining, expectReconciled } = returnSteps(env);
const sale = (day: string, lines: ReturnType<typeof fxLine>[], currency = "USD") =>
  fxInvoice(day, lines, { side: "AR", party: "C1", currency });
/** Each journal line as account, debit, credit and whether it carries a currency note. */
const shape = (lines: readonly JournalRow[]) =>
  lines.map(({ account, debit, credit, currency }) => [account, debit, credit, currency !== null]);
const itemAmounts = (id: string) =>
  rows("SELECT valid_from,version,gross_acc_minor FROM fx_item_amounts WHERE item_id=?", id);

/** A service whose transactions count `effectiveFxRate` reads. */
function countingRateReads() {
  let reads = 0;
  const counted = (repo: MasterDataRepository) =>
    new Proxy(repo, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (typeof value !== "function") return value;
        if (key !== "effectiveFxRate") return value.bind(target);
        return (...args: unknown[]) => {
          reads++;
          return value.apply(target, args);
        };
      },
    });
  const store: Pick<MasterDataStore, "read" | "write"> = {
    read: (work) => env.store.read((repo) => work(counted(repo))),
    write: (work) => env.store.write((repo) => work(counted(repo))),
  };
  const service = new TradeDocumentService(store as MasterDataStore, ledger.journals, journalTools);
  return { service, reads: () => reads };
}

describe("FX-05 credit notes (§6.4)", () => {
  it("credits 200.00 USD at the invoice's 0.90 without reading the later 0.95 rate", async () => {
    const invoice = sale("2026-08-03", [
      fxLine("L1", "CONSULT", "200.00", "EXEMPT", { quantity: "5" }),
    ]);
    await postFx(invoice);
    const id = invoice.documentId;
    expect(await itemAmounts(id)).toEqual([
      { valid_from: "2026-08-01", version: 1, gross_acc_minor: 90000 },
    ]);
    await addRate({
      type: "spot",
      currency: "USD",
      validFrom: "2026-08-10",
      rate: "0.95",
      factor: 1,
    });
    const invoiceLines = () =>
      rows("SELECT * FROM fx_document_line_amounts WHERE document_id=?", id);
    const before = { sides: await sideCounts(), lines: await invoiceLines() };
    const counting = countingRateReads();
    const original = ledger.service;
    ledger.service = counting.service;
    try {
      const credit = await actions.credit(id, "2026-08-12", [
        { sourceLineId: "L1", quantity: "1" },
      ]);
      expect(counting.reads()).toBe(0);
      await counting.service.preview(
        sale("2026-08-12", [fxLine("L1", "CONSULT", "1.00", "EXEMPT")]),
      );
      expect(counting.reads()).toBeGreaterThanOrEqual(1);
      const creditId = credit.receipt.actionId;
      expect(await itemAmounts(creditId)).toEqual([
        { valid_from: "2026-08-01", version: 1, gross_acc_minor: 18000 },
      ]);
      expect(shape(await entryLines(credit.receipt.journalIds[0] as string))).toEqual([
        ["1300", 0, 18000, true],
        ["4000", 18000, 0, true],
      ]);
    } finally {
      ledger.service = original;
    }
    const after = await sideCounts();
    expect(after.fx_document_amounts).toBe(before.sides.fx_document_amounts);
    expect(after.fx_item_amounts).toBe(before.sides.fx_item_amounts + 1);
    expect(await invoiceLines()).toEqual(before.lines);
    expect(await itemAmounts(id)).toEqual([
      { valid_from: "2026-08-01", version: 1, gross_acc_minor: 90000 },
    ]);
  });

  it("converts a three-line credit line by line", async () => {
    const invoice = sale("2026-08-03", [
      fxLine("L1", "CONSULT", "333.33", "V20"),
      fxLine("L2", "CONSULT", "333.33", "MIN"),
      fxLine("L3", "CONSULT", "0.05", "EXEMPT"),
    ]);
    await postFx(invoice);
    const credit = await actions.credit(
      invoice.documentId,
      "2026-08-04",
      ["L1", "L2", "L3"].map((sourceLineId) => ({ sourceLineId, quantity: "1" })),
    );
    const perLine = await rows<{ gross: number }>(
      "SELECT sum(gross_acc_minor) AS gross FROM fx_document_line_amounts WHERE document_id=?",
      invoice.documentId,
    );
    expect(await itemAmounts(credit.receipt.actionId)).toEqual([
      { valid_from: "2026-08-01", version: 1, gross_acc_minor: perLine[0]?.gross },
    ]);
  });
});

describe("FX-05 receipt cost and transaction lines (FX-AC-16)", () => {
  /** The entry's shape and, per planned line, whether it carries `fx`. */
  const posted = async (
    preview: { journal: Parameters<typeof planLines>[0] },
    entryId?: string,
  ) => ({
    lines: shape(await entryLines(entryId as string)),
    planFx: planLines(preview.journal).map((line) => "fx" in line),
  });

  it("enters stock at accounting cost and notes only transaction lines on invoices and returns", async () => {
    // (a) 500.00 USD with 50.00 non-deductible tax at 0.90: one layer of 45000 + 4500.
    const purchase = await postFx(
      fxInvoice("2026-08-03", [fxLine("L1", "BOLT", "500.00", "ND10")]),
    );
    expect(await posted(purchase.preview, purchase.receipt.journalIds[0])).toEqual({
      lines: [
        ["2100", 0, 49500, true],
        ["1310", 49500, 0, true],
      ],
      planFx: [true, true],
    });
    expect(await layerRemaining()).toEqual([
      {
        sequence: 1,
        inventory_account: "1310",
        remaining_quantity_micros: 1_000_000,
        remaining_cost_minor: 49500,
      },
    ]);
    // (b) a USD sale issuing an EUR layer of 30000: cost of sales and stock carry no note.
    await postFx(
      fxInvoice("2026-08-03", [fxLine("L1", "NUT", "300.00", "EXEMPT")], { currency: "EUR" }),
    );
    const usdSale = await postFx(sale("2026-08-04", [fxLine("L1", "NUT", "500.00", "V20")]));
    expect(await posted(usdSale.preview, usdSale.receipt.journalIds[0])).toEqual({
      lines: [
        ["1300", 54000, 0, true],
        ["4000", 0, 45000, true],
        ["2200", 0, 9000, true],
        ["5000", 30000, 0, false],
        ["1310", 0, 30000, false],
      ],
      planFx: [true, true, true, false, false],
    });
    // (c) the sales return reverses the noted lines and returns stock without a note.
    const salesReturn = await actions.credit(usdSale.receipt.documentId, "2026-08-05", [
      returned("L1", "1"),
    ]);
    expect(await posted(salesReturn.preview, salesReturn.receipt.journalIds[0])).toEqual({
      lines: [
        ["1300", 0, 54000, true],
        ["4000", 45000, 0, true],
        ["2200", 9000, 0, true],
        ["1310", 30000, 0, false],
        ["5000", 0, 30000, false],
      ],
      planFx: [true, true, true, false, false],
    });
    // (d) the purchase return takes the layer's cost out: no exchange difference line.
    const purchaseReturn = await actions.credit(purchase.receipt.documentId, "2026-08-05", [
      returned("L1", "1"),
    ]);
    expect(await posted(purchaseReturn.preview, purchaseReturn.receipt.journalIds[0])).toEqual({
      lines: [
        ["2100", 49500, 0, true],
        ["1310", 0, 49500, false],
      ],
      planFx: [true, false],
    });
    await expectReconciled(["2026-08-31"]);
    const reconciliation = await ledger.service.reconciliation(company);
    expect(
      reconciliation.rows.every((row) => row.differenceMinor === 0 && row.otherSourceMinor === 0),
    ).toBe(true);
  });
});
