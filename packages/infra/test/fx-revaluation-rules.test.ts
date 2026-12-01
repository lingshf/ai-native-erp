// FX-07 acceptance 7 and 10: a foreign item without its side row, missing settings and closing
// rates, the settings version of a late run, settings backdated under a run, and stale previews
// (fx design §7.3, §4.3; D771). Settings version 1 books U to 6611, version 2 to 6612.
import { describe, expect, it } from "vitest";
import { withRaw, withoutTrigger } from "./support/fx-amounts-fixture.ts";
import { fxRejection, fxRevaluationSteps } from "./support/fx-revaluation-steps.ts";
import { seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { company } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx07-rules", seedFxSettlementTemplate);
const steps = fxRevaluationSteps(env);
const { closing, receivable, revalue, saveSettings, tableCounts } = steps;
const day = "2026-07-31";
const confirmWith = (fingerprint: string) =>
  steps.service().confirm({ company, scope: "items", revaluationDate: day, fingerprint });
/** Expects preview and confirm of the items run on 07-31 to fail with `rejection`, writing nothing. */
async function refused(rejection: unknown) {
  const before = await tableCounts();
  await expect(steps.preview("items", day)).rejects.toEqual(rejection);
  await expect(confirmWith("0".repeat(64))).rejects.toEqual(rejection);
  expect(await tableCounts()).toEqual(before);
}

describe("FX-07 missing sources (acceptance 7)", () => {
  it("names the item whose fx_item_amounts row is gone", async () => {
    await saveSettings(1, "2026-07-01");
    await receivable("2026-07-02", "0.9");
    const lost = await receivable("2026-07-03", "0.9");
    await closing(day, "0.92");
    await withRaw(env.ledger.filename, (db) =>
      withoutTrigger(db, "fx_item_amounts_no_delete", () =>
        db.prepare("DELETE FROM fx_item_amounts WHERE item_id=?").run(lost),
      ),
    );
    await refused(fxRejection("FX_ITEM_SOURCE_MISSING", { itemIds: lost, count: "1" }));
  });
});

describe("FX-07 settings and rates (acceptance 10)", () => {
  it("needs settings before it previews, writing nothing", async () => {
    await receivable("2026-07-02", "0.9");
    await closing(day, "0.92");
    await refused(fxRejection("FX_POLICY_MISSING"));
    await saveSettings(1, "2026-07-01");
    await expect(steps.preview("items", day)).resolves.toMatchObject({ empty: false });
  });

  it("reports the missing closing rate with its currency and date", async () => {
    await saveSettings(1, "2026-07-01");
    await receivable("2026-07-02", "0.9");
    await refused(fxRejection("FX_RATE_MISSING", { currency: "USD", date: day }));
  });

  it("uses the settings version effective on a late run's date and records it", async () => {
    await saveSettings(1, "2026-07-01");
    await saveSettings(2, "2026-08-15");
    const id = await receivable("2026-07-02", "0.9");
    await closing(day, "0.92");
    const { preview, receipt } = await revalue("items", day);
    expect(preview.summary.settingsRevision).toBe(1);
    expect(await steps.runEntries(receipt.runId as string)).toMatchObject([
      { item: id, account: "6611", amount: 2000 },
    ]);
    const [run] = (await steps.service().runs(company)).items;
    expect(run).toMatchObject({ runId: receipt.runId, settingsRevision: 1 });
  });

  it("rejects settings backdated to the run date, even after the run is cancelled", async () => {
    await saveSettings(1, "2026-07-01");
    await receivable("2026-07-02", "0.9");
    await closing(day, "0.92");
    const { receipt } = await revalue("items", day);
    const backdated = fxRejection("FX_SETTINGS_BACKDATED");
    await expect(saveSettings(2, day)).rejects.toEqual(backdated);
    await steps.cancelRun(receipt.runId as string, "2026-08-01");
    await expect(saveSettings(2, day)).rejects.toEqual(backdated);
    await expect(saveSettings(2, "2026-08-02")).resolves.toMatchObject({ revision: 2 });
  });

  it("refuses a preview overtaken by a new closing rate version or a new settlement", async () => {
    await saveSettings(1, "2026-07-01");
    const id = await receivable("2026-07-02", "0.9");
    await closing(day, "0.92");
    const stale = fxRejection("FX_RATE_STALE");
    const first = await steps.preview("items", day);
    await closing(day, "0.93");
    const before = await tableCounts();
    await expect(confirmWith(first.fingerprint)).rejects.toEqual(stale);
    expect(await tableCounts()).toEqual(before);
    const second = await steps.preview("items", day);
    await steps.rate("2026-07-20", "0.91");
    await steps.settle("AR", "C1", "USD", "2026-07-20", [[id, 10000]]);
    const settled = await tableCounts();
    await expect(confirmWith(second.fingerprint)).rejects.toEqual(stale);
    expect(await tableCounts()).toEqual(settled);
  });
});
