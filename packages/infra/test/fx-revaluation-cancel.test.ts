// FX-07 acceptance 4, 5 and 6: batch rules of a run (duplicate, not latest) and of its cancel (in use,
// the boundary after its own journals, reversal under later settings, U restored) and the guard on
// foreign settlements and actions dated on or before a revaluation; fx design §7.3,
// §7.4, D793. Settings versions 1 and 2 book U to 6611 and 6612 (fx-settlement-steps.ts).
import { randomUUID } from "node:crypto";
import { FxService } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { fxRejection, fxRevaluationSteps } from "./support/fx-revaluation-steps.ts";
import { policies, seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { company, fxInvoice, fxLine } from "./support/fx-trade-fixture.ts";
import { inventorySteps, useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx07-cancel", seedFxSettlementTemplate);
const steps = fxRevaluationSteps(env);
const { buckets, cancelRun, closing, journal, receivable, revalue, runEntries, settle } = steps;
const july = "2026-07-31";
const august = "2026-08-31";
/** A USD receivable from 07-02 at 0.90 with closing rates 0.92 on 07-31 and 0.93 on 08-31. */
async function ledger() {
  await steps.saveSettings(1, "2026-07-01");
  const id = await receivable("2026-07-02", "0.9");
  await closing(july, "0.92");
  await closing(august, "0.93");
  return id;
}
const runIdOf = async (scope: "items" | "cash", day: string) =>
  (await revalue(scope, day)).receipt.runId as string;
const inUse = (runId: string, params: object = {}) =>
  fxRejection("FX_REVALUATION_IN_USE", expect.objectContaining({ runId, ...params }));
const advanceCommand = () => ({
  company,
  actionId: randomUUID(),
  kind: "advance" as const,
  side: "AR" as const,
  party: "C1",
  currency: "USD",
  gross: 500,
  dimensions: {},
});
const notLatest = (params: object = {}) =>
  fxRejection("FX_REVALUATION_NOT_LATEST", expect.objectContaining(params));

describe("FX-07 run batches (acceptance 4)", () => {
  it("rejects a second run on the same date", async () => {
    await ledger();
    await revalue("items", july);
    await expect(steps.preview("items", july)).rejects.toEqual(
      fxRejection("FX_REVALUATION_DUPLICATE", { revaluationDate: july }),
    );
  });

  it("rejects a date before the last run or the last cancel", async () => {
    await ledger();
    const runId = await runIdOf("items", august);
    await expect(steps.preview("items", july)).rejects.toEqual(notLatest({ count: "0" }));
    await cancelRun(runId, "2026-09-10");
    await closing("2026-09-05", "0.94");
    await expect(steps.preview("items", "2026-09-05")).rejects.toEqual(notLatest());
    await expect(steps.preview("items", "2026-09-10")).resolves.toMatchObject({ empty: false });
  });

  it("rejects a late items run when an object settled after its date, listing it", async () => {
    const id = await ledger();
    await steps.rate("2026-08-05", "0.93");
    await settle("AR", "C1", "USD", "2026-08-05", [[id, 10000]]);
    await expect(steps.preview("items", july)).rejects.toEqual(
      notLatest({ revaluationDate: july, objects: id, count: "1" }),
    );
  });

  it("rejects a late items run when an object was acted on after its date, listing it", async () => {
    const id = await ledger();
    await steps.cancel(id, "2026-08-05");
    await expect(steps.preview("items", july)).rejects.toEqual(
      notLatest({ revaluationDate: july, objects: id, count: "1" }),
    );
  });
});

describe("FX-07 cancel (acceptance 5)", () => {
  it("reverses the run's journal and negates its U, restoring the buckets", async () => {
    const id = await ledger();
    const runId = await runIdOf("items", july);
    expect(await buckets(id)).toEqual({ 6611: 2000 });
    const cancel = await cancelRun(runId, "2026-08-01");
    expect(await journal(cancel.journalIds[0] as string)).toEqual([
      ["1300", 0, 2000],
      ["6611", 2000, 0],
    ]);
    expect(await runEntries(cancel.runId as string)).toMatchObject([
      { item: id, account: "6611", amount: -2000, day: "2026-08-01" },
    ]);
    expect(await buckets(id)).toEqual({});
    const [latest, original] = (await steps.service().runs(company)).items;
    expect(latest).toMatchObject({
      runId: cancel.runId,
      cancels: runId,
      accountingDate: "2026-08-01",
    });
    expect(original).toMatchObject({ runId, cancelledBy: cancel.runId });
  });

  it("is in use once an item settles or acts after the run", async () => {
    const id = await ledger();
    const runId = await runIdOf("items", july);
    await steps.rate("2026-08-05", "0.93");
    await settle("AR", "C1", "USD", "2026-08-05", [[id, 10000]]);
    await expect(cancelRun(runId, "2026-08-06")).rejects.toEqual(inUse(runId, { objects: id }));
    const other = await receivable("2026-08-06", "0.93");
    const runOther = await runIdOf("items", august);
    await steps.cancel(other, "2026-09-02");
    await expect(cancelRun(runOther, "2026-09-03")).rejects.toEqual(
      inUse(runOther, { objects: other }),
    );
  });

  it("finds a same-day cash journal by sequence, yet cancels a fresh cash run (D793)", async () => {
    const id = await ledger();
    await steps.useCash("REC", "1010");
    await steps.rate("2026-07-20", "0.91");
    await settle("AR", "C1", "USD", "2026-07-20", [[id, 10000]]);
    const fresh = await runIdOf("cash", july);
    await expect(cancelRun(fresh, july)).resolves.toMatchObject({
      journalIds: [expect.any(String)],
    });
    const used = await runIdOf("cash", july);
    await steps.manualJournal(july, "1010", 100);
    await expect(cancelRun(used, july)).rejects.toEqual(inUse(used, { objects: "1010" }));
  });

  it("reverses example 7b to 6612 after settings move to version 3", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await steps.saveSettings(2, "2026-08-15");
    const id = await receivable("2026-07-02", "0.9");
    await closing(august, "0.92");
    const runId = await runIdOf("items", august);
    await new FxService(env.store).saveSettings(company, {
      ...policies[1],
      effectiveFrom: "2026-09-01",
    });
    const cancel = await cancelRun(runId, "2026-09-02");
    expect(await journal(cancel.journalIds[0] as string)).toEqual([
      ["1300", 0, 2000],
      ["6612", 2000, 0],
    ]);
    expect(await buckets(id)).toEqual({});
  });

  it("refuses a cancel run, a run that is not the latest, and C before D", async () => {
    await ledger();
    const first = await runIdOf("items", july);
    const second = await runIdOf("items", august);
    await expect(cancelRun(first, "2026-09-01")).rejects.toEqual(inUse(first));
    await expect(cancelRun(second, "2026-08-30")).rejects.toEqual(
      notLatest({ revaluationDate: "2026-08-30" }),
    );
    const cancel = await cancelRun(second, "2026-09-01");
    await expect(cancelRun(cancel.runId as string, "2026-09-02")).rejects.toEqual(
      inUse(cancel.runId as string),
    );
  });
});

describe("FX-07 settlements before a revaluation (acceptance 6)", () => {
  const before = fxRejection(
    "FX_SETTLEMENT_BEFORE_REVALUATION",
    expect.objectContaining({ date: july }),
  );
  it("refuses foreign settlements and actions dated on or before D, writing nothing", async () => {
    const id = await ledger();
    await steps.rate("2026-07-10", "0.9");
    const paid = await settle("AR", "C1", "USD", "2026-07-10", [[id, 1000]]);
    const prepay = await steps.advance("AR", "C1", "USD", 500, "2026-07-10");
    const advanceId = prepay.receipt.changes[0]?.after.itemId as string;
    await revalue("items", july);
    const counts = await steps.allCounts();
    for (const day of [july, "2026-07-30"]) {
      await expect(settle("AR", "C1", "USD", day, [[id, 1000]])).rejects.toEqual(before);
      await expect(steps.apply(advanceId, id, 100, day)).rejects.toEqual(before);
      await expect(steps.cancel(advanceId, day)).rejects.toEqual(before);
      await expect(steps.reverse(paid.command.paymentId, [id], day)).rejects.toEqual(before);
    }
    expect(await steps.allCounts()).toEqual(counts);
    await steps.rate("2026-08-01", "0.93");
    await expect(settle("AR", "C1", "USD", "2026-08-01", [[id, 1000]])).resolves.toBeDefined();
  });

  it("refuses a backdated settlement between D and a later cancel date C (review #560)", async () => {
    const id = await ledger();
    const runId = await runIdOf("items", july);
    await cancelRun(runId, "2026-08-03");
    await steps.rate("2026-08-01", "0.93");
    const counts = await steps.allCounts();
    for (const day of ["2026-08-01", "2026-08-02"])
      await expect(settle("AR", "C1", "USD", day, [[id, 100000]])).rejects.toEqual(before);
    expect(await steps.allCounts()).toEqual(counts);
    await settle("AR", "C1", "USD", "2026-08-03", [[id, 100000]]);
    expect(await buckets(id)).toEqual({});
  });

  it("refuses a USD advance into revalued cash 1010 at preview and confirm (review #560)", async () => {
    const id = await ledger();
    const eur = () => steps.advance("AR", "C1", "EUR", 500, july);
    const { countedCalls } = inventorySteps(env);
    expect(await countedCalls(["fxRevaluedObjects"], eur)).toEqual({ fxRevaluedObjects: 0 });
    await steps.useCash("REC", "1010");
    await steps.rate("2026-07-20", "0.91");
    await settle("AR", "C1", "USD", "2026-07-20", [[id, 10000]]);
    const command = {
      ...advanceCommand(),
      accountingDate: july,
      documentDate: july,
      taxDate: july,
    };
    const { fingerprint, fx } = await env.ledger.service.previewAction(command);
    const rate =
      fx && "rate" in fx ? { validFrom: fx.rate.validFrom, version: fx.rate.version } : {};
    await runIdOf("cash", july);
    const counts = await steps.allCounts();
    await expect(steps.advance("AR", "C1", "USD", 500, july)).rejects.toEqual(before);
    const confirm = { command, fingerprint, rate, idempotencyKey: randomUUID() };
    await expect(
      env.ledger.service.confirmAction({ ...confirm, confirmation: "POST" }),
    ).rejects.toEqual(before);
    expect(await steps.allCounts()).toEqual(counts);
  });
  it("reads the guard once per foreign preview and confirm, never for accounting currency", async () => {
    const id = await ledger();
    await revalue("items", july);
    const eur = fxInvoice(july, [fxLine("L1", "CONSULT", "100.00", "EXEMPT")], {
      side: "AR",
      party: "C1",
      currency: "EUR",
    });
    const local = (await steps.postFx(eur)).receipt.documentId;
    const { countedCalls } = inventorySteps(env);
    const reads = ["fxRevaluedObjects"];
    expect(
      await countedCalls(reads, () => settle("AR", "C1", "EUR", july, [[local, 10000]])),
    ).toEqual({ fxRevaluedObjects: 0 });
    await steps.rate("2026-08-01", "0.93");
    const foreign = () => settle("AR", "C1", "USD", "2026-08-01", [[id, 1000]]);
    expect(await countedCalls(reads, foreign)).toEqual({ fxRevaluedObjects: 2 });
  });
});
