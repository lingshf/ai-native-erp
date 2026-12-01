// FX-07 acceptance 2, 8 and 11: revaluation of the three scopes (fx design §7.1, §7.2), empty plans
// (D796) and the FX adapter. Settings version 1 books U to 6611 / 6621 (fictional codes,
// fx-settlement-steps.ts); 1010 is the USD cash account.
import { JournalService } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { journalTools } from "../src/storage/journals.ts";
import { withRaw } from "./support/fx-amounts-fixture.ts";
import { fxRejection, fxRevaluationSteps } from "./support/fx-revaluation-steps.ts";
import { seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { company, fxInvoice, fxLine } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx07-revaluation", seedFxSettlementTemplate);
const steps = fxRevaluationSteps(env);
const { closing, journal, receivable, revalue, runEntries, settle, tableCounts } = steps;
const runOf = (receipt: { runId: string | null }) => receipt.runId as string;
const controlLines = (entryId: string) =>
  steps.rows<{ debit: number; dept: string }>(
    `SELECT debit_minor debit, json_extract(dimensions,'$.DEPT') dept FROM journal_lines
     WHERE entry_id=? AND account_code='1300' ORDER BY dept`,
    entryId,
  );

describe("FX-07 items (acceptance 2)", () => {
  it("books the delta to target, then only the next delta (§6.2 example 3: 1800)", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const id = await receivable("2026-07-02", "0.9");
    await closing("2026-07-31", "0.92");
    const first = await revalue("items", "2026-07-31");
    expect(first.preview).toMatchObject({ empty: false, objectCount: 1 });
    expect(first.preview.objects).toMatchObject([
      { objectKind: "item", objectId: id, beforeAccMinor: 90000, targetAccMinor: 92000 },
    ]);
    expect(await journal(first.receipt.journalIds[0] as string)).toEqual([
      ["1300", 2000, 0],
      ["6611", 0, 2000],
    ]);
    expect(await runEntries(runOf(first.receipt))).toMatchObject([
      { item: id, account: "6611", amount: 2000, day: "2026-07-31" },
    ]);
    await closing("2026-08-31", "0.938");
    const second = await revalue("items", "2026-08-31");
    expect(second.preview.objects).toMatchObject([
      { beforeAccMinor: 92000, targetAccMinor: 93800, deltaAccMinor: 1800 },
    ]);
    expect(await journal(second.receipt.journalIds[0] as string)).toEqual([
      ["1300", 1800, 0],
      ["6611", 0, 1800],
    ]);
  });

  it("debits the unrealized loss for a payable whose rate rose (§7.2 direction)", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await steps.rate("2026-07-02", "0.9");
    await steps.postFx(fxInvoice("2026-07-02", [fxLine("L1", "RENT", "1000.00", "EXEMPT")]));
    await closing("2026-07-31", "0.92");
    const { receipt } = await revalue("items", "2026-07-31");
    expect(await journal(receipt.journalIds[0] as string)).toEqual([
      ["2100", 0, 2000],
      ["6621", 2000, 0],
    ]);
  });

  it("splits a delta of 100 over three equal segments as 34, 33, 33", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await steps.departments(["D1", "D2", "D3"]);
    const lines = ["D1", "D2", "D3"].map((dept, n) =>
      fxLine(`L${n + 1}`, "CONSULT", "100.00", "EXEMPT", { dimensions: { DEPT: dept } }),
    );
    const id = await receivable("2026-07-02", "0.9", lines);
    await closing("2026-07-31", "0.90333333");
    const { receipt } = await revalue("items", "2026-07-31");
    expect(await controlLines(receipt.journalIds[0] as string)).toEqual([
      { debit: 34, dept: "D1" },
      { debit: 33, dept: "D2" },
      { debit: 33, dept: "D3" },
    ]);
    const entries = await runEntries(runOf(receipt));
    expect(entries.map((row) => [row.item, row.amount])).toEqual([
      [id, 34],
      [id, 33],
      [id, 33],
    ]);
  });

  it("keeps a zero-delta object as a line without U or journal lines (D793)", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const moved = await receivable("2026-07-02", "0.9");
    const still = await receivable("2026-07-10", "0.92");
    await closing("2026-07-31", "0.92");
    const { preview, receipt } = await revalue("items", "2026-07-31");
    const deltas = Object.fromEntries(preview.objects.map((o) => [o.objectId, o.deltaAccMinor]));
    expect(deltas).toEqual({ [moved]: 2000, [still]: 0 });
    expect((await runEntries(runOf(receipt))).map((row) => row.item)).toEqual([moved]);
    expect(await journal(receipt.journalIds[0] as string)).toEqual([
      ["1300", 2000, 0],
      ["6611", 0, 2000],
    ]);
  });
});

describe("FX-07 scopes and empty plans (acceptance 8)", () => {
  it("revalues items and cash in separate runs; a late cash run reads only its cutoff", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await steps.useCash("REC", "1010");
    const id = await receivable("2026-07-02", "0.9");
    await steps.rate("2026-07-20", "0.91");
    await settle("AR", "C1", "USD", "2026-07-20", [[id, 10000]]);
    await closing("2026-07-31", "0.92");
    const items = await revalue("items", "2026-07-31");
    await steps.rate("2026-08-03", "0.93");
    await settle("AR", "C1", "USD", "2026-08-03", [[id, 5000]]);
    const cash = await revalue("cash", "2026-07-31");
    expect(cash.preview.objects).toMatchObject([
      { objectKind: "account", objectId: "1010", balanceTxnMinor: 10000, deltaAccMinor: 100 },
    ]);
    expect(await journal(cash.receipt.journalIds[0] as string)).toEqual([
      ["1010", 100, 0],
      ["6611", 0, 100],
    ]);
    expect(cash.receipt.runId).not.toBe(items.receipt.runId);
    expect(cash.receipt.journalIds).not.toContain(items.receipt.journalIds[0]);
    expect(await runEntries(runOf(cash.receipt))).toEqual([]);
  });

  it("returns an empty plan for gl and items without foreign items, with no closing rate", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const before = await tableCounts();
    for (const scope of ["gl", "items"] as const) {
      const { preview, receipt } = await revalue(scope, "2026-07-31");
      expect(preview).toMatchObject({ empty: true, objects: [], objectCount: 0 });
      expect(preview.fingerprint).toMatch(/^[0-9a-f]{64}$/u);
      expect(receipt).toMatchObject({ runId: null, boundarySequence: null, journalIds: [] });
    }
    expect(await tableCounts()).toEqual(before);
  });

  it("rejects an empty preview's fingerprint once a foreign item exists", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const empty = await steps.preview("items", "2026-07-31");
    await receivable("2026-07-02", "0.9");
    await closing("2026-07-31", "0.92");
    const before = await tableCounts();
    const confirm = steps.service().confirm({
      company,
      scope: "items",
      revaluationDate: "2026-07-31",
      fingerprint: empty.fingerprint,
    });
    await expect(confirm).rejects.toEqual(fxRejection("FX_RATE_STALE"));
    expect(await tableCounts()).toEqual(before);
  });
});

describe("FX-07 FX adapter (acceptance 11)", () => {
  it("is refused when the period has not admitted the trade module", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await receivable("2026-07-02", "0.9");
    await closing("2026-07-31", "0.92");
    await withRaw(env.ledger.filename, (db) =>
      db.prepare(`UPDATE periods SET modules='[]' WHERE month='2026-07'`).run(),
    );
    const before = await tableCounts();
    await expect(revalue("items", "2026-07-31")).rejects.toMatchObject({
      issue: { path: "date", rule: "period" },
    });
    expect(await tableCounts()).toEqual(before);
  });

  it("keeps an unregistered FX module a manual-adapter error", () => {
    const journals = new JournalService(env.store, journalTools, { IMPORT: ["AP", "AR"] });
    const manual = { issue: expect.objectContaining({ path: "adapter", rule: "manual" }) };
    expect(() => journals.adapter("FX")).toThrow(expect.objectContaining(manual));
  });
});
