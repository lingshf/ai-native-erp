// FX-05 acceptance 16 (FX-AC-6, FX-04 constraint): at 0.1 EUR per USD a cent converts to zero —
// a document whose accounting gross is zero is refused, and a zero line or tax posts no journal
// line and no currency note while its side-table row stays.
import { describe, expect, it } from "vitest";
import { JournalService, TaxSettlementService } from "@erp/core/application";
import { journalTools } from "../src/storage/journals.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";
import { fxActions } from "./support/fx-trade-actions.ts";
import {
  company,
  fxInvoice,
  fxLine,
  fxSteps,
  seedFxTradeTemplate,
} from "./support/fx-trade-fixture.ts";

const env = useInventoryLedger("erp-fx05-zero", seedFxTradeTemplate);
const { ledger } = env;
const { allCounts, entryLines, postFx, rows } = fxSteps(env);
const actions = fxActions(env);
const day = "2026-09-03";
const zero = expect.objectContaining({ reason: "FX_AMOUNT_ZERO", params: { currency: "USD" } });
const anyFingerprint = "0".repeat(64);
const sale = (...lines: ReturnType<typeof fxLine>[]) =>
  fxInvoice(day, lines, { side: "AR", party: "C1" });
/** Line 1: 100.00 net and 0.01 tax; line 2: 0.01 exempt — 1000 and 0 + 0 + 0 at 0.1. */
const mixed = () =>
  sale(fxLine("L1", "CONSULT", "100.00", "MIN"), fxLine("L2", "CONSULT", "0.01", "EXEMPT"));
const amounts = (sql: string, id: string) => rows(sql, id);

describe("FX-05 zero conversion: refused documents", () => {
  it("refuses a 0.01 USD invoice on preview and confirm without writing", async () => {
    const command = sale(fxLine("L1", "CONSULT", "0.01", "EXEMPT"));
    const before = await allCounts();
    await expect(ledger.service.preview(command)).rejects.toEqual(zero);
    const confirm = ledger.service.confirm({
      command,
      fingerprint: anyFingerprint,
      idempotencyKey: crypto.randomUUID(),
      confirmation: "POST",
      rate: { validFrom: "2026-09-01", version: 1 },
    });
    await expect(confirm).rejects.toEqual(zero);
    expect(await allCounts()).toEqual(before);
  });

  it("refuses a 0.01 USD credit on preview and confirm without writing", async () => {
    const invoice = sale(fxLine("L1", "CONSULT", "0.01", "EXEMPT", { quantity: "10000" }));
    await postFx(invoice);
    const command = await actions.creditCommand(invoice.documentId, day, [
      { sourceLineId: "L1", quantity: "1" },
    ]);
    const before = await allCounts();
    await expect(ledger.service.previewAction(command)).rejects.toEqual(zero);
    const confirm = ledger.service.confirmAction({
      command,
      fingerprint: anyFingerprint,
      idempotencyKey: crypto.randomUUID(),
      confirmation: "POST",
    });
    await expect(confirm).rejects.toEqual(zero);
    expect(await allCounts()).toEqual(before);
  });
});

describe("FX-05 zero conversion: zero lines", () => {
  it("posts only line 1's control and revenue, keeps both side-table lines and the item", async () => {
    const { receipt } = await postFx(mixed());
    const id = receipt.documentId;
    const lines = await entryLines(receipt.journalIds[0] as string);
    expect(
      lines.map(({ account, debit, credit, currency }) => [account, debit, credit, currency]),
    ).toEqual([
      ["1300", 1000, 0, "USD"],
      ["4000", 0, 1000, "USD"],
    ]);
    expect(
      await amounts(
        "SELECT line_id,net_acc_minor,deductible_tax_acc_minor,expense_tax_acc_minor,gross_acc_minor FROM fx_document_line_amounts WHERE document_id=? ORDER BY line_id",
        id,
      ),
    ).toEqual([
      {
        line_id: "L1",
        net_acc_minor: 1000,
        deductible_tax_acc_minor: 0,
        expense_tax_acc_minor: 0,
        gross_acc_minor: 1000,
      },
      {
        line_id: "L2",
        net_acc_minor: 0,
        deductible_tax_acc_minor: 0,
        expense_tax_acc_minor: 0,
        gross_acc_minor: 0,
      },
    ]);
    expect(
      await amounts(
        "SELECT tax_acc_minor,gross_acc_minor FROM fx_document_amounts WHERE document_id=?",
        id,
      ),
    ).toEqual([{ tax_acc_minor: 0, gross_acc_minor: 1000 }]);
    expect(
      await amounts("SELECT gross_acc_minor FROM fx_item_amounts WHERE item_id=?", id),
    ).toEqual([{ gross_acc_minor: 1000 }]);
    // The open item's control account is the journal's control line.
    expect(await amounts("SELECT control_account FROM open_items WHERE item_id=?", id)).toEqual([
      { control_account: lines[0]?.account },
    ]);
  });

  it("reads zero tax through the production tax reader, matching GL, with a nonzero control", async () => {
    const tax = new TaxSettlementService(
      env.store,
      new JournalService(env.store, journalTools),
      journalTools,
    );
    const outputTax = async () => {
      const { taxAccounts } = await tax.reconciliation(company);
      const row = taxAccounts.find((account) => account.account === "2200");
      if (!row) throw new Error("Output tax account 2200 missing from the tax reader");
      expect(row.unclaimedMinor + row.otherMinor).toBe(row.glMinor);
      return row.glMinor;
    };
    const start = await outputTax();
    await postFx(mixed());
    expect(await outputTax()).toBe(start);
    // Control: 20.00 USD of V20 tax at 0.1 is a 2.00 EUR credit, so the reader is not empty.
    const { receipt } = await postFx(sale(fxLine("L1", "CONSULT", "100.00", "V20")));
    const lines = await entryLines(receipt.journalIds[0] as string);
    const glTax = lines.filter((line) => line.account === "2200");
    expect(glTax.map(({ debit, credit }) => debit - credit)).toEqual([-200]);
    expect(await outputTax()).toBe(start - 200);
  });

  it("credits the same invoice in full with the same zero lines dropped", async () => {
    const invoice = mixed();
    await postFx(invoice);
    const credit = await actions.credit(invoice.documentId, day, [
      { sourceLineId: "L1", quantity: "1" },
      { sourceLineId: "L2", quantity: "1" },
    ]);
    const lines = await entryLines(credit.receipt.journalIds[0] as string);
    expect(
      lines.map(({ account, debit, credit, currency }) => [account, debit, credit, currency]),
    ).toEqual([
      ["1300", 0, 1000, "USD"],
      ["4000", 1000, 0, "USD"],
    ]);
    expect(credit.receipt.gross).toBe(10002);
  });
});
