// FX-06 acceptance 5, 7 and 9: foreign advances and the cash-account rule (fx design §6.3), missing
// and backdated settings (§6.5, D771), and zero, loss-only, segmented and atomic settlements (§6.2).
import { randomUUID } from "node:crypto";
import {
  DimensionService,
  type MasterDataRepository,
  type MasterDataStore,
  TradeDocumentService,
} from "@erp/core/application";
import type { TradeActionCommand } from "@erp/core/domain";
import { describe, expect, it } from "vitest";
import { journalTools } from "../src/storage/journals.ts";
import { fxSettlementSteps, seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { company, fxInvoice, fxLine } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx06-rules", seedFxSettlementTemplate);
const { ledger } = env;
const steps = fxSettlementSteps(env);
const { advance, allCounts, entryLines, journal, postFx, rate, settle } = steps;
const fxRejection = (reason: string, params: object = expect.anything()) =>
  expect.objectContaining({ reason, params });
const shape = (path: string, rule: string) =>
  expect.objectContaining({ issue: expect.objectContaining({ path, rule }) });
/** An AR sale to C1 of 1.00 USD per `lines` entry, posted on `day`. */
const sale = async (day: string, lines = [fxLine("L1", "CONSULT", "1.00", "EXEMPT")]) =>
  (await postFx(fxInvoice(day, lines, { side: "AR", party: "C1" }))).receipt.documentId;
const currencies = async (entry: string) =>
  Object.fromEntries((await entryLines(entry)).map((row) => [row.account, row.currency]));
const advanceCommand = (currency: string, day = "2026-07-02") =>
  ({
    company,
    actionId: randomUUID(),
    accountingDate: day,
    documentDate: day,
    taxDate: day,
    kind: "advance",
    side: "AR",
    party: "C1",
    currency,
    gross: 50000,
    dimensions: {},
  }) as TradeActionCommand;

describe("FX-06 advances and cash accounts (§6.3, §6.4)", () => {
  it("books a USD advance at its own day's rate and notes only foreign lines", async () => {
    await rate("2026-07-02", "0.92");
    const paid = await advance("AR", "C1", "USD", 50000, "2026-07-02");
    const itemId = paid.receipt.changes[0]?.after.itemId;
    expect(paid.receipt.fx).toMatchObject({
      grossAccMinor: 46000,
      rate: { validFrom: "2026-07-02" },
    });
    expect(
      await steps.rows("SELECT gross_acc_minor g FROM fx_item_amounts WHERE item_id=?", itemId),
    ).toEqual([{ g: 46000 }]);
    expect(await currencies(paid.entry)).toEqual({ 1000: null, 2300: "USD" });
    await steps.useCash("REC", "1010");
    const usdCash = await advance("AR", "C1", "USD", 50000, "2026-07-02");
    expect(await currencies(usdCash.entry)).toEqual({ 1010: "USD", 2300: "USD" });
  });

  it("refuses a JPY cash account for USD and a USD one for EUR, without writing", async () => {
    await rate("2026-07-02", "0.92");
    await steps.useCash("REC", "1020");
    const before = await allCounts();
    await expect(advance("AR", "C1", "USD", 50000, "2026-07-02")).rejects.toEqual(
      fxRejection("FX_CASH_CURRENCY", { currency: "JPY" }),
    );
    await steps.useCash("REC", "1010");
    await expect(advance("AR", "C1", "EUR", 50000, "2026-07-02")).rejects.toEqual(
      fxRejection("FX_CASH_CURRENCY"),
    );
    expect(await allCounts()).toEqual(before);
  });

  it("applies the FX-05 shape, replay, conflict and stale rules to advance confirmations", async () => {
    await rate("2026-07-02", "0.92");
    const command = advanceCommand("USD");
    const preview = await ledger.service.previewAction(command);
    const previewed = preview.fx && "rate" in preview.fx ? preview.fx.rate : undefined;
    const envelope = {
      command,
      fingerprint: preview.fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST" as const,
      rate: { validFrom: "2026-07-02", version: previewed?.version ?? 0 },
    };
    const { rate: _, ...rateless } = envelope;
    await expect(ledger.service.confirmAction(rateless)).rejects.toEqual(shape("rate", "shape"));
    const euro = advanceCommand("EUR");
    const euroPreview = await ledger.service.previewAction(euro);
    await expect(
      ledger.service.confirmAction({
        ...envelope,
        command: euro,
        fingerprint: euroPreview.fingerprint,
      }),
    ).rejects.toEqual(shape("rate", "shape"));
    const receipt = await ledger.service.confirmAction(envelope);
    await rate("2026-07-02", "0.95");
    const before = await allCounts();
    expect(await ledger.service.confirmAction(envelope)).toEqual(receipt);
    const newer = { ...envelope.rate, version: envelope.rate.version + 1 };
    await expect(ledger.service.confirmAction({ ...envelope, rate: newer })).rejects.toEqual(
      shape("idempotencyKey", expect.any(String)),
    );
    const again = { ...envelope, command: advanceCommand("USD"), idempotencyKey: randomUUID() };
    const againPreview = await ledger.service.previewAction(again.command);
    await expect(
      ledger.service.confirmAction({ ...again, fingerprint: againPreview.fingerprint }),
    ).rejects.toEqual(fxRejection("FX_RATE_STALE"));
    expect(await allCounts()).toEqual(before);
    const fresh = await advance("AR", "C1", "USD", 50000, "2026-07-02");
    expect(fresh.receipt.fx).toMatchObject({
      grossAccMinor: 47500,
      rate: { version: newer.version },
    });
  });
});

describe("FX-06 settings (§6.5, D771)", () => {
  it("refuses foreign settlements and applications without settings, even at the same rate", async () => {
    await rate("2026-08-02", "0.9");
    const id = await sale("2026-08-02");
    const prepay = await advance("AR", "C1", "USD", 50, "2026-08-02");
    const advanceId = prepay.receipt.changes[0]?.after.itemId as string;
    const before = await allCounts();
    await expect(settle("AR", "C1", "USD", "2026-08-02", [[id, 50]])).rejects.toEqual(
      fxRejection("FX_POLICY_MISSING"),
    );
    await expect(steps.apply(advanceId, id, 50, "2026-08-02")).rejects.toEqual(
      fxRejection("FX_POLICY_MISSING"),
    );
    expect(await allCounts()).toEqual(before);
    await steps.cancel(advanceId, "2026-08-03");
  });

  it("refuses a revision effective on or before the last foreign settlement", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await rate("2026-07-02", "0.9");
    const euro = await postFx(
      fxInvoice("2026-07-02", [fxLine("L1", "CONSULT", "1.00", "EXEMPT")], {
        side: "AR",
        party: "C1",
        currency: "EUR",
      }),
    );
    await settle("AR", "C1", "EUR", "2026-07-25", [[euro.receipt.documentId, 50]]);
    await steps.saveSettings(1, "2026-07-02");
    const id = await sale("2026-07-02");
    await settle("AR", "C1", "USD", "2026-07-20", [[id, 50]]);
    await expect(steps.saveSettings(1, "2026-07-20")).rejects.toEqual(
      fxRejection("FX_SETTINGS_BACKDATED"),
    );
    await steps.saveSettings(1, "2026-07-21");
  });
});

describe("FX-06 zero, loss-only, segmented and atomic settlements (§6.2)", () => {
  it("refuses an all-zero journal and posts a loss when nothing is received", async () => {
    await steps.saveSettings(1, "2026-07-01");
    const tiny = await sale("2026-09-02");
    const before = await allCounts();
    await expect(settle("AR", "C1", "USD", "2026-09-02", [[tiny, 1]])).rejects.toEqual(
      fxRejection("FX_AMOUNT_ZERO"),
    );
    expect(await allCounts()).toEqual(before);
    const id = await sale("2026-08-02");
    const paid = await settle("AR", "C1", "USD", "2026-09-02", [[id, 4]]);
    expect(await journal(paid.entry)).toEqual([
      ["1300", 0, 4],
      ["6521", 4, 0],
    ]);
  });

  it("splits H + U over two segments by their paid amounts, the tail to the larger one", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await departments();
    await rate("2026-07-02", "0.9");
    const id = await sale("2026-07-02", [
      fxLine("L1", "CONSULT", "600.00", "EXEMPT", { dimensions: { DEPT: "D1" } }),
      fxLine("L2", "CONSULT", "400.00", "EXEMPT", { dimensions: { DEPT: "D2" } }),
    ]);
    await steps.unrealized(id, "6611", 10, "2026-07-31");
    await rate("2026-08-05", "0.93");
    const paid = await settle("AR", "C1", "USD", "2026-08-05", [[id, 10000]]);
    expect(await steps.settlementRows(paid.command.paymentId)).toMatchObject([
      { hist: 9000, unrealized: 1 },
    ]);
    const control = (await entryLines(paid.entry)).filter((row) => row.account === "1300");
    expect(control.map((row) => row.credit)).toEqual([5401, 3600]);
  });

  it("writes nothing when the side rows of a settlement or an application fail", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await rate("2026-07-02", "0.9");
    const id = await sale("2026-07-02");
    const prepay = await advance("AR", "C1", "USD", 50, "2026-07-02");
    const advanceId = prepay.receipt.changes[0]?.after.itemId as string;
    const failing = failingSideRows();
    ledger.service = failing.service;
    const before = await allCounts();
    await expect(settle("AR", "C1", "USD", "2026-07-03", [[id, 50]])).rejects.toThrow();
    expect(failing.hits()).toBe(1);
    await expect(steps.apply(advanceId, id, 50, "2026-07-03")).rejects.toThrow();
    expect(failing.hits()).toBe(2);
    expect(await allCounts()).toEqual(before);
  });
});

async function departments() {
  const range = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
  const dimensions = new DimensionService(env.store);
  await dimensions.save(company, { ...range, kind: "dimension", code: "DEPT", name: "Department" });
  for (const code of ["D1", "D2"])
    await dimensions.save(company, {
      ...range,
      kind: "value",
      dimension: "DEPT",
      code,
      name: code,
    });
}

/** A service whose transactions fail on the FX-06 side-row writes, counting the failures. */
function failingSideRows() {
  let hits = 0;
  const failing = (repo: MasterDataRepository) =>
    new Proxy(repo, {
      get(target, key) {
        const value = Reflect.get(target, key);
        if (key === "insertFxSettlementRows" || key === "insertFxActionRows")
          return () => {
            hits++;
            return Promise.reject(new Error("side rows"));
          };
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  const store: Pick<MasterDataStore, "read" | "write"> = {
    read: (work) => env.store.read((repo) => work(failing(repo))),
    write: (work) => env.store.write((repo) => work(failing(repo))),
  };
  const service = new TradeDocumentService(store as MasterDataStore, ledger.journals, journalTools);
  return { service, hits: () => hits };
}
