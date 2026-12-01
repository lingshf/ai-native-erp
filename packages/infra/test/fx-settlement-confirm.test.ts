// FX-06 acceptance 7 and the §4.3 rate rule on confirmation: missing settings refuse foreign previews
// and confirmations but not reversals, backdated settings are refused (§6.5, D771), and only an
// advance names a rate, on a fresh confirmation and on its replay alike.
import { randomUUID } from "node:crypto";
import type { TradeActionCommand } from "@erp/core/domain";
import { describe, expect, it } from "vitest";
import { withoutTrigger, withRaw } from "./support/fx-amounts-fixture.ts";
import { fxSettlementSteps, seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { company, fxInvoice, fxLine } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx06-confirm", seedFxSettlementTemplate);
const { ledger } = env;
const steps = fxSettlementSteps(env);
const { advance, allCounts, current, journal, postFx, rate, settle } = steps;
const fxRejection = (reason: string, params: object = expect.anything()) =>
  expect.objectContaining({ reason, params });
/** An AR sale to C1 of 1.00 `currency`, posted on `day`. */
const sale = async (day: string, currency = "USD") =>
  (
    await postFx(
      fxInvoice(day, [fxLine("L1", "CONSULT", "1.00", "EXEMPT")], {
        side: "AR",
        party: "C1",
        currency,
      }),
    )
  ).receipt.documentId;
const envelope = (command: object, fingerprint: string) => ({
  command: command as never,
  fingerprint,
  idempotencyKey: randomUUID(),
  confirmation: "POST" as const,
});
const dated = (day: string) => ({ accountingDate: day, documentDate: day, taxDate: day });

describe("FX-06 settings (§6.5, D771)", () => {
  it("refuses foreign settlement and application previews without settings, even at the same rate", async () => {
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

  it("refuses confirmations previewed before the settings went, yet still reverses", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await rate("2026-07-02", "0.9");
    const [paidId, openId] = [await sale("2026-07-02"), await sale("2026-07-02")];
    const prepay = await advance("AR", "C1", "USD", 50, "2026-07-02");
    const advanceId = prepay.receipt.changes[0]?.after.itemId as string;
    const paid = await settle("AR", "C1", "USD", "2026-07-03", [[paidId, 60]]);
    const payment = await steps.settlementCommand("AR", "C1", "USD", "2026-07-03", [[openId, 50]]);
    const paymentPreview = await ledger.service.previewSettlement(payment);
    const apply = await applyCommand(advanceId, openId, "2026-07-03");
    const applyPreview = await ledger.service.previewAction(apply);
    await withRaw(ledger.filename, (db) =>
      withoutTrigger(db, "fx_settings_no_delete", () => db.exec("DELETE FROM fx_settings")),
    );
    const before = await allCounts();
    const { validFrom, version } = paymentPreview.fx?.rate ?? { validFrom: "", version: 0 };
    await expect(
      ledger.service.confirmSettlement({
        ...envelope(payment, paymentPreview.fingerprint),
        rate: { validFrom, version },
      }),
    ).rejects.toEqual(fxRejection("FX_POLICY_MISSING"));
    await expect(
      ledger.service.confirmAction(envelope(apply, applyPreview.fingerprint)),
    ).rejects.toEqual(fxRejection("FX_POLICY_MISSING"));
    expect(await allCounts()).toEqual(before);
    const reversed = await steps.reverse(paid.command.paymentId, [paidId], "2026-07-04");
    const mirrored = (await journal(paid.entry)).map(([account, debit, credit]) => [
      account,
      credit,
      debit,
    ]);
    expect(await journal(reversed.entry)).toEqual(mirrored);
  });

  it("refuses a revision effective on or before the last foreign settlement", async () => {
    await steps.saveSettings(1, "2026-07-01");
    await rate("2026-07-02", "0.9");
    await settle("AR", "C1", "EUR", "2026-07-25", [[await sale("2026-07-02", "EUR"), 50]]);
    await steps.saveSettings(1, "2026-07-02");
    await settle("AR", "C1", "USD", "2026-07-20", [[await sale("2026-07-02"), 50]]);
    await expect(steps.saveSettings(1, "2026-07-20")).rejects.toEqual(
      fxRejection("FX_SETTINGS_BACKDATED"),
    );
    await steps.saveSettings(1, "2026-07-21");
  });
});

describe("FX-06 confirmation rate (§4.3)", () => {
  it("refuses a rate on a non-advance action, on its replay as on its first confirmation", async () => {
    await rate("2026-07-02", "0.9");
    const id = await sale("2026-07-02", "EUR");
    const cancel = {
      company,
      actionId: randomUUID(),
      ...dated("2026-07-03"),
      kind: "cancel",
      itemId: id,
      revision: (await current(id)).revision,
      relatedRevision: null,
      reason: "Fictional cancellation",
    } as TradeActionCommand;
    const sent = envelope(cancel, (await ledger.service.previewAction(cancel)).fingerprint);
    const rated = { ...sent, rate: { validFrom: "2026-07-02", version: 1 } };
    const shape = expect.objectContaining({
      issue: expect.objectContaining({ path: "rate", rule: "shape" }),
    });
    await expect(ledger.service.confirmAction(rated)).rejects.toEqual(shape);
    const receipt = await ledger.service.confirmAction(sent);
    const before = await allCounts();
    await expect(ledger.service.confirmAction(rated)).rejects.toEqual(shape);
    expect(await ledger.service.confirmAction(sent)).toEqual(receipt);
    expect(await allCounts()).toEqual(before);
  });
});

/** The application of `gross` 50 from advance `sourceId` to `targetId` on `day`. */
async function applyCommand(sourceId: string, targetId: string, day: string) {
  return {
    company,
    actionId: randomUUID(),
    ...dated(day),
    kind: "apply",
    sourceId,
    sourceRevision: (await current(sourceId)).revision,
    targetId,
    targetRevision: (await current(targetId)).revision,
    gross: 50,
  } as TradeActionCommand;
}
